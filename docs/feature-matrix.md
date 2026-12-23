# Unfilterd Feature Matrix (merge target)

Legend: **must** = core parity/differentiator, **should** = high value, **could** = later.

## Merged "best" feature set
| Feature | Source authority | Priority | Notes |
|---|---|---|---|
| Keyless/local-only UX | User requirement / Madium-minus-login | must | No account gate, no Discord sign-in, no license timer. |
| Madium-style UI | Madium install (Svelte/Tauri) | must | Nav rail, Home, Editor, Hub, Versions, Clients, Settings, Console, Status bar. |
| Monaco Luau editor + LSP/autocomplete | Madium (monaco worker + luau-lsp assets) | must | Use vendored Luau/LSP types; load `executorTypes.d.luau` + `globalTypes.d.luau`. |
| Tabs, quick open, recent files, auto-save/restore | Madium settings/strings | must | restore last session/startup action. |
| Script Hub (browse/run/edit) | Madium strings | should | Local/library first; remote hub pluggable. |
| Multi-client attach/execute/console routing | Madium clients/settings | must | Select client(s), per-client state/output. |
| Multi-instance Roblox | Madium settings/accounts flow | must | Windows singleton handling; explicit risk warning. |
| Auto-execute / autoexec folder | Madium explorer/settings | must | Scripts/Workspace/AutoExecute roots. |
| Versions/installer manager + launcher support | Madium versions strings | should | Install supported build, patch files, launchers (Bloxstrap/Fishstrap/Voidstrap). |
| Decompiler (configurable) | Madium decompiler settings | should | timeout/mode/annotations/capture detail; pluggable backend. |
| sUNC/UNC compatibility layer | Isaeva docs + Madium 199 API defs | must | Target the 199-function Madium surface + Isaeva sUNC list; test by capability. |
| Internal UI / in-game UI toggle | Madium internal_ui settings | could | Toggle key/theme/layout. |
| Streamer/capture privacy + Discord RPC optional | Madium settings | should | Default off for privacy. |
| FPS unlock/cap, anti-AFK, memory policy | Madium settings | could | Only safe/local toggles. |
| RakNet/advanced network controls | Madium setting exists (off by default) | could | Gate behind explicit advanced mode. |
| Fast update channel | Madium manifest endpoint pattern | should | Manifest-driven updater; verify signatures/hashes. |

## API baseline (from Madium `executorTypes.d.luau`)
Count: 199 functions. Core categories to implement first:
- Environment/identity: `getgenv/getrenv/getgc/getreg/getinstances/getnilinstances/getloadedmodules/getscripts/...`
- Closure/function: `checkcaller/clonefunction/hookfunction/hookmetamethod/newcclosure/iscclosure/islclosure/...`
- Filesystem: `readfile/writefile/appendfile/listfiles/makefolder/isfile/isfolder/delfile/delfolder/...`
- Input: `isrbxactive/mouse1click/mouse2click/mousemoveabs/mousemoverel/keypress/...`
- Metatable/raw: `getrawmetatable/setrawmetatable/setreadonly/isreadonly/getnamecallmethod/setnamecallmethod/...`
- Script/bytecode: `getscriptbytecode/getscriptclosure/loadstring/getcallingscript/...`
- Signals: `firesignal/getconnections/fireclickdetector/fireproximityprompt/...`
- Drawing/UI: `Drawing`/`getrenderproperty`/`setrenderproperty`/`cleardrawcache`.
- Network/web: `httpget`/request/fetch/websocket (per sUNC surface) — implement with explicit allowlist.
- Crypto/encoding/compression: base64/lz4/zstd/sha/aes/etc as per sUNC.

## Known gaps / requires runtime RE work
- Real Roblox offsets/data model for current build (version-c1f9d027352b4852).
- Safe injection/attach, Hyperion/Byfron evasion (high risk; do not claim bypass).
- Decompiler backend parity.
- Full sUNC 100% validation harness.
