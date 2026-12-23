# Unfilterd Executor Build Guide - Permanent Knowledge Base

This document captures everything needed to build and maintain Unfilterd's executor bridge. It serves as permanent reference knowledge.

---

## Part 1: Rust/Tauri Stack for Executor Development

### Required Rust Crates

| Crate | Purpose | Usage |
|-------|---------|-------|
| `windows` | Windows API bindings | Native API calls (CreateRemoteThread, VirtualAllocEx, WriteProcessMemory, etc.) |
| `serde` / `serde_json` | JSON serialization | Tauri command arguments/responses |
| `reqwest` | HTTP client | ScriptBlox API calls |
| `hmac` + `sha2` + `base64` | Anti-bot cookie generation | ScriptBlox validation cookie |
| `tauri` | Application framework | Main app framework |

### Tauri Capabilities Required (`capabilities/default.json`)

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Default capability for Unfilterd",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "dialog:open",
    "fs:read",
    "fs:write",
    "fs:read-all",
    "fs:write-all",
    "shell:open"
  ]
}
```

### Tauri Config (`tauri.conf.json`)

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Unfiltered",
  "version": "0.1.0",
  "identifier": "dev.unfilterd.app",
  "build": { "frontendDist": "../ui" },
  "app": {
    "withGlobalTauri": true,
    "windows": [
      {
        "title": "Unfiltered",
        "width": 1280,
        "height": 800,
        "minWidth": 980,
        "minHeight": 640,
        "decorations": false,
        "transparent": false,
        "center": true
      }
    ],
    "security": { "csp": null, "capabilities": [] }
  },
  "bundle": { "active": false, "targets": "all", "icon": ["icons/icon.ico"] }
}
```

### Key Tauri Commands

| Command | Purpose | Parameters | Returns |
|---------|---------|-----------|---------|
| `execute_script` | Run Luau script on Roblox client | `req: {script, client_pids, mode}` | `ExecResult` |
| `fetch_hub_scripts` | Fetch scripts from ScriptBlox API | `req: {query, mode, sort, verified_only}` | `Vec<HubScript>` |
| `inject_dll` | Inject DLL via CMD or Manual Map | `pid, dll_data (base64), dll_name, mode` | `ExecResult` |
| `list_roblox_clients` | Detect running Roblox processes | None | `Vec<ClientInfo>` |
| `get_runtime_status` | Check bridge status | None | `ExecResult` |
| `get_api_baseline` | Get API baseline info | None | `serde_json::Value` |

---

## Part 2: Hyperion/sUNC Detection Vectors & Bypasses

### Detection Methods Used by Hyperion

| Detection Vector | What It Detects | How Executors Bypass |
|-----------------|-----------------|---------------------|
| `LoadImageNotifyRoutine` | Kernel callback when any DLL is loaded via `LdrLoadDll` | Manual mapping - never call `LdrLoadDll`, load DLL bytes directly into memory |
| `CreateRemoteThread` monitoring | Thread creation for DLL injection | Thread hijacking - suspend existing thread, modify RIP, resume |
| `CreateProcessNotifyRoutine` | Process creation monitoring | N/A - executors target existing processes |
| PEB loader table enumeration | Scans `InLoadOrderModuleList`, `InMemoryOrderModuleList`, `InInitializationOrderModuleList` | PEB unlinking - remove DLL from all 3 linked lists |
| `IsDebuggerPresent` | Debugger presence check | Anti-debug techniques |
| `NtQueryInformationProcess` | Process information queries | Direct syscalls or hooking |
| `EnumProcessModules` | Module enumeration | PEB unlinking |
| PE signature scanning | DLL checksum and timestamp patterns | PE signature spoofing - zero checksum, randomize timestamp |
| `Content-Module` hash checking | Known DLL hashes | Custom DLLs with unique hashes |

### Bypass Implementation Details

#### Manual DLL Mapping (instead of `CreateRemoteThread` + `LoadLibraryA`)

