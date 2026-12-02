// Executar com Playwright MCP browser_run_code_unsafe(filename). Usa apenas dados em memória.
async (page) => {
    const qa = await page.context().newPage();
    try {
        await qa.goto('http://localhost:30001/join');
        await qa.waitForFunction(() => globalThis.foundry?.applications?.api?.ApplicationV2);
        for (const path of [
            '/systems/custom-system-builder/css/sheet/sheet.css',
            '/systems/custom-system-builder/css/sheet/sheet-v2.css',
            '/modules/night-assassins-csb-automation/styles/na-csb-automation.css',
        ]) await qa.addStyleTag({ url: `http://localhost:30001${path}` });
        const results = [];
        for (const [width, height] of [[800, 620], [1366, 768], [1920, 1080]]) {
            await qa.setViewportSize({ width, height });
            results.push(await qa.evaluate(async () => {
                const labels = ['Nível de Personagem:', 'Rank', 'Idade:', 'Vida restante',
                    'Respiração:', 'Respiração Secundária',
                    'Compatibilidade da Respiração Secundária', 'Escolha como Acerta'];
                const fields = labels.map(label => `<div class="custom-system-field custom-system-field-full-size"><label>${label}</label><select data-qa-field><option>Respiração da Neve</option></select></div>`).join('');
                class HeaderQA extends foundry.applications.api.ApplicationV2 {
                    static DEFAULT_OPTIONS = {
                        tag: 'form', classes: ['custom-system', 'sheet', 'actor', 'actor-v2', 'na-sheet', 'na-slayer-sheet'],
                        window: { title: 'QA Slayer', resizable: true }, position: { width: 1200, height: 1200 },
                    };
                    async _renderHTML() {
                        const root = document.createElement('div');
                        root.className = 'custom-system-actor-content';
                        root.innerHTML = `<div class="custom-system-entity"><header class="sheet-header"><div class="profile-img-container" style="width:250px;height:400px;flex:0 0 250px">Retrato</div><div class="header-fields"><h1><input value="Slayer QA"></h1><div class="custom-system-customHeader"><div class="custom-system-panel"><div class="custom-system-panel grid grid-2col">${fields}</div></div></div></div></header><div class="custom-system-customBody"><div class="custom-system-panel"><div style="height:1500px">Conteúdo longo</div><button type="button" data-qa-last>Último campo</button></div></div></div>`;
                        return root;
                    }
                    _replaceHTML(root, content) { content.replaceChildren(root); }
                }
                const app = new HeaderQA();
                await app.render({ force: true });
                try {
                    const root = app.element;
                    for (const field of root.querySelectorAll('[data-qa-field]')) {
                        const bounds = field.getBoundingClientRect();
                        const cell = field.parentElement.getBoundingClientRect();
                        if (bounds.left < cell.left - 1 || bounds.right > cell.right + 1)
                            throw new Error(`Campo cortado em ${innerWidth}px: ${field.parentElement.textContent}`);
                    }
                    const scroll = root.querySelector('.window-content');
                    scroll.scrollTop = scroll.scrollHeight;
                    const last = root.querySelector('[data-qa-last]').getBoundingClientRect();
                    const viewport = scroll.getBoundingClientRect();
                    if (last.top < viewport.top || last.bottom > viewport.bottom + 1)
                        throw new Error('Último campo inacessível por scroll');
                    return { width: innerWidth, height: innerHeight, fields: labels.length, scroll: 'PASS' };
                } finally { await app.close(); }
            }));
        }
        return results;
    } finally { await qa.close(); }
}
