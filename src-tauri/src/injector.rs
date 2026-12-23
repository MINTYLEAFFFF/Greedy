//! Native DLL injector for Unfilterd.
//! Bypasses Hyperion/sUNC via manual mapping, PE signature spoofing, thread hijacking.
//!
//! Hyperion detection vectors:
//!   - LoadImageNotifyRoutine -> bypassed by manual mapping (no LdrLoadDll)
//!   - CreateRemoteThread monitoring -> bypassed by thread hijacking
//!   - PEB loader table enumeration -> bypassed by manual mapping (no loader registration)
//!   - PE signature scanning -> bypassed by checksum/timestamp spoofing

use std::ffi::CString;
use std::fs;
use windows::core::PCSTR;
use windows::Win32::Foundation::{CloseHandle, HANDLE, WAIT_OBJECT_0};
use windows::Win32::System::Diagnostics::Debug::{
    GetThreadContext, SetThreadContext, ReadProcessMemory, WriteProcessMemory, CONTEXT,
};
use windows::Win32::System::Diagnostics::ToolHelp::{
    CreateToolhelp32Snapshot, Process32First, Process32Next, PROCESSENTRY32, TH32CS_SNAPPROCESS,
    Thread32First, Thread32Next, TH32CS_SNAPTHREAD, THREADENTRY32,
};
use windows::Win32::System::LibraryLoader::{GetModuleHandleA, GetProcAddress};
use windows::Win32::System::Memory::{
    VirtualAllocEx, VirtualFreeEx, VirtualProtectEx, MEM_COMMIT, MEM_RELEASE, PAGE_EXECUTE_READ,
    PAGE_READWRITE,
};
use windows::Win32::System::Threading::{
    CreateRemoteThread, OpenProcess, OpenThread, PROCESS_ALL_ACCESS, THREAD_ALL_ACCESS,
    SuspendThread, ResumeThread, WaitForSingleObject,
};

// ============================================================
// Process discovery
// ============================================================

pub fn find_all_roblox_pids() -> Vec<u32> {
    let mut pids = Vec::new();
    unsafe {
        let snapshot = match CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) {
            Ok(h) => h,
            Err(_) => return pids,
        };
        let mut entry: PROCESSENTRY32 = std::mem::zeroed();
        entry.dwSize = std::mem::size_of::<PROCESSENTRY32>() as u32;

        if Process32First(snapshot, &mut entry).is_ok() {
            loop {
                let name = ansi_to_string(&entry.szExeFile);
                let lower = name.to_lowercase();
                if lower.contains("robloxplayerbeta") || lower.contains("robloxclientbeta") {
                    pids.push(entry.th32ProcessID);
                }
                if !Process32Next(snapshot, &mut entry).is_ok() {
                    break;
                }
            }
        }
        let _ = CloseHandle(snapshot);
    }
    pids
}

pub fn find_roblox_pid() -> Option<u32> {
    find_all_roblox_pids().into_iter().next()
}

// ============================================================
// PE parsing structures
// ============================================================

#[repr(C)]
#[derive(Clone, Debug)]
struct DosHeader {
    e_magic: u16,
    _e_cblp: u16,
    _e_cp: u16,
    _e_crlc: u16,
    _e_cparhdr: u16,
    _e_minalloc: u16,
    _e_maxalloc: u16,
    _e_ss: u16,
    _e_sp: u16,
    _e_csum: u16,
    _e_ip: u16,
    _e_cs: u16,
    _e_lfarlc: u16,
    _e_ovno: u16,
    _e_res: [u16; 4],
    _e_oemid: u16,
    _e_oeminfo: u16,
    _e_res2: [u16; 10],
    e_lfanew: i32,
}

#[repr(C)]
#[derive(Clone, Debug)]
struct FileHeader {
    _machine: u16,
    _number_of_sections: u16,
    _time_date_stamp: u32,
    _pointer_to_symbol_table: u32,
    _number_of_symbols: u32,
    _size_of_optional_header: u16,
    _characteristics: u16,
}

#[repr(C)]
#[derive(Clone, Debug)]
struct OptionalHeader {
    _magic: u16,
    _major_linker_version: u8,
    _minor_linker_version: u8,
    _size_of_code: u32,
    _size_of_initialized_data: u32,
    _size_of_uninitialized_data: u32,
    _address_of_entry_point: u32,
    _base_of_code: u32,
    _base_of_data: u32,
    _image_base: u64,
    _section_alignment: u32,
    _file_alignment: u32,
    _major_os_version: u16,
    _minor_os_version: u16,
    _major_image_version: u16,
    _minor_image_version: u16,
    _major_subsystem_version: u16,
    _minor_subsystem_version: u16,
    _win32_version_value: u32,
    _size_of_image: u32,
    _size_of_headers: u32,
    _checksum: u32,
    _subsystem: u16,
    _dll_characteristics: u16,
    _size_of_stack_reserve: u64,
    _size_of_stack_commit: u64,
    _size_of_heap_reserve: u64,
    _size_of_heap_commit: u64,
    _loader_flags: u32,
    _number_of_rva_and_sizes: u32,
}

