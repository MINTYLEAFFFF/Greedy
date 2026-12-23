# Executor Sources (verified)

Scope: "best" = ScriptBlox executor list / 100% sUNC, current Roblox build (0.751.0.7511602, Windows). Verified by direct fetch on 2026-12-20 where noted.

| Executor | Status (ScriptBlox/WEAO context) | Official site / source (safe) | Notes |
|---|---|---|---|
| Madium | Paid, key system; sUNC 100% (per ScriptBlox listing context) | https://getmadium.me/ (site returned 525 at check; manifest endpoint used: https://165.245.199.89/manifest.json, https://165.245.199.89/endpoints/madiumversion) | Local install analyzed: `C:\Users\OG-Ai\AppData\Local\Madium` (Tauri 2.11.4). Installer source: `C:\Users\OG-Ai\Downloads\Programs\Installer-1.1.2.exe`. |
| Lynx | Free, keyless, 100% sUNC (per site) | https://getlynx.gg/ (official). GitHub org/releases: https://github.com/LYNX-RBLX/LYNX.exe/releases | Download only from official site/GitHub. |
| Potassium | Paid, Windows (WEAO/ScriptBlox) | https://www.potassium.pro/ (official) | ScriptBlox also points to potassium.pro. Avoid mirrors/sellhub reuploads except official checkout flow. |
| Volcano | Free, keyless, 99%+ claimed; ScriptBlox lists official site | https://getvolcano.co/ (official). ScriptBlox page: https://scriptblox.com/executor/volcano | ScriptBlox warns fake mirrors (volcano.wtf lookalikes). Use getvolcano.co. |
| SirHurt | Paid, detected history noted by WEAO | https://sirhurt.net/ (official status site). Product page: https://sirhurt.com.de/ (verify ownership before download) | Use sirhurt.net for status; prefer official purchase/download channel only. |
| Wave | Paid/varies | https://getwave.gg/ (resolves 200 on 2026-12-20) | Confirm cert/domain in browser before download; avoid mirrors. |
| Athena | Paid, Windows | https://getathena.gg/ (resolves 200 on 2026-12-20) | Multiple third-party mirrors exist; use official site only. |
| Isaeva | 100% sUNC, docs public | Docs: https://docs.isaeva.xyz. Launcher release repo: https://github.com/zekovdev/isaeva-launcher (verify authenticity before use). Discord: Matcha server (invite-gated). | No single canonical direct exe URL resolved; prefer official Discord/repo release and verify hashes/signature. |
| Volt | Reported 100% club / mixed mirrors | Candidates seen in search: https://volt.bz (unresolved), https://volt.com.im (third-party claim). | **Unverified** official source; do not download from mirrors without signature/hash proof. |
| Bunni | ScriptBlox listed | https://bunni.fun/ (200). Author: https://bunnidevteam.itch.io/ | Verify current build/signature before use. |

## Local installers found (C:\Users\OG-Ai\Downloads\Programs)
- `Installer-1.1.2.exe` (Madium installer, 7,264,304 B, signed "Madium LLC"; PE32+ GUI .NET/installer bootstrap).
- `Wave Bootstrapper.exe` (9,646,632 B).

## Safety rule
Only download from the official domain/GitHub above; never from video descriptions, reuploads, or lookalike domains. Closed-source executors carry inherent account/malware risk; reverse-engineering is for feature/compatibility analysis in `H:\Unfilterd` (no redistribution of third-party binaries).
