# REA: Installer (`C:\Users\OG-Ai\Downloads\Programs\Installer-1.1.2.exe`)

Artifact: SHA-256 `9d5b3be1f5525dc84ae008563f0131e6c1af40f9c73febdd4746aec078359bee`, PE32+ x86_64 native, ~10.3 MB, evidence: `open_binary`/Ghidra + `search_strings` (ev_7affa881…, payload-literals confirmed after import) + `inspect_pe_resources` (ev_901834e7…), static only. Title strings: `Madium Installer`, `Installer-1.1.2.exe`, `--first-install`.

## Delivery mechanism (observed)

- It is a **bootstrapper / self-extracting cab**, not a manifest fetch from `165.245.199.89`. No `manifest.json`, `madiumversion`, `https://`, or `endpoints/madiumversion` strings were found (bounded negative searches).
- Strings: `payload.cab`, `PAYLOAD_CAB`, `payload_find`, `payload_load`, `payload_create`, `payload_write` → an embedded **CAB resource** carried in the PE.
- Extraction via Windows Setup API: `SetupIterateCabinetW`, `SETUPAPI.dll`; temp files under `%TEMP%` with GUID-named folders (`temp_path`, `temp_guid`); extracts then runs `MadiumInstaller.exe --first-install`.
- Errors reference "installer payload missing or damaged", "create/extract/prepare/start/finish starting the Madium Installer", "invalid path", "temporary path too long", "unique installer session".

## Resources

PE resource directory tree located (root at file offset 0x25D20 / bytes 0xF94FF0); entry types present, details not fully paged. The CAB itself (`payload.cab`, magic `MSCF`) was not independently verified at file level — verify by scanning the raw file for `MSCF` magic if needed.

## Runtime behavior claimed by its own strings (unverified, static only)

- Runs under `--first-install`, manages installer sessions, likely installs Madium app binaries to `%LOCALAPPDATA%\Madium` plus start-menu/registry (no `AppData`/`Local` string found to pin the install root).
- Related runtime strings found earlier in Madium.exe: `executorTypes.d.luau` (199 API functions), manifest endpoints `https://165.245.199.89/manifest.json` and `/endpoints/madiumversion` — those belong to **Madium.exe's own updater**, not this bootstrapper.

## Implication for Unfilterd

- The runtime files (`Madium.dll`, `RobloxPlayerBeta.dll`, `cache.bin`, `.zst`) are **not shipped inside Installer-1.1.2.exe**; they must come from Madium's updater at runtime (or a later installer version), so Unfilterd cannot offline-install Madium from `Installer-1.1.2.exe` alone.
- `Installer-1.1.2.exe` is a launcher that bootstraps `MadiumInstaller.exe` — running it is out of scope (we don't redistribute third-party binaries, and executing unknown installers isn't safe).