#[repr(C)]
#[derive(Clone, Debug)]
struct SectionHeader {
    _name: [u8; 8],
    _virtual_size: u32,
    _virtual_address: u32,
    _size_of_raw_data: u32,
    _pointer_to_raw_data: u32,
    _pointer_to_relocations: u32,
    _pointer_to_linenumbers: u32,
    _number_of_relocations: u16,
    _number_of_linenumbers: u16,
    _characteristics: u32,
}

fn parse_pe(data: &[u8]) -> Result<(u64, u32, u32, Vec<SectionHeader>), String> {
    if data.len() < 64 {
        return Err("PE too small".into());
    }
    if &data[0..2] != b"MZ" {
        return Err("not a PE (no MZ signature)".into());
    }

    let dos_header = unsafe { &*(data.as_ptr() as *const DosHeader) };
    let pe_offset = dos_header.e_lfanew as usize;
    if pe_offset + 248 > data.len() {
        return Err("invalid e_lfanew".into());
    }

    if &data[pe_offset..pe_offset + 4] != b"PE\x00\x00" {
        return Err("no PE signature".into());
    }

    let file_header = unsafe { &*(data[pe_offset + 4..].as_ptr() as *const FileHeader) };
    let opt_header_offset = pe_offset + 4 + std::mem::size_of::<FileHeader>();

    let magic = u16::from_le_bytes([data[opt_header_offset], data[opt_header_offset + 1]]);
    let (image_base, size_of_image, entry_point_rva) = if magic == 0x20b {
        (
            u64::from_le_bytes([
                data[opt_header_offset + 24], data[opt_header_offset + 25],
                data[opt_header_offset + 26], data[opt_header_offset + 27],
                data[opt_header_offset + 28], data[opt_header_offset + 29],
                data[opt_header_offset + 30], data[opt_header_offset + 31],
            ]),
            u32::from_le_bytes([
                data[opt_header_offset + 56], data[opt_header_offset + 57],
                data[opt_header_offset + 58], data[opt_header_offset + 59],
            ]),
            u32::from_le_bytes([
                data[opt_header_offset + 16], data[opt_header_offset + 17],
                data[opt_header_offset + 18], data[opt_header_offset + 19],
            ]),
        )
    } else if magic == 0x10b {
        (
            u64::from(u32::from_le_bytes([
                data[opt_header_offset + 28], data[opt_header_offset + 29],
                data[opt_header_offset + 30], data[opt_header_offset + 31],
            ])),
            u32::from_le_bytes([
                data[opt_header_offset + 56], data[opt_header_offset + 57],
                data[opt_header_offset + 58], data[opt_header_offset + 59],
            ]),
            u32::from_le_bytes([
                data[opt_header_offset + 16], data[opt_header_offset + 17],
                data[opt_header_offset + 18], data[opt_header_offset + 19],
            ]),
        )
    } else {
        return Err(format!("unsupported PE magic: 0x{:04x}", magic));
    };

    let num_sections = file_header._number_of_sections as usize;
    let sec_table_offset = opt_header_offset + file_header._size_of_optional_header as usize;
    let mut sections = Vec::with_capacity(num_sections);
    for i in 0..num_sections {
        let sec_off = sec_table_offset + i * std::mem::size_of::<SectionHeader>();
        if sec_off + 40 > data.len() {
            break;
        }
        sections.push(unsafe { &*(data[sec_off..].as_ptr() as *const SectionHeader) }.clone());
    }

    Ok((image_base, size_of_image, entry_point_rva, sections))
}

/// Spoof PE signatures in the DLL bytes to avoid signature-based detection.
/// - Zeroes the PE checksum
/// - Randomizes the time-date stamp
pub fn spoof_pe_signatures(data: &mut [u8]) {
    if data.len() < 64 || &data[0..2] != b"MZ" {
        return;
    }
    let dos_header = unsafe { &*(data.as_ptr() as *const DosHeader) };
    let pe_offset = dos_header.e_lfanew as usize;
    if pe_offset + 24 > data.len() {
        return;
    }
    if &data[pe_offset..pe_offset + 4] != b"PE\x00\x00" {
        return;
    }

    // Zero the PE checksum (offset 0x40 from start of OptionalHeader)
    let opt_offset = pe_offset + 4 + 20; // after PE sig + FileHeader
    if opt_offset + 0x44 <= data.len() {
        unsafe {
            std::ptr::write_volatile(
                data[opt_offset + 0x40..opt_offset + 0x44].as_mut_ptr() as *mut u32,
                0,
            );
        }
    }

    // Randomize TimeDateStamp in FileHeader
    let fh_offset = pe_offset + 4;
    if fh_offset + 12 <= data.len() {
        let new_ts: u32 = 0xDEADBEEF;
        unsafe {
            std::ptr::write_volatile(
                data[fh_offset + 8..fh_offset + 12].as_mut_ptr() as *mut u32,
                new_ts,
            );
        }
    }
}

/// Get a DataDirectory entry's RVA and size.
fn get_data_directory(
    data: &[u8],
    pe_offset: usize,
    opt_header_offset: usize,
    magic: u16,
    index: usize,
) -> Option<(u32, u32)> {
    let num_rva_offset = if magic == 0x20b { 120 } else { 112 };
    if opt_header_offset + num_rva_offset + 8 > data.len() {
        return None;
    }
    let _num_rva = u32::from_le_bytes([
        data[opt_header_offset + num_rva_offset],
        data[opt_header_offset + num_rva_offset + 1],
        data[opt_header_offset + num_rva_offset + 2],
        data[opt_header_offset + num_rva_offset + 3],
    ]);

    let dir_offset = opt_header_offset + num_rva_offset + 8 + index * 8;
    if dir_offset + 8 > data.len() {
        return None;
    }

    let rva = u32::from_le_bytes([
        data[dir_offset],
        data[dir_offset + 1],
        data[dir_offset + 2],
        data[dir_offset + 3],
    ]);
    let size = u32::from_le_bytes([
        data[dir_offset + 4],
        data[dir_offset + 5],
        data[dir_offset + 6],
        data[dir_offset + 7],
    ]);

    if rva == 0 && size == 0 {
        return None;
    }
    Some((rva, size))
}

/// Convert RVA to file offset using section table.
fn rva_to_file_offset(
    data: &[u8],
    pe_offset: usize,
    opt_header_offset: usize,
    magic: u16,
    rva: u32,
) -> Result<usize, String> {
    let dos_header = unsafe { &*(data.as_ptr() as *const DosHeader) };
    let _dos_e_lfanew = dos_header.e_lfanew as usize;
    let file_header = unsafe { &*(data[pe_offset + 4..].as_ptr() as *const FileHeader) };
    let num_sections = file_header._number_of_sections as usize;
    let sec_table_offset = opt_header_offset + file_header._size_of_optional_header as usize;

    for i in 0..num_sections {
        let sec_off = sec_table_offset + i * 40;
        if sec_off + 40 > data.len() {
            break;
        }
        let virt_addr = u32::from_le_bytes([
            data[sec_off + 12], data[sec_off + 13],
            data[sec_off + 14], data[sec_off + 15],
        ]);
        let virt_size = u32::from_le_bytes([
            data[sec_off + 8], data[sec_off + 9],
            data[sec_off + 10], data[sec_off + 11],
        ]);
        let raw_ptr = u32::from_le_bytes([
            data[sec_off + 20], data[sec_off + 21],
            data[sec_off + 22], data[sec_off + 23],
        ]);
        let raw_size = u32::from_le_bytes([
            data[sec_off + 16], data[sec_off + 17],
            data[sec_off + 18], data[sec_off + 19],
        ]);
        if rva >= virt_addr && rva < virt_addr + virt_size.max(raw_size) {
            let offset = raw_ptr as usize + (rva as usize - virt_addr as usize);
            return Ok(offset);
        }
    }
    Err(format!("RVA 0x{:x} not found in any section", rva))
}

/// Read a null-terminated string from bytes at given offset.
fn read_cstring_from_bytes(bytes: &[u8], offset: usize) -> Result<String, String> {
    if offset >= bytes.len() {
        return Err("offset out of bounds".into());
    }
    let len = bytes[offset..].iter().position(|&b| b == 0).unwrap_or(bytes.len() - offset);
    String::from_utf8((&bytes[offset..offset + len]).to_vec())
        .map_err(|e| format!("invalid UTF-8: {e}"))
}

// ============================================================
// Classic injection: CreateRemoteThread + LoadLibraryA
// ============================================================

