# REA: Madium (`C:\Users\OG-Ai\AppData\Local\Madium\Bin\Madium.exe`)

Artifact: SHA-256 `7963d1e859eb6e6dac8d3c68c0a590cc07bd5ebf2bd7e88235559731b9790baa`, PE x86_64 native (Rust), evidence: REA Ghidra session (search strings ev_62503cf4…/ev_760d3908…, xrefs ev_d68d6300…, analyze_function ev_547bc590… / ev_23378385…), Ghidra 12.2, static only.

## What it is

- **Tauri 2.11.4 app** (tauri-2.11.4 + tauri-plugin-fs/dialog/opener/shell strings) with a **Rust** backend crate `madium_lib`, author path `C:\Users\Puffi\OneDrive\Desktop\Madium-V4-main\…` (Madium-V4 source tree).
- Embeds **luau-lsp** (parser/lexer/analysis/workspace modules) via `src\lsp_bridge.rs`; `failed to start lsp bridge`.
- Networking stack: **tokio-tungstenite 0.29** (WebSocket), rustls 0.23.41, reqwest-style HTTP, mio named pipes.

## Bridge transport (observed)

| Item | Value | Evidence |
|---|---|---|
| MCP/LSP bridge pipe | `\\.\pipe\madium-mcp-bridge` | string literal + `lsp_bridge.rs` + `McpBridgeStatus`, `bridge pipe security descriptor unavailable`, `joining existing pipe` | observed |
| Executor command pipe | `\\.\pipe\madium` | string literal; also referenced inside the big server function | observed |
| Pipe API used | `CreateNamedPipeW`, `ConnectNamedPipe`, `GetNamedPipeClientProcessId`, `NtCreateNamedPipeFile` | imports/strings | observed |
| TCP `127.0.0.1:59447` | **not found** in strings | negative search (bounded) | observed absence in string heap; port could be computed at runtime |
| Command names dispatched on the pipe/tray channel | `open`, `quit`, `settings`, `run_script`, `launch_roblox`, `close_roblox`, `always_on_top` | pseudocode of FUN_14036f6d5 (string-compare chain with exact lengths) | observed |
| Dispatcher shape | `FUN_14036f6d5(param_1, param_2, param_3)` compares `param_3[1..2]` (ptr,len) against each name, then `FUN_14036f95d(&local_50, *(param_2+0x88), name, len)` + `FUN_1401aec8f(&local_50)` — event-emission style, `quit` rate-limited to 3 s via `DAT_140f4e0a8` | pseudocode ev_547bc590… | observed |

## Tauri command surface (execution-relevant subset)

From referenced strings of FUN_14037126a (321 strings; left-truncated slices): `execute_in_instance`, `request_executor_settings`, `send_executor_setting`, `run_script`, `launch_roblox`, `close_roblox`, `get_roblox_instances`, `get_roblox_clients`, `start_instances_watch` / `stop_instances_watch`, `start_roblox_watch`, `kill_roblox`, `kill_roblox_pid`, `launch_roblox_account`, `launch_roblox_version`, `install_roblox_client`, `download_roblox_version`, `unpatch_roblox_install` / `unpatch_roblox_version`, `detect_roblox_install`, `validate_roblox_version`, `get_running_roblox_version`, `exclude_from_defender`, `clean_memory`, `get_memory_status`, `set_memory_policy`, `get_close_guard`, `set_close_guard`, `get_discord_presence`, `set_discord_presence`, `get_rejoin_state`, `set_account_rejoin`, `list_roblox_accounts`, `add_roblox_account`, `update_roblox_account`, `remove_roblox_account`, `begin_roblox_account_login`, `cancel_roblox_account_login`, `sign_in_account`, `sign_in_discord`, `cancel_discord_sign_in`, `check_license`, `clear_license`, `get_hardware_id`, `get_hwid_seed`, `randomize_hwid_seed`, `get_madium_release`, `check_madium_update`, `stash_madium_files`, `restore_madium_files`, `list_stashed_madium_files`, `allow-stash-madium-files` etc. (Tauri capability keys `allow-*`/`deny-*`).

- Multi-instance: `RobloxMultiInstance`, `MultiInstanceConfig`, `MultiInstanceStatus`, `MultiLaunchResult{requested,launchedPids}`, `arrange_roblox_windows`, `WindowLayoutResult`.
- Rejoin: `src\roblox\rejoin.rs` struct `{accountId, attempts, maxAttempts, rejoins, lastReason}`.
- Instances: `RobloxInstance`, `src\roblox\instances.rs`, `gameInstanceId` key.

## Protocol unknowns (not established)

- Exact wire framing of `\\.\pipe\madium` messages (raw name lines vs JSON) — dispatch compares raw name bytes with explicit lengths, suggesting **name-first lines** with a separate payload field (`*(param_2+0x88)`), but no JSON schema strings were found for the executor pipe (no `jsonrpc`, no `tools/call`, no `Content-Length`).
- `run_script` here is the **deep-link/tray command**; the actual script-content transport to the injected module was not found in string form — likely length-prefixed binary over `\\.\pipe\madium` (mio named_pipe.rs path strings present).
- The `madium-mcp-bridge` pipe serves luau-lsp (`lsp_bridge.rs`), not script execution.

## Implication for Unfilterd

Our current fallback (write `tools/call` JSON-RPC to `\\.\pipe\madium-mcp-bridge`) **does not match** — that pipe is the LSP bridge. The live executor pipe is `\\.\pipe\madium` with **command-name dispatch** (`run_script` etc.). Unfilterd's pipe fallback should send the command name (`run_script`) with the script as payload, and treat `execute_in_instance` (Tauri IPC, not reachable externally) as out of scope.