1. Read DLL file bytes into memory
2. Parse PE headers (DOS header, NT headers, Section table)
3. `VirtualAllocEx` in target process for full image size
4. Apply relocations locally in buffer (adjust absolute addresses for new image base)
5. Write headers + sections to remote memory via `WriteProcessMemory`
6. Resolve imports (load dependency DLLs, fill IAT with real function addresses)
7. Set section protections (`PAGE_EXECUTE_READ` for `.text`, etc.)
8. Call entry point via remote thread or thread hijacking

#### Thread Hijacking (instead of `CreateRemoteThread`)

1. Find threads in target process via `CreateToolhelp32Snapshot` + `Thread32First/Next`
2. `OpenThread(THREAD_ALL_ACCESS, ...)`
3. `SuspendThread`
4. `GetThreadContext` with `CONTEXT_CONTROL` - save original `RIP`
5. `SetThreadContext` with `RIP` set to DLL entry point
6. `ResumeThread` - thread executes DLL entry point

#### PEB Unlinking

1. `NtQueryInformationProcess(ProcessBasicInformation = 0)` to get `PEB` address
2. Read `PEB_LDR_DATA` from PEB
3. Walk all 3 lists: `InLoadOrderModuleList`, `InMemoryOrderModuleList`, `InInitializationOrderModuleList`
4. Find entry matching DLL base address
5. Unlink: `prev->Flink = next`, `next->Blink = prev` for all 3 lists
6. Zero out `BaseDllName` buffer in target process

#### PE Signature Spoofing

- Zero the PE checksum field at OptionalHeader offset 0x40
- Randomize `TimeDateStamp` in FileHeader at offset 8

---

## Part 3: Tauri Command Implementation Pattern

```rust
#[tauri::command]
fn inject_dll(pid: u32, dll_data: String, dll_name: String, mode: String, state: tauri::State<'_, AppState>) -> ExecResult {
    push_log(&state, "info", format!("[inject] inject_dll called: pid={}, name={}, mode={}", pid, dll_name, mode));

    // Decode base64 DLL data
    let dll_bytes = match base64::decode(&dll_data) {
        Ok(b) => b,
        Err(e) => return ExecResult {
            ok: false,
            message: format!("Failed to decode base64 DLL: {}", e),
            details: None,
        };
    };

    // Write DLL to temp file
    let dll_path = std::env::temp_dir().join(format!("unfilterd_{}_{}", pid, dll_name));
    match std::fs::write(&dll_path, &dll_bytes) {
        Ok(_) => push_log(&state, "info", format!("[inject] Wrote DLL to temp file: {}", dll_path.display())),
        Err(e) => return ExecResult {
            ok: false,
            message: format!("Failed to write DLL to temp file: {}", e),
            details: None,
        },
    }

    // Pre-check: is the target PID actually running?
    let all_pids = injector::find_all_roblox_pids();
    if !all_pids.contains(&pid) {
        push_log(&state, "warn", format!("[inject] PID {} not in running Roblox list: {:?}", pid, all_pids));
        return ExecResult {
            ok: false,
            message: format!("Roblox PID {} is not running. Refresh clients list.", pid),
            details: None,
        };
    }

    // Pre-check: is Madium's pipe live?
    if !pipe_exists("madium") {
        push_log(&state, "warn", "[inject] Madium pipe not live");
        return ExecResult {
            ok: false,
            message: "Madium pipe not live. Start Madium first (auto-launches on app open).".to_string(),
            details: None,
        };
    }

    match injector::inject_dll(pid, dll_path.to_str().unwrap(), &mode) {
        Ok(()) => {
            push_log(&state, "info", format!("[inject] Successfully injected into PID {}", pid));
            ExecResult {
                ok: true,
                message: format!("Injected {} into PID {} (mode: {})", dll_name, pid, mode),
                details: None,
            }
        }
        Err(e) => {
            push_log(&state, "err", format!("[inject] Inject failed: {}", e));
            ExecResult {
                ok: false,
                message: e,
                details: None,
            }
        }
    }
}
```

---

## Part 4: Roblox Executor Architecture

### Execution Pipeline