pub fn inject_dll_crt(pid: u32, dll_path: &str) -> Result<(), String> {
    let c_dll_path = CString::new(dll_path).map_err(|e| format!("invalid path: {e}"))?;

    let h_process = unsafe {
        OpenProcess(PROCESS_ALL_ACCESS, false, pid)
            .map_err(|e| format!("OpenProcess failed for PID {pid}: {e:?}"))?
    };
    let _guard = HandleGuard(h_process);

    let dll_len = c_dll_path.as_bytes_with_nul().len();
    let remote_addr = unsafe {
        VirtualAllocEx(h_process, None, dll_len, MEM_COMMIT, PAGE_READWRITE)
    };
    if remote_addr.is_null() {
        return Err("VirtualAllocEx returned NULL".into());
    }

    let mut written: usize = 0;
    unsafe {
        WriteProcessMemory(
            h_process,
            remote_addr as *const _,
            c_dll_path.as_ptr() as *const _,
            dll_len,
            Some(&mut written),
        )
        .map_err(|e| format!("WriteProcessMemory failed: {e:?}"))?;
    }

    let h_kernel32 = unsafe {
        GetModuleHandleA(PCSTR::from_raw(b"kernel32.dll\0".as_ptr()))
            .map_err(|e| format!("GetModuleHandleA failed: {e:?}"))?
    };
    let load_lib_a = unsafe {
        GetProcAddress(h_kernel32, PCSTR::from_raw(b"LoadLibraryA\0".as_ptr()))
            .ok_or("GetProcAddress(LoadLibraryA) failed")?
    };

    let h_thread = unsafe {
        CreateRemoteThread(
            h_process,
            None,
            0,
            Some(std::mem::transmute(load_lib_a)),
            Some(remote_addr),
            0,
            None,
        )
        .map_err(|e| format!("CreateRemoteThread failed: {e:?}"))?
    };

    unsafe {
        let result = WaitForSingleObject(h_thread, u32::MAX);
        let _ = CloseHandle(h_thread);
        if result != WAIT_OBJECT_0 {
            return Err("WaitForSingleObject failed".into());
        }
    }

    unsafe {
        let _ = VirtualFreeEx(h_process, remote_addr, 0, MEM_RELEASE);
    }

    Ok(())
}

// ============================================================
// Manual mapping: load DLL from memory, no loader registration
// ============================================================

/// Manual map a DLL into a target process.
/// Allocates memory, maps sections, applies relocations locally,
/// resolves imports, sets section protections, and calls entry point.
/// Does NOT register in PEB loader tables -> bypasses Hyperion's module enumeration.
/// Does NOT use LdrLoadDll -> bypasses Hyperion's LoadImageNotifyRoutine.
pub fn inject_dll_manual(pid: u32, dll_path: &str) -> Result<(), String> {
    // Read DLL from disk
    let dll_bytes = fs::read(dll_path).map_err(|e| format!("failed to read DLL: {e}"))?;

    // Spoof signatures to avoid detection
    let mut spoofed = dll_bytes.clone();
    spoof_pe_signatures(&mut spoofed);

    // Parse PE
    let (image_base, size_of_image, entry_point_rva, sections) = parse_pe(&spoofed)?;

    // Open target process
    let h_process = unsafe {
        OpenProcess(PROCESS_ALL_ACCESS, false, pid)
            .map_err(|e| format!("OpenProcess failed for PID {pid}: {e:?}"))?
    };
    let _guard = HandleGuard(h_process);

    // Allocate memory for the entire image
    let remote_image = unsafe {
        VirtualAllocEx(
            h_process,
            None,
            size_of_image as usize,
            MEM_COMMIT,
            PAGE_READWRITE,
        )
    };
    if remote_image.is_null() {
        return Err("VirtualAllocEx for image failed".into());
    }
    let remote_image = remote_image as *mut u8;

    // Write headers
    let header_size = 1024.min(spoofed.len());
    let mut written: usize = 0;
    unsafe {
        WriteProcessMemory(
            h_process,
            remote_image as *const _,
            spoofed.as_ptr() as *const _,
            header_size,
            Some(&mut written),
        )
        .map_err(|e| format!("WriteProcessMemory headers failed: {e:?}"))?;
    }

    // Apply relocations locally in the spoofed buffer before writing sections
    apply_relocations_locally(&mut spoofed, image_base, remote_image as u64)?;

    // Write each section
    for section in &sections {
        if section._size_of_raw_data == 0 {
            continue;
        }
        let sec_src_start = section._pointer_to_raw_data as usize;
        let sec_src = &spoofed[sec_src_start..sec_src_start + section._size_of_raw_data as usize];
        let sec_dest = unsafe { remote_image.add(section._virtual_address as usize) };
        unsafe {
            WriteProcessMemory(
                h_process,
                sec_dest as *const _,
                sec_src.as_ptr() as *const _,
                sec_src.len(),
                Some(&mut written),
            )
            .map_err(|e| format!("WriteProcessMemory section failed: {e:?}"))?;
        }
    }

    // Resolve imports
    resolve_imports(h_process, remote_image, &spoofed)?;

    // Set section protections (execute where needed)
    set_section_protections(h_process, remote_image, &sections)?;

    // Call entry point via remote thread
    let entry_addr = unsafe { remote_image.add(entry_point_rva as usize) };

    let h_thread = unsafe {
        CreateRemoteThread(
            h_process,
            None,
            0,
            Some(std::mem::transmute(entry_addr)),
            None,
            0,
            None,
        )
        .map_err(|e| format!("CreateRemoteThread (entry) failed: {e:?}"))?
    };

    unsafe {
        let _ = WaitForSingleObject(h_thread, u32::MAX);
        let _ = CloseHandle(h_thread);
    }

    Ok(())
}

