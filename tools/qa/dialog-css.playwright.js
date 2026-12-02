// Executar com Playwright MCP browser_run_code_unsafe(filename), no mundo de teste autenticado.
async (page) => {
    const authorized = await page.evaluate(() =>
        location.origin === 'http://localhost:30001' && location.pathname === '/game' &&
        globalThis.game?.ready && game.user?.isGM && game.world?.id === 'qa-csb-na'
    );
    if (!authorized) return { status: 'blocked', reason: 'Entre como GM no mundo qa-csb-na da porta 30001.' };

    const runId = `dialog-css-${Date.now()}`;
    const originalSize = page.viewportSize() ?? await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    const originalSelection = await page.evaluate(() => ({
        sceneId: canvas.scene?.id,
        ids: canvas.tokens?.controlled.map(token => token.id) ?? [],
    }));
    const restoreSelection = () => page.evaluate(({ sceneId, ids }) => {
        if (canvas.scene?.id !== sceneId) return false;
        const layer = canvas.tokens;
        if (!layer) return ids.length === 0;
        const current = layer.controlled;
        if (current.length === ids.length && current.every(token => ids.includes(token.id))) return true;
        layer.releaseAll();
        for (const id of ids) layer.get(id)?.control({ releaseOthers: false });
        return true;
    }, originalSelection);
    const report = [];
    const cases = [
        ['destino', 'Criar Item'],
        ['item', 'Criar Item —'],
        ['catalogo', 'Adicionar Item —'],
        ['bonus', 'Auditar bônus'],
        ['diagnostico', 'Night Assassins — Diagnóstico'],
        ['relato', 'Night Assassins Registrar diagnóstico'],
        ['habilidades', 'Habilidades da Arma Especial'],
        ['duplicatas', 'Diagnóstico '],
    ];
    try {
        for (const [width, height] of [[1366, 768], [1920, 1080]]) {
            await page.setViewportSize({ width, height });
            for (const [surface, title] of cases) {
                let dialogId;
                try {
                    // O Foundry também usa Tab para selecionar tokens fora do diálogo.
                    if (surface === 'destino' && (originalSelection.ids.length || !await restoreSelection())) {
                        report.push({ surface, width, skipped: 'O seletor exige a cena inicial sem token selecionado.' });
                        continue;
                    }
                    const skipped = await page.evaluate(async ({ runId, surface, title }) => {
                        const root = '/modules/night-assassins-csb-automation/scripts/';
                        const actor = game.actors.get('e09ww11qLiUwc1a2') ??
                            game.actors.find(entry => entry.type === 'character' && entry.name.startsWith('QA '));
                        const states = foundry.applications.instances;
                        const state = globalThis[runId] = { existing: Array.from(states.keys()), title };
                        let open;
                        if (['destino', 'item', 'catalogo'].includes(surface)) {
                            const { openGenericItemCreator, openItemCreator } = await import(root + 'item-creator.mjs');
                            const catalog = surface === 'catalogo';
                            const destination = surface === 'destino';
                            if (!actor) return 'Ficha de QA ausente.';
                            if (destination) {
                                if (canvas.tokens.controlled.length || game.user.character)
                                    return 'O seletor exige GM sem ficha ou token selecionado.';
                            }
                            open = () => (catalog ? openItemCreator : openGenericItemCreator)(
                                destination ? {} : { actorUuid: actor.uuid }
                            );
                        } else if (surface === 'bonus') {
                            if (!actor) return 'Ficha de QA ausente.';
                            const { openDerivedBonusAudit } = await import(root + 'derived-bonus-service.mjs');
                            open = () => openDerivedBonusAudit({ actor });
                        } else if (surface === 'diagnostico' || surface === 'relato') {
                            const { openDiagnosticManager, openDiagnosticReportDialog } = await import(root + 'diagnostic-journal.mjs');
                            open = surface === 'diagnostico' ? openDiagnosticManager : openDiagnosticReportDialog;
                        } else if (surface === 'habilidades') {
                            const item = actor?.items.find(entry => entry.id === 'Qpmo7KcmYDrK8Er9') ??
                                actor?.items.find(entry => entry.name.startsWith('QA ') &&
                                    entry.system?.props?.arma_categoria === 'especial' &&
                                    entry.system.props.arma_especial_habilidades_json);
                            if (!item) return 'Arma especial de QA ausente.';
                            const { openSpecialWeaponAbilities } = await import(root + 'special-weapon-service.mjs');
                            open = () => openSpecialWeaponAbilities({ itemUuid: item.uuid });
                        } else {
                            const { diagnoseDuplicateWeapons, duplicateWeaponGroups } = await import(root + 'weapon-duplicates-tool.mjs');
                            const candidate = game.actors.find(entry => entry.name.startsWith('QA ') &&
                                duplicateWeaponGroups(entry).length === 1);
                            if (!candidate) return 'Nenhuma ficha de QA com exatamente um grupo de duplicatas.';
                            open = () => diagnoseDuplicateWeapons(candidate);
                        }
                        state.done = Promise.resolve().then(open).then(
                            () => { state.finished = true; },
                            error => { state.error = String(error); }
                        );
                        return null;
                    }, { runId, surface, title });
                    if (skipped) {
                        report.push({ surface, width, skipped });
                        continue;
                    }

                    const handle = await page.waitForFunction(key => {
                        const state = globalThis[key];
                        if (state.error || state.finished) return { error: state.error ?? 'A operação encerrou sem abrir o diálogo.' };
                        const current = Array.from(foundry.applications.instances.values()).find(app =>
                            !state.existing.includes(app.id) && app.title?.startsWith(state.title) &&
                            app.element?.querySelector('.dialog-content')
                        );
                        return current ? { id: current.id } : false;
                    }, runId, { timeout: 6000 });
                    const opened = await handle.jsonValue();
                    await handle.dispose();
                    if (opened.error) throw new Error(opened.error);
                    dialogId = opened.id;
                    const dialog = page.locator(`[id=${JSON.stringify(dialogId)}]`);
                    await dialog.waitFor({ state: 'visible' });
                    const screenshot = `.playwright-mcp/${runId}-${surface}-${width}.png`;
                    await dialog.screenshot({ path: screenshot, animations: 'disabled' });
                    const layout = await dialog.evaluate(root => {
                        const content = root.querySelector('.dialog-content');
                        const footer = root.querySelector('.form-footer');
                        const within = (outer, inner) => inner.left >= outer.left - 2 &&
                            inner.right <= outer.right + 2 && inner.top >= outer.top - 2 && inner.bottom <= outer.bottom + 2;
                        const bounds = root.getBoundingClientRect();
                        const fields = [...content.querySelectorAll('input:not([type="hidden"]), select, textarea')];
                        const tableScroll = content.querySelector('.na-form-table-scroll');
                        const last = fields.at(-1) ?? content.querySelector('tbody tr:last-child');
                        const initialScroll = content.scrollTop;
                        last?.scrollIntoView({ block: 'end', inline: 'nearest' });
                        const clip = content.getBoundingClientRect();
                        const lastRect = last?.getBoundingClientRect();
                        const reachable = !lastRect || (lastRect.bottom <= clip.bottom + 2 && lastRect.bottom > clip.top);
                        content.scrollTop = initialScroll;
                        return {
                            styled: root.classList.contains('na-form-creator-window'),
                            width: Math.round(bounds.width),
                            height: Math.round(bounds.height),
                            gridTracks: [...content.querySelectorAll('.na-form-grid')]
                                .map(grid => getComputedStyle(grid).gridTemplateColumns),
                            textareaHeights: fields.filter(field => field.tagName === 'TEXTAREA')
                                .map(field => Math.round(field.getBoundingClientRect().height)),
                            fitsViewport: within({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }, bounds),
                            footerFits: Boolean(footer) && within(bounds, footer.getBoundingClientRect()) &&
                                [...footer.querySelectorAll('button')].every(button => within(bounds, button.getBoundingClientRect())),
                            horizontalOverflow: content.scrollWidth > content.clientWidth + 2,
                            tableNeedsHorizontalScroll: tableScroll
                                ? tableScroll.scrollWidth > tableScroll.clientWidth + 2 : null,
                            labels: fields.length,
                            unlabeled: fields.filter(field => !field.labels?.length && !field.getAttribute('aria-label'))
                                .map(field => field.name),
                            lastControlReachable: reachable,
                        };
                    });
                    const buttons = dialog.locator('.form-footer button:enabled');
                    if (await buttons.count() > 1) {
                        await buttons.first().focus();
                        await page.keyboard.press('Tab');
                    } else {
                        await dialog.locator('.window-header button:visible').last().focus();
                        await page.keyboard.press('Tab');
                    }
                    const focus = await dialog.evaluate(root => {
                        const active = document.activeElement;
                        if (!root.contains(active)) return { inside: false, visible: false };
                        const css = getComputedStyle(active);
                        return {
                            inside: true,
                            visible: active.matches(':focus-visible') &&
                                ((css.outlineStyle !== 'none' && parseFloat(css.outlineWidth) > 0) || css.boxShadow !== 'none'),
                        };
                    });
                    report.push({ surface, viewport: [width, height], ...layout, focus, screenshot });
                } catch (error) {
                    report.push({ surface, viewport: [width, height], error: error.message });
                } finally {
                    await page.evaluate(async ({ runId, dialogId }) => {
                        const state = globalThis[runId];
                        if (!state) return;
                        const instances = foundry.applications.instances;
                        const dialogs = dialogId ? [instances.get(dialogId)] : Array.from(instances.values())
                            .filter(app => !state.existing.includes(app.id) && app.title?.startsWith(state.title));
                        for (const dialog of dialogs) await dialog?.close();
                        await Promise.race([state.done, new Promise(resolve => setTimeout(resolve, 250))]);
                        delete globalThis[runId];
                    }, { runId, dialogId });
                }
            }
        }
        return report;
    } finally {
        try {
            await restoreSelection();
        } finally {
            await page.setViewportSize(originalSize);
        }
    }
}
