# Madium UI Spec (base for Unfilterd, no key/login)

Source of truth: local Madium install (`C:\Users\OG-Ai\AppData\Local\Madium`, Tauri 2.11.4) + embedded frontend (`Bin\Madium.exe` SvelteKit bundle) + `Config\settings.json` + extracted locale keys (`docs/madium-ui-strings-en.txt`).

## Global shell
- Tauri WebView2 window, custom title/menu integration (`window.show_menubar`, `window.native_context_menu`).
- Layout: left **Activity Bar** (toggleable) + left/right **Sidebar/Explorer** (resizable, position `workbench.sidebar_position`) + main content (Editor/Home/Script Hub/Versions/Clients/Settings) + bottom/side **Console panel** (`workbench.panel_alignment`) + bottom **Status Bar**.
- Status bar: bridge state (`Running/Off`), AI apps/MCP status, Roblox clients attached count (`1 client · connecting`, `{count} connected`, `No client selected`), execution state (`Idle`).
- Theme: dark glass/monochrome Madium style (`.madium/.is-madium`, accent/themes), startup animation modes (`fullscreen`/`titlebar`), backdrop (`liquid/fluid/vaehz/chatgpt/claude/sirmeme/gemini/effan/olemad/weao/lxzp/off`).
- No key/login in Unfilterd: remove `Sign in to Madium` / Discord sign-in / session-expired-banned-revoked-no-time-left flows. Keep local profile/settings only.

## Navigation / pages
- Home / Welcome (`open_welcome`, Ctrl+Shift+0): "Welcome to Madium/Unfilterd" hero, quick actions (Open file…, New file, Attach/Execute/Install or repair, Join Discord optional), recent scripts/files, "No scripts run yet." empty state.
- Editor (`open_editor`, Ctrl+Shift+1): Monaco (Luau LSP), tabs (pin/reorder/close/dirty), quick open, save/save as, find/replace/command palette, breadcrumbs/minimap/sticky scroll/inlay/smooth scroll options, script explorer (Scripts/Workspace/AutoExecute), run/execute active script (F5 / Ctrl+Enter), auto-execute primary script option.
- Script Hub (`open_hub`, Ctrl+Shift+2): browse community scripts, search/filter, "Run or Edit", "Execute now", source/launcher filters.
- Versions (`open_versions`, Ctrl+Shift+3): installed Roblox versions, install supported version, select/install folder, patch/install Madium files, launchers (Bloxstrap/Fishstrap/Voidstrap), remove version, copy version hash, open Roblox folder.
- Clients (`open_clients`, Ctrl+Shift+C): running Roblox clients list, attach/selected PIDs, close client/close all, multi-instance toggle, account manager (add cookie/session, verify, launch selected queue, target place ID/URL), per-client running/idle/attention.
- Settings (`open_settings`, Ctrl+,): search settings, categories General/Appearance/Keybinds/Language/System/Files/Recovery/Style/Editor/Console/Performance/Internal. Reset app+editor prefs (themes/CSS/media preserved).

## Key settings (from settings.json)
- General: RakNet (`false` default), Discord Rich Presence, console auto-open, anti-AFK (`true`), FPS unlock/cap (99999), close-to-tray, auto-execute primary script, default script folder, capture privacy/streamer mode, always on top.
- Startup: animation enabled/mode/duration, launch action (restore/welcome/editor/script hub/versions/settings), restore last session.
- Editor: font JetBrains Mono, size 14, tab 4 spaces, format-on-type, sticky scroll, minimap off, inlay off, smooth scrolling, drag/drop, word wrap off, mouse wheel zoom, simple home, script explorer sections.
- Executor behavior: multi-instance enabled, auto-attach false, error redirection true, include runtime files, HWID randomization true, auto-reinject false.
- Decompiler: mode default, timeout 30s, show debug info, marker comments, compact tables, flatten terminal branches, annotate captures, max depth/steps/items/call-args.
- Internal UI: enabled true, toggle key F6, theme Catppuccin, layout floating, code size 15.
- Keybinds: editor/new/open/save/execute/find/replace/command palette, toggle console/explorer/activity bar/navbar, open pages, launch Roblox, open clients, zoom.

## Components to implement (Unfilterd)
- Title bar + window controls (min/max/close), menu bar.
- Icon rail (Home/Editor/Hub/Versions/Clients/Settings, bottom status/settings).
- Home cards: welcome, quick actions, recent scripts, status.
- Monaco editor + tab strip + explorer tree + console drawer.
- Script hub cards/list with Run/Edit actions.
- Versions/launcher cards with install/patch/launch state.
- Clients table with attach/execute/close/multi-instance.
- Settings form with search + toggles/selects/sliders/keybind capture.
- Toasts/status for install/download/attach/execute errors.
