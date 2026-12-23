# REA: Wave (`C:\Users\OG-Ai\AppData\Local\Wave\dotnet-wave-ui.dll`)

Artifact: SHA-256 `ca6d4b05a6ada62f97658728dc620312448f7da6cafd83f5f37584b0dcab34a0`, PE x86_64, .NET 9 CIL (`il-only`), 68,543,488 bytes, 12,779 TypeDefs/7,515 methods, manifest resources 66,452,856 B.
Evidence: REA `inspect_managed_artifact` ev_f8180228af232f085ebe4e6e45426bf11fdff31fcfdeec51c23bf0dc43c1ab18; feature inventory ev_0062a13d4fa7df0fbd6edcb21e56f976b3ff902ecd9de4625b9802357273cb3b; `#Strings`/`#US` heap parse (tools/sb_meta_strings.py, tools/sb_us_strings.py; streams at file offsets `#Strings`=1,270,920 len 168,276, `#US`=1,439,196 len 297,760). Static only — assembly never loaded or executed.

## Injection chain (observed identifiers + literals)

| Stage | Evidence | Confidence |
|---|---|---|
| Versions fetched from `https://cdn.getwave.gg/static/static.json` (`LoaderVersion`, `ModuleVersion` keys) | `#US` literals | observed (literals) |
| Files downloaded as `Loader.exe` + `Module.dll` | `#US` literals `Loader.exe`, `Module.dll`, `DownloadFileAsync`, `EnsureInjectionFilesAsync` | observed (literals) |
| Loader runs with 30 s budget; on failure `Failed to inject Roblox process {pid}` / `The Roblox process exited before injection could begin`; stopped loader blocks updates | `#US` literals | observed |
| After loader finishes, UI waits ≤40 s for the client to connect: `The loader finished, but Wave did not connect within 40 seconds.` | `#US` literal | observed |
| Injected client connects **back to Wave UI's local WebSocket server** (dynamic port; `No free port between {a} and {b}`, `All available local WebSocket ports are in use.`, `No local WebSocket port candidates were available.`, `Only text messages are supported.`) | `#US` literals + types `WebSocketServerBase`, `HandleClientAsync`, `WaitForClientConnection`, `TryRegisterClient`, `TryStoreClientConnection`, events `ClientConnected`/`ClientDisconnected` | observed (literals+names); exact port range value **unknown** (numeric constants not in string heap) |
| Process discovery/auto-inject: `WmiProcessWatcher`, `Start_WMIWatcherCore` + `g__InjectProcess`, `ReconcileProcesses`, `VerifySupportedRobloxProcess`, `IsMatchingRobloxProcess`, `TrackedRobloxProcess`, `QuickAttach`, `AutoInject` property | `#Strings` identifiers | observed |
| Native support: `NtQueryInformationProcess`, `ReadProcessMemory`, `AssignProcessToJobObject`, `PROCESS_BASIC_INFORMATION`, imports `ntdll.dll`, `kernel32.dll`, `user32.dll`, `wtsapi32.dll`, `dwmapi.dll`, `crypt32.dll`, `winmm.dll` | `#Strings` | observed |
| Multi-instance: `MultiInstance`, `MultiInstanceError`, job-object assignment, `version-*` folder query `--wave-version-query` | `#Strings`/`#US` | observed |

## Execution / MCP surface

- `WaveMcp` type + literals `Wave could not open the MCP port: `, `The address and token are in mcp.json next to Wave.` → Wave exposes an **MCP server** with address+token in `mcp.json` beside the app (same pattern as Volt's `127.0.0.1:8765/mcp` + bearer token).
- JSON-RPC framing literals: `{"jsonrpc","id","result"}` / `{"jsonrpc","id","error"}` / `{"protocolVersion","capabilities","serverInfo"}` (observed).
- AI backend: `https://auth.rewify.xyz/ai/v1`, OpenAI-style `{{ model, messages, temperature, max_completion_tokens, tools, stream }}`.
- Script send path: `ExecuteScriptAsync` (d__43, d__601), `Send a script to the injected Roblox client. The user is asked to confirm every run.` → scripts are plain text over the client WebSocket; per-run confirmation is a UI gate, not a protocol one.

## Script hub providers

- `ScriptBloxProvider`: `https://scriptblox.com/api/script/search?q=` and `https://scriptblox.com/api/script/fetch?page=` (observed literals; matches the API we already integrated).
- Second provider: `https://api.robloxscripts.gg/post/search?query=`, `https://api.robloxscripts.gg/public?page=`, loadstring from `https://cdn.robloxscripts.gg/public/`.
- `GetScriptContent/GetScriptGame/GetScriptImage/GetScriptType`, `ScriptSort`, `ScriptPayment`, `ScriptHit`.

## Roblox launch/join

- `https://assetgame.roblox.com/game/PlaceLauncher.ashx?request=RequestGame&placeId=` (also `RequestGameJob`, `RequestPrivateGame`), `https://setup.rbxcdn.com/`, `https://www.roblox.com/login`, auth ticket `https://auth.roblox.com/v1/authentication-ticket`, user check `https://users.roblox.com/v1/users/authenticated`.
- Version enforcement literal: `Your Roblox version differs from what Wave currently supports. Press OK to launch the correct version.`

## Unknowns / not established

- Numeric constants (WS port range bounds, timeouts) are IL constants, not in a string heap — not extracted here.
- Exact client→server message JSON keys for script execution (only `Only text messages are supported.` observed) — requires CIL body decode of `HandleClientAsync`.
- Loader.exe/Module.dll are **not on disk** in `C:\Users\OG-Ai\AppData\Local\Wave` (prior pass: `runtimes\` and `bin\` show no injector payload) — likely delivered from static.json on demand. Not fetched.
- `Module.dll` connection auth (whether the WS URL carries a token) unknown.

## Implication for Unfilterd

Wave's contract = local WebSocket text-channel executor with a reconnecting injected module. If `Module.dll` were obtained, Unfilterd could host the same WS server and speak the same channel; without it, Wave remains a fallback via its MCP (`mcp.json`) when Wave is running.
