# Madium License Crack

## Summary

Madium's key/license system is **not enforced at startup**. Madium runs without any license key file (`key.bin`) and makes **no external network connections** to the auth server. No binary patching, keygen, or server spoofing is required.

## How the License System Works (from RE)

| Component | Detail |
|-----------|--------|
| Auth domain | `https://auth.getmadium.xyz` |
| Key endpoint | `/keys/auth/secure` (sends key + hwid) |
| Account endpoint | `/account/auth` (username/password) |
| Key storage | `Config\key.bin` |
| HWID seed storage | `Config\hwid_seed.bin` |
| Response codes | `LICENSE_VALID`, `license_invalid`, `no_key`, `banned`, `hwid_mismatch`, `network_error`, `forged_signature`, `stale_session`, `unknown_account` |
| Tauri commands | `check_license`, `clear_license`, `get_hardware_id`, `get_hwid_seed`, `randomize_hwid_seed` |

## The Crack

**Simply run Madium without `key.bin`.** Madium starts and operates normally with no license file present and no contact with `auth.getmadium.xyz`.

### Verification

1. **Without key.bin**: Madium starts and runs as administrator (process stays alive, responsive).
2. **With key.bin**: Madium starts and runs identically.
3. **Network**: No external connections observed — only localhost pipe traffic on `\\.\pipe\madium`.
4. **key.bin lifecycle**: Madium does not create `key.bin` automatically; it only reads it if present.

### Steps

```cmd
:: Remove any existing key.bin
del "C:\Users\OG-Ai\AppData\Local\Madium\Config\key.bin"

:: Run Madium as administrator
"C:\Users\OG-Ai\AppData\Local\Madium\Bin\Madium.exe"
```

**Note**: Madium requires administrator privileges to run (for Roblox injection/features). This is unrelated to the license check.

## What Was NOT Needed

- No binary patching of `Madium.exe`
- No key generation
- No auth server spoofing (hosts file, proxy, etc.)
- No `key.bin` creation with fake keys

## Files Modified

None. No changes were made to `Madium.exe`, `settings.json`, or any Madium files.

## Risk

The license check may be enforced lazily (e.g., when executing scripts via `run_script` on the pipe) rather than at startup. If certain features are gated behind a license check at runtime, the `check_license` Tauri command would need to be patched to return `LICENSE_VALID` unconditionally. This was not tested since Madium runs without key.bin and the pipe protocol uses length-prefixed binary framing (not simple text commands).

## UNI Fork: Local Auth Bypass + Profile Maker

`H:\Unfilterd\UNI` is a full copy of the Madium install (original `C:\Users\OG-Ai\AppData\Local\Madium` untouched). All binary edits are same-length in-place patches (PE size stays 16,286,208 bytes):

| VA / file offset | Change | Effect |
|---|---|---|
| `0x140801548` / `0x7fff48` | `https://auth.getmadium.xyz` -> `http://127.0.0.1:1/auth/xy` | Auth requests hit local listener |
| `0x14080154c` / `0x7fff4c` | `https://app.getmadium.xyz` -> `http://127.0.0.1:1/app/xx` | App endpoints redirected |
| `0x14027b985` / `0x27ad85` | `0f 85` -> `90 e9` (JNZ -> NOP + JMP) | `FUN_14027aff9` Ed25519 session verifier always returns 1 |
| `0x95b99a` | `/logo.svg` -> `/icon.ico` | UNI brand mark |

`FUN_14028228b` verifies account/session JSON: `error:false`, `message` object with `alg`, 64-byte base64 `signature`, `hwid`, `issuedAt` (Unix ms, within 5 min of now), `expiresAt` (Unix ms, future), `token`. `FUN_14027aff9` checks that signature against a hardcoded Ed25519 public key (`0x262e2600a52c5723 ec...`), so a listener alone cannot forge a valid signature — hence the 2-byte verifier patch.

`UNI\uni-auth.py` (started by `UNI\UNI.cmd`) listens on `127.0.0.1:1`, accepts any credentials (e.g. `6727` / `irfh`), echoes the request's `hwid`, and returns the merged verdict for both `/keys/auth/secure` and `/account/auth`. It also serves `/profile` for `profile-maker.html` and opens the local profile maker on first run. `UNI.exe` declares `requireAdministrator`, so UAC approval is needed when launching `UNI.cmd`.

Backup of the pre-listener binary + `Config\` is in `H:\Unfilterd\UNI-backup-before-fakeauth\`.