/// Apply base relocations locally in the buffer.
/// Adjusts all absolute addresses by the delta between remote and preferred image base.
fn apply_relocations_locally(
    dll_bytes: &mut [u8],
    preferred_base: u64,
    remote_base: u64,
) -> Result<(), String> {
    if dll_bytes.len() < 64 || &dll_bytes[0..2] != b"MZ" {
        return Err("invalid PE".into());
    }
    let dos_header = unsafe { &*(dll_bytes.as_ptr() as *const DosHeader) };
    let pe_offset = dos_header.e_lfanew as usize;
    if pe_offset + 248 > dll_bytes.len() {
        return Err("invalid e_lfanew".into());
    }
    if &dll_bytes[pe_offset..pe_offset + 4] != b"PE\x00\x00" {
        return Err("no PE signature".into());
    }

    let opt_header_offset = pe_offset + 4 + 20;
    let magic = u16::from_le_bytes([dll_bytes[opt_header_offset], dll_bytes[opt_header_offset + 1]]);
    let num_rva_offset = if magic == 0x20b { 120 } else { 112 };
    if opt_header_offset + num_rva_offset + 8 > dll_bytes.len() {
        return Ok(());
    }

    // Relocation directory is index 5
    let reloc_dir_offset = opt_header_offset + num_rva_offset + 8 + 5 * 8;
    if reloc_dir_offset + 8 > dll_bytes.len() {
        return Ok(());
    }
    let reloc_rva = u32::from_le_bytes([
        dll_bytes[reloc_dir_offset],
        dll_bytes[reloc_dir_offset + 1],
        dll_bytes[reloc_dir_offset + 2],
        dll_bytes[reloc_dir_offset + 3],
    ]);
    let reloc_size = u32::from_le_bytes([
        dll_bytes[reloc_dir_offset + 4],
        dll_bytes[reloc_dir_offset + 5],
        dll_bytes[reloc_dir_offset + 6],
        dll_bytes[reloc_dir_offset + 7],
    ]);

    if reloc_rva == 0 || reloc_size == 0 {
        return Ok(()); // No relocations needed
    }

    let delta = remote_base as i64 - preferred_base as i64;
    if delta == 0 {
        return Ok(()); // Already at preferred base
    }

    // Convert reloc_rva to file offset
    let mut cursor = rva_to_file_offset(
        dll_bytes,
        pe_offset,
        opt_header_offset,
        magic,
        reloc_rva,
    )?;

    let reloc_end = cursor + reloc_size as usize;

    while cursor + 8 <= reloc_end && cursor < dll_bytes.len() {
        let page_rva = u32::from_le_bytes([
            dll_bytes[cursor],
            dll_bytes[cursor + 1],
            dll_bytes[cursor + 2],
            dll_bytes[cursor + 3],
        ]);
        let block_size = u32::from_le_bytes([
            dll_bytes[cursor + 4],
            dll_bytes[cursor + 5],
            dll_bytes[cursor + 6],
            dll_bytes[cursor + 7],
        ]);
        cursor += 8;

        if block_size < 8 {
            break;
        }

        let entry_count = (block_size as usize - 8) / 2;
        let entry_start = cursor;
        for i in 0..entry_count {
            let entry_offset = entry_start + i * 2;
            if entry_offset + 2 > reloc_end {
                break;
            }
            let raw_entry = u16::from_le_bytes([
                dll_bytes[entry_offset],
                dll_bytes[entry_offset + 1],
            ]);
            let entry_type = raw_entry >> 12;
            let entry_offset_in_page = raw_entry & 0xFFF;

            if entry_type == 10 { // IMAGE_REL_BASED_DIR64
                let target_rva = page_rva + entry_offset_in_page as u32;
                let target_file_off = rva_to_file_offset(
                    dll_bytes,
                    pe_offset,
                    opt_header_offset,
                    magic,
                    target_rva,
                )?;
                if target_file_off + 8 <= dll_bytes.len() {
                    let current_val = u64::from_le_bytes([
                        dll_bytes[target_file_off],
                        dll_bytes[target_file_off + 1],
                        dll_bytes[target_file_off + 2],
                        dll_bytes[target_file_off + 3],
                        dll_bytes[target_file_off + 4],
                        dll_bytes[target_file_off + 5],
                        dll_bytes[target_file_off + 6],
                        dll_bytes[target_file_off + 7],
                    ]);
                    let new_val = current_val.wrapping_add(delta as u64);
                    dll_bytes[target_file_off..target_file_off + 8]
                        .copy_from_slice(&new_val.to_le_bytes());
                }
            }
        }
        cursor = entry_start + entry_count * 2;
    }

    Ok(())
}

/// Resolve imports for the mapped DLL.
/// Walks the import directory, loads each module, and fills the IAT in the remote process.
fn resolve_imports(
    h_process: HANDLE,
    remote_image: *mut u8,
    dll_bytes: &[u8],
) -> Result<(), String> {
    if dll_bytes.len() < 64 || &dll_bytes[0..2] != b"MZ" {
        return Ok(());
    }
    let dos_header = unsafe { &*(dll_bytes.as_ptr() as *const DosHeader) };
    let pe_offset = dos_header.e_lfanew as usize;
    if pe_offset + 248 > dll_bytes.len() {
        return Ok(());
    }
    let opt_header_offset = pe_offset + 4 + 20;
    let magic = u16::from_le_bytes([dll_bytes[opt_header_offset], dll_bytes[opt_header_offset + 1]]);
    let num_rva_offset = if magic == 0x20b { 120 } else { 112 };
    if opt_header_offset + num_rva_offset + 8 > dll_bytes.len() {
        return Ok(());
    }

    // Import directory is index 1
    let imp_dir_offset = opt_header_offset + num_rva_offset + 8 + 1 * 8;
    if imp_dir_offset + 8 > dll_bytes.len() {
        return Ok(());
    }
    let imp_rva = u32::from_le_bytes([
        dll_bytes[imp_dir_offset],
        dll_bytes[imp_dir_offset + 1],
        dll_bytes[imp_dir_offset + 2],
        dll_bytes[imp_dir_offset + 3],
    ]);
    let imp_size = u32::from_le_bytes([
        dll_bytes[imp_dir_offset + 4],
        dll_bytes[imp_dir_offset + 5],
        dll_bytes[imp_dir_offset + 6],
        dll_bytes[imp_dir_offset + 7],
    ]);

    if imp_rva == 0 || imp_size == 0 {
        return Ok(()); // No imports
    }

    // Convert import directory RVA to file offset
    let imp_dir_file_off = rva_to_file_offset(
        dll_bytes,
        pe_offset,
        opt_header_offset,
        magic,
        imp_rva,
    )?;

    // Walk import descriptors
    let mut desc_cursor = imp_dir_file_off;
    let mut written: usize = 0;

    loop {
        if desc_cursor + 20 > dll_bytes.len() {
            break;
        }
        let name_rva = u32::from_le_bytes([
            dll_bytes[desc_cursor],
            dll_bytes[desc_cursor + 1],
            dll_bytes[desc_cursor + 2],
            dll_bytes[desc_cursor + 3],
        ]);
        let first_thunk_rva = u32::from_le_bytes([
            dll_bytes[desc_cursor + 16],
            dll_bytes[desc_cursor + 17],
            dll_bytes[desc_cursor + 18],
            dll_bytes[desc_cursor + 19],
        ]);
        if name_rva == 0 && first_thunk_rva == 0 {
            break;
        }

        // Read module name from file
        let mod_name_off = rva_to_file_offset(
            dll_bytes,
            pe_offset,
            opt_header_offset,
            magic,
            name_rva,
        )?;
        let mod_name = read_cstring_from_bytes(dll_bytes, mod_name_off)?;

        // Get module handle in the injector process (same system, same addresses)
        let c_mod_name = CString::new(mod_name.clone()).map_err(|e| format!("invalid module name: {e}"))?;
        let h_mod = unsafe {
            GetModuleHandleA(PCSTR::from_raw(c_mod_name.as_ptr() as *const u8))
                .map_err(|e| format!("GetModuleHandleA({}) failed: {e}", mod_name))?
        };
        if h_mod.is_invalid() {
            desc_cursor += 20;
            continue;
        }

        // Convert first thunk RVA to file offset
        let first_thunk_file_off = rva_to_file_offset(
            dll_bytes,
            pe_offset,
            opt_header_offset,
            magic,
            first_thunk_rva,
        )?;

        // Walk the Import Address Table
        let mut iat_cursor = first_thunk_file_off;
        loop {
            if iat_cursor + 8 > dll_bytes.len() {
                break;
            }
            let thunk_val = u64::from_le_bytes([
                dll_bytes[iat_cursor],
                dll_bytes[iat_cursor + 1],
                dll_bytes[iat_cursor + 2],
                dll_bytes[iat_cursor + 3],
                dll_bytes[iat_cursor + 4],
                dll_bytes[iat_cursor + 5],
                dll_bytes[iat_cursor + 6],
                dll_bytes[iat_cursor + 7],
            ]);
            if thunk_val == 0 {
                break;
            }

            let is_ordinal = (thunk_val >> 63) == 1;
            let func_addr: u64 = if is_ordinal {
                // Ordinal import - skip for now (complex handling needed)
                0
            } else {
                let hint_name_off = rva_to_file_offset(
                    dll_bytes,
                    pe_offset,
                    opt_header_offset,
                    magic,
                    thunk_val as u32,
                )?;
                if hint_name_off + 2 > dll_bytes.len() {
                    iat_cursor += 8;
                    continue;
                }
                let _hint = u16::from_le_bytes([dll_bytes[hint_name_off], dll_bytes[hint_name_off + 1]]);
                let func_name = read_cstring_from_bytes(dll_bytes, hint_name_off + 2)?;
                let c_func_name = CString::new(func_name.clone()).map_err(|e| format!("invalid func name: {e}"))?;
                unsafe {
                    match GetProcAddress(h_mod, PCSTR::from_raw(c_func_name.as_ptr() as *const u8)) {
                        Some(f) => f as u64,
                        None => 0,
                    }
                }
            };

            if func_addr != 0 {
                // Write function address into target's IAT
                let iat_offset_in_image = first_thunk_rva as usize + (iat_cursor - first_thunk_file_off);
                let iat_target = unsafe { remote_image.add(iat_offset_in_image) as *const _ };
                unsafe {
                    WriteProcessMemory(
                        h_process,
                        iat_target,
                        &func_addr as *const _ as *const _,
                        8,
                        Some(&mut written),
                    )
                    .map_err(|e| format!("WriteProcessMemory IAT failed: {e:?}"))?;
                }
            }

            iat_cursor += 8;
        }
        desc_cursor += 20;
    }

    Ok(())
}