```
User selects script in UI
    ↓
execute_script command sends Luau string to Rust backend via Tauri IPC
    ↓
Rust backend sends script text to Madium pipe (\\.\pipe\madium)
    ↓
Madium receives command name "run_script" + script payload
    ↓
Madium injects Luau into Roblox process
    ↓
Roblox executes Luau
```

### DLL Injection Pipeline

```
User selects .dll file via UI file picker
    ↓
File read as base64 via browser FileReader API
    ↓
Base64 sent to Rust backend via inject_dll Tauri command
    ↓
Rust decodes base64, writes to temp .dll file
    ↓
Rust calls injector::inject_dll with DLL path
    ↓
DLL injected into Roblox process
    ↓
DLL's DllMain executes in Roblox context
```

---

## Part 5: Common Failure Points & Fixes

| Symptom | Cause | Fix |
|---------|-------|-----|
| Inject button does nothing | Tauri not connected | Run `unfilterd.exe`, not HTML file directly |
| Inject says "DLL file not found" | DLL path invalid | Use base64 file input, not path |
| Inject says "Madium pipe not live" | Madium not running | Auto-launch on startup, or start manually |
| Script Hub shows 0 scripts | ScriptBlox 403/blocked | Anti-bot cookie may be stale |
| Hub page shows "UI mode" | Not running in Tauri | Run unfilterd.exe, not HTML file |
| Window buttons don't work | Same - not in Tauri context | Run unfilterd.exe |
| Right-click menu doesn't appear | Context menu CSS position: fixed | Ensure position: fixed, z-index high |

---

## Part 6: Critical File Paths

| File | Purpose |
|------|---------|
| `H:\Unfilterd\src-tauri\src\main.rs` | Main Rust backend, Tauri commands |
| `H:\Unfilterd\src-tauri\src\injector.rs` | DLL injection logic (Madium pipe, manual mapping, thread hijacking) |
| `H:\Unfilterd\ui\app.js` | Frontend logic, IPC calls to Tauri |
| `H:\Unfilterd\ui\index.html` | HTML structure |
| `H:\Unfilterd\ui\styles.css` | CSS styling |
| `H:\Unfilterd\src-tauri\tauri.conf.json` | Tauri configuration |
| `H:\Unfilterd\src-tauri\capabilities/default.json` | Tauri capabilities |
| `H:\Unfilterd\src-tauri\icons\icon.ico` | App icon |

---

## Part 7: Key Implementation Details

### ScriptBlox Anti-Bot Cookie

The anti-bot cookie is generated client-side:
- `m = encodeURIComponent(navigator.userAgent)` (JS encodeURIComponent semantics)
- `t = Date.now()/1e3|0` (epoch seconds)
- `token = base64(HMAC-SHA256(m + t, "ScR1ptBlx"))`
- Cookie: `__scriptblox_validation=?token{t}-{b64}; __scriptblox_ua_={m}`

### Volt MCP Contract

Volt uses JSON-RPC 2.0 over HTTP at `http://127.0.0.1:8765/mcp`:
- `initialize` → get `Mcp-Session-Id`
- `notifications/initialized` → acknowledge
- `tools/call run_script` → deliver script
- `list_instances` → get running instances
- `read_console` → read output

### Volt API Endpoints

| Endpoint | Purpose |
|----------|---------|
| `POST /mcp` | JSON-RPC MCP communication |
| `GET /mcp` | Not used |
| `volt mcp token --json` | Get bearer token |
| `volt whoami --json` | Check login status |

### Common Error Messages

| Error | Meaning |
|-------|---------|
| `NO_TARGETS` | No connected Volt instances match selection |
| `INVALID_ARGUMENTS` | Supply one inline/file source or legacy script name |
| `AUTH_ERROR` | Sign in to continue |
| `LOGIN_REQUIRED` | User not logged in to Volt |
| `AUTH_ERROR` / code 9002 | Cookie invalid/stale |

---

This document is the permanent knowledge base for Unfilterd executor development. Update it whenever new findings are discovered.