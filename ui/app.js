(() => {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const tauriInvoke = window.__TAURI__?.core?.invoke;
    const isTauri = !!tauriInvoke;
    console.log('[debug] TAURI available:', isTauri);

    const log = (msg, type = 'info') => {
        const logEl = $('#console-log');
        if (!logEl) return;
        const time = new Date().toLocaleTimeString();
        const entry = document.createElement('div');
        entry.className = `log-line ${type}`;
        entry.textContent = `[${time}] ${msg}`;
        logEl.appendChild(entry);
        logEl.scrollTop = logEl.scrollHeight;
        console[type === 'error' ? 'error' : 'log'](msg);
    };

    const showSection = (id) => {
        Object.values(pages).forEach(p => $(`#${p}-section`).style.display = 'none');
        $(`#${id}-section`).style.display = 'block';
        state.page = id;
    };

    const pages = {
        home: 'home-section',
        editor: 'editor-section',
        hub: 'hub-section',
        script: 'script-detail-section',
        versions: 'versions-section',
        clients: 'clients-section',
        settings: 'settings-section'
    };

    const state = {
        page: 'home',
        files: [{ name: 'untitled.lua', content: $('#code').value, active: true }],
        activeFile: 'untitled.lua',
        workspaces: [{ name: 'Default', files: [{ name: 'untitled.lua', content: $('#code').value, active: true }] }],
        activeWorkspace: 'Default',
        clients: [],
        versions: [],
        selectedDll: null,
        settings: {
            autoExecute: true,
            multiInstance: true,
            autoAttach: false,
            errorRedirect: true,
            discordRpc: false
        }
    };

    // Navigation
    $('#home-btn').onclick = () => showSection('home');
    $('#editor-btn').onclick = () => showSection('editor');
    $('#hub-btn').onclick = () => showSection('hub');
    $('#script-btn').onclick = () => showSection('script');
    $('#versions-btn').onclick = () => showSection('versions');
    $('#clients-btn').onclick = () => showSection('clients');
    $('#settings-btn').onclick = () => showSection('settings');

    // Close warning banner
    $('#close-warning').onclick = () => $('#warning-banner').style.display = 'none';

    const localScripts = [
        { id: 'local-1', title: 'Infinite Yield', description: 'Admin commands (local sample).', code: "-- Infinite Yield\nprint('Infinite Yield placeholder')" },
        { id: 'local-2', title: 'ESP Demo', description: 'ESP demo script (local sample).', code: "-- ESP demo\nprint('ESP placeholder')" }
    ];

    const renderScripts = (scripts) => {
        const container = $('#script-cards');
        container.innerHTML = '';
        scripts.forEach(s => {
            const card = document.createElement('div');
            card.className = 'script-card';
            card.innerHTML = `<h3>${s.title}</h3><p>${s.description || ''}</p><button class="btn">Load</button>`;
            card.querySelector('button').onclick = () => {
                $('#code').value = s.code || `-- ${s.title}\n`;
                showSection('editor');
                log(`Loaded script: ${s.title}`, 'info');
            };
            container.appendChild(card);
        });
    };

    // Script Hub: try ScriptBlox, fall back to local catalog
    const fetchScripts = async () => {
        log('Fetching scripts...', 'info');
        try {
            const resp = await fetch('https://scriptblox.com/api/script/fetch');
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const data = await resp.json();
            const scripts = (data?.result?.scripts || []).slice(0, 12).map((s, i) => ({
                id: s._id || `sb-${i}`,
                title: s.title || s.name || 'Untitled',
                description: s.game?.name || s.description || 'ScriptBlox script',
                code: s.script || ''
            }));
            if (!scripts.length) throw new Error('No scripts returned');
            renderScripts(scripts);
            log(`Fetched ${scripts.length} scripts from ScriptBlox`, 'info');
        } catch (e) {
            renderScripts(localScripts);
            log(`ScriptBlox unavailable (${e.message}); showing local catalog`, 'error');
        }
    };

    // Inject DLL: pick file via input, send base64 to Tauri command
    const dllInput = $('#dll-input');
    $('#inject-btn').onclick = () => {
        if (!isTauri) {
            log('Inject unavailable: running outside the Tauri app. Launch unfilterd.exe.', 'error');
            return;
        }
        dllInput.click();
    };
    dllInput.onchange = async () => {
        const file = dllInput.files?.[0];
        if (!file) return;
        $('#dll-name').textContent = file.name;
        log(`Selected DLL: ${file.name} (${file.size} bytes)`, 'info');
        try {
            const buf = await file.arrayBuffer();
            const bytes = new Uint8Array(buf);
            let binary = '';
            for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
            const dll_base64 = btoa(binary);
            const result = await tauriInvoke('inject_dll', { dllBase64: dll_base64, name: file.name });
            if (result?.success) log(result.message, 'info');
            else log(`Inject failed: ${result?.message || 'unknown error'}`, 'error');
        } catch (e) {
            log(`Inject error: ${e.message || e}`, 'error');
        } finally {
            dllInput.value = '';
        }
    };

    // Refresh clients
    $('#refresh-clients').onclick = async () => {
        log('Refreshing clients...', 'info');
        if (!isTauri) {
            log('Client refresh unavailable outside Tauri. Launch unfilterd.exe.', 'error');
            return;
        }
        try {
            const res = await tauriInvoke('get_runtime_status');
            const clients = res?.clients || [];
            const list = $('#client-list');
            list.innerHTML = '';
            clients.forEach(c => {
                const el = document.createElement('div');
                el.className = 'client-item';
                el.textContent = `${c.name} (pid ${c.pid})`;
                list.appendChild(el);
            });
            log(`Found ${clients.length} client(s)`, 'info');
        } catch (e) {
            log(`Refresh error: ${e.message || e}`, 'error');
        }
    };

    // Settings handlers
    $('#auto-execute').onchange = e => {
        state.settings.autoExecute = e.target.checked;
        log(`Auto Execute: ${state.settings.autoExecute}`, 'info');
    };
    $('#multi-instance').onchange = e => {
        state.settings.multiInstance = e.target.checked;
        log(`Multi Instance: ${state.settings.multiInstance}`, 'info');
    };
    $('#auto-attach').onchange = e => {
        state.settings.autoAttach = e.target.checked;
        log(`Auto Attach: ${state.settings.autoAttach}`, 'info');
    };
    $('#error-redirect').onchange = e => {
        state.settings.errorRedirect = e.target.checked;
        log(`Error Redirect: ${state.settings.errorRedirect}`, 'info');
    };
    $('#discord-rpc').onchange = e => {
        state.settings.discordRpc = e.target.checked;
        log(`Discord RPC: ${state.settings.discordRpc}`, 'info');
    };

    // Run script (editor) - no backend execution wired; log clearly.
    $('#run-script').onclick = () => {
        const code = $('#code').value || '';
        log(`Run requested (${code.length} chars). Script execution backend not wired in this build.`, 'error');
    };
    $('#refresh-hub').onclick = fetchScripts;

    // Init
    if (!isTauri) {
        $('#warning-banner').style.display = 'flex';
        log('Running in browser mode: Tauri commands disabled. Use unfilterd.exe.', 'error');
    } else {
        $('#warning-banner').style.display = 'none';
        log('Tauri runtime detected.', 'info');
    }
    fetchScripts();
    showSection('home');
})();