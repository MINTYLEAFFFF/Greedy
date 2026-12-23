# Unfilterd

Merged Roblox executor workspace (UI-first) using **Madium** as the visual/UX base, with key/login removed.

## What this repo contains now
- `docs/executor-sources.md` — verified official/source links and local installer inventory.
- `docs/madium-ui-spec.md` — Madium UI transcription/spec (from local install + extracted frontend/settings).
- `docs/feature-matrix.md` — merged feature target and 199-function API baseline.
- `docs/madium-ui-strings-en.txt` / `docs/madium-ui-keys-filtered.txt` / `docs/madium-main-ui-snippets.txt` — mined UI evidence.
- `ui/` — Unfilterd desktop UI scaffold (static/Tauri-ready front-end, Madium-style, no login).
- `tools/` — extraction/capture scripts used during analysis.
- `vendor/luau` — Luau source (vendored).

## UI
Open `ui/index.html` in a browser for the static shell, or wire `ui/` into a Tauri app. The UI has no Discord/key gate.

## Not included / not claimed
- No third-party executor binaries redistributed.
- No Hyperion bypass / injection exploit code. Attach/execute backends are stubbed interfaces; real runtime offsets and safe execution require separate, authorized RE work per build.

## Next build steps
1. Wire `ui/` to a Tauri/Rust command layer (`src-tauri/`) for file IO, settings, process attach, and script execution.
2. Implement UNC/sUNC API layer against `vendor/luau` using Madium's 199-function baseline.
3. Add per-build offset maps and a capability test harness (sUNC tests) before claiming parity.
4. Add signature/hash-verified updater (Madium manifest pattern) and official-source-only downloads.