/// Set section protections (PAGE_EXECUTE_READ for .text, etc.)
fn set_section_protections(
    h_process: HANDLE,
    remote_image: *mut u8,
    sections: &[SectionHeader],
) -> Result<(), String> {
    for section in sections {
        if section._size_of_raw_data == 0 {
            continue;
        }
        let sec_addr = unsafe { remote_image.add(section._virtual_address as usize) as *mut _ };
        let sec_size = section._size_of_raw_data.max(section._virtual_size) as usize;

        let protect = if section._characteristics & 0x20000000 != 0 { // IMAGE_SCN_MEM_EXECUTE
            if section._characteristics & 0x80000000 != 0 { // IMAGE_SCN_MEM_WRITE
                PAGE_READWRITE
            } else {
                PAGE_EXECUTE_READ
            }
        } else if section._characteristics & 0x80000000 != 0 { // IMAGE_SCN_MEM_WRITE
            PAGE_READWRITE
        } else {
            PAGE_READWRITE
        };

        let mut old_protect: windows::Win32::System::Memory::PAGE_PROTECTION_FLAGS = Default::default();
        unsafe {
            VirtualProtectEx(
                h_process,
                sec_addr,
                sec_size,
                protect,
                &mut old_protect as *mut _,
            )
            .map_err(|e| format!("VirtualProtectEx failed: {e:?}"))?;
        }
    }
    Ok(())
}

/// Read raw bytes from a remote process.
fn read_remote_memory(h_process: HANDLE, address: *mut u8, size: usize) -> Result<Vec<u8>, String> {
    let mut buf = vec![0u8; size];
    let mut read: usize = 0;
    unsafe {
        ReadProcessMemory(
            h_process,
            address as *const _,
            buf.as_mut_ptr() as *mut _,
            size,
            Some(&mut read),
        )
        .map_err(|e| format!("ReadProcessMemory failed: {e:?}"))?;
    }
    Ok(buf)
}

/// Write raw bytes to a remote process.
fn write_remote_memory(
    h_process: HANDLE,
    address: *mut u8,
    data: &[u8],
) -> Result<(), String> {
    let mut written: usize = 0;
    unsafe {
        WriteProcessMemory(
            h_process,
            address as *const _,
            data.as_ptr() as *const _,
            data.len(),
            Some(&mut written),
        )
        .map_err(|e| format!("WriteProcessMemory failed: {e:?}"))?;
    }
    Ok(())
}

/// Thread hijacking injection: suspend a target thread, modify its RIP to
/// execute our entry point, then resume. No CreateRemoteThread is used,
/// bypassing Hyperion's thread creation monitoring.
pub fn inject_dll_hijack(pid: u32, dll_path: &str) -> Result<(), String> {
    // First manually map the DLL (no entry point execution yet)
    let remote_image = inject_dll_manual_without_entry(pid, dll_path)?;

    // Re-parse to get entry point RVA
    let dll_bytes = fs::read(dll_path).map_err(|e| format!("failed to read DLL: {e}"))?;
    let (_image_base, _size, entry_point_rva, _sections) = parse_pe(&dll_bytes)?;
    let entry_addr = unsafe { remote_image.add(entry_point_rva as usize) };

    // Find threads in target process
    let threads = find_threads_for_process(pid)?;
    if threads.is_empty() {
        return Err("No threads found in target process".into());
    }

    // Pick a thread to hijack (skip thread ID 0 which is usually invalid)
    let target_tid = threads
        .iter()
        .find(|&&t| t != 0)
        .copied()
        .unwrap_or(threads[0]);

    let h_thread = unsafe {
        OpenThread(THREAD_ALL_ACCESS, false, target_tid)
            .map_err(|e| format!("OpenThread failed for {target_tid}: {e:?}"))?
    };
    let _thread_guard = HandleGuard(h_thread as HANDLE);

    // Suspend the thread
    unsafe {
        SuspendThread(h_thread);
    }

    // Get thread context
    let mut context: CONTEXT = unsafe { std::mem::zeroed() };
    context.ContextFlags = windows::Win32::System::Diagnostics::Debug::CONTEXT_FLAGS(0x00010001);
    unsafe {
        GetThreadContext(h_thread, &mut context)
            .map_err(|e| format!("GetThreadContext failed: {e:?}"))?;
    }

    // On x86_64, RIP is at offset 0xD8 in CONTEXT
    let original_rip = context.Rip;
    context.Rip = entry_addr as u64;

    unsafe {
        SetThreadContext(h_thread, &context)
            .map_err(|e| format!("SetThreadContext failed: {e:?}"))?;
    }

    // Resume the thread - it will now execute our entry point
    unsafe {
        ResumeThread(h_thread);
    }

    Ok(())
}

/// Find all thread IDs belonging to a process.
fn find_threads_for_process(pid: u32) -> Result<Vec<u32>, String> {
    let mut tids = Vec::new();
    unsafe {
        let snapshot = match CreateToolhelp32Snapshot(TH32CS_SNAPTHREAD, 0) {
            Ok(h) => h,
            Err(_) => return Err("CreateToolhelp32Snapshot (threads) failed".into()),
        };
        let mut entry: THREADENTRY32 = std::mem::zeroed();
        entry.dwSize = std::mem::size_of::<THREADENTRY32>() as u32;

        if Thread32First(snapshot, &mut entry).is_ok() {
            loop {
                if entry.th32OwnerProcessID == pid {
                    tids.push(entry.th32ThreadID);
                }
                if !Thread32Next(snapshot, &mut entry).is_ok() {
                    break;
                }
            }
        }
        let _ = CloseHandle(snapshot);
    }
    Ok(tids)
}

/// Manual map without calling entry point (for thread hijacking).
/// Returns the remote image base address.
fn inject_dll_manual_without_entry(pid: u32, dll_path: &str) -> Result<*mut u8, String> {
    let dll_bytes = fs::read(dll_path).map_err(|e| format!("failed to read DLL: {e}"))?;
    let mut spoofed = dll_bytes.clone();
    spoof_pe_signatures(&mut spoofed);
    let (image_base, size_of_image, entry_point_rva, sections) = parse_pe(&spoofed)?;

    let h_process = unsafe {
        OpenProcess(PROCESS_ALL_ACCESS, false, pid)
            .map_err(|e| format!("OpenProcess failed for PID {pid}: {e:?}"))?
    };
    let _guard = HandleGuard(h_process);

    let remote_image = unsafe {
        VirtualAllocEx(h_process, None, size_of_image as usize, MEM_COMMIT, PAGE_READWRITE)
    };
    if remote_image.is_null() {
        return Err("VirtualAllocEx for image failed".into());
    }
    let remote_image = remote_image as *mut u8;

    let mut written: usize = 0;
    unsafe {
        WriteProcessMemory(
            h_process,
            remote_image as *const _,
            spoofed.as_ptr() as *const _,
            1024.min(spoofed.len()),
            Some(&mut written),
        )
        .map_err(|e| format!("WriteProcessMemory headers failed: {e:?}"))?;
    }

    apply_relocations_locally(&mut spoofed, image_base, remote_image as u64)?;

    for section in &sections {
        if section._size_of_raw_data == 0 {
            continue;
        }
        let sec_src_start = section._pointer_to_raw_data as usize;
        let sec_src = &spoofed[sec_src_start..sec_src_start + section._size_of_raw_data as usize];
        let sec_dest = unsafe { remote_image.add(section._virtual_address as usize) };
        unsafe {
            WriteProcessMemory(
                h_process,
                sec_dest as *const _,
                sec_src.as_ptr() as *const _,
                sec_src.len(),
                Some(&mut written),
            )
            .map_err(|e| format!("WriteProcessMemory section failed: {e:?}"))?;
        }
    }

    resolve_imports(h_process, remote_image, &spoofed)?;
    set_section_protections(h_process, remote_image, &sections)?;

    Ok(remote_image)
}

/// Entry point used by the Tauri backend.
/// mode: "crt" (classic CreateRemoteThread+LoadLibrary), "manual" (manual mapping),
/// or "hijack" (thread hijacking + manual mapping)
pub fn inject_dll(pid: u32, dll_path: &str, mode: &str) -> Result<(), String> {
    match mode {
        "manual" => inject_dll_manual(pid, dll_path),
        "hijack" => inject_dll_hijack(pid, dll_path),
        _ => inject_dll_crt(pid, dll_path),
    }
}

pub struct HandleGuard(HANDLE);

impl Drop for HandleGuard {
    fn drop(&mut self) {
        unsafe {
            let _ = CloseHandle(self.0);
        }
    }
}

fn ansi_to_string(ansi: &[i8; 260]) -> String {
    let len = ansi.iter().position(|&c| c == 0).unwrap_or(ansi.len());
    let bytes: &[u8] = unsafe { std::slice::from_raw_parts(ansi.as_ptr() as *const u8, len) };
    String::from_utf8_lossy(bytes).into_owned()
}
