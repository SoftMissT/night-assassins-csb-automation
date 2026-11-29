import { MODULE_ID } from './constants.mjs';
import { actorKind } from './actor-kind.mjs';
import { ruleVariant } from './rules-profile.mjs';
import {
    BLADE_SOUL_BAPTISMS,
    BLADE_SOUL_COLORS,
    BLADE_SOUL_FLAG,
    BLADE_SOUL_PROP_KEY,
    BLADE_SOUL_SOCKET_TYPE,
    bladeSoulCinematicMarkup,
    bladeSoulColorFromMetalKey,
    bladeSoulColorToMetalKey,
    bladeSoulFromActor,
    bladeSoulSummary,
    bladeSoulSummaryLine,
    escapeHtml,
    findBladeSoulBaptism,
    findBladeSoulColor,
    normalizeBladeSoulCinematicPayload,
    parseBladeSoulState,
} from './blade-soul-core.mjs';

const SOCKET_CHANNEL = `module.${MODULE_ID}`;
const OVERLAY_ID = 'na-blade-soul-cinematic-overlay';
const registeredSockets = new WeakSet();

let activeCleanup = null;

function prefersReducedMotion(explicit) {
    if (typeof explicit === 'boolean') return explicit;
    try {
        return Boolean(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    } catch {
        return false;
    }
}

export function closeBladeSoulCinematic() {
    if (typeof activeCleanup === 'function') {
        const fn = activeCleanup;
        activeCleanup = null;
        fn();
    }
    const existing = globalThis.document?.getElementById?.(OVERLAY_ID);
    existing?.remove?.();
}

export function renderBladeSoulCinematicOverlay(input, { reducedMotion } = {}) {
    const payload = normalizeBladeSoulCinematicPayload(input);
    if (!payload) return null;

    const isReduced = prefersReducedMotion(reducedMotion);
    const html = bladeSoulCinematicMarkup(payload, { reducedMotion: isReduced });
    const doc = globalThis.document;
    if (!doc?.body) return { ok: true, rendered: false, payload, html };

    closeBladeSoulCinematic();

    const wrapper = doc.createElement('dialog');
    wrapper.id = OVERLAY_ID;
    wrapper.className = 'na-blood-cinematic-backdrop';
    wrapper.innerHTML = html;
    doc.body.appendChild(wrapper);
    if (typeof wrapper.showModal === 'function') {
        try {
            wrapper.showModal();
        } catch {
            // fallback if showModal is unavailable in a custom DOM stub
        }
    }

    const root = wrapper.querySelector('.na-blood-cinematic');
    const video = wrapper.querySelector('.na-blood-cinematic-video');
    const audioBtn = wrapper.querySelector('[data-na-cinematic-audio]');
    const closeBtn = wrapper.querySelector('[data-na-cinematic-close]');

    const onKeyDown = (event) => {
        if (event.key === 'Escape') closeBladeSoulCinematic();
    };
    const onCancel = (event) => {
        event.preventDefault?.();
        closeBladeSoulCinematic();
    };
    const onBackdropClick = (event) => {
        if (event.target === wrapper || event.target === root) closeBladeSoulCinematic();
    };
    const onCloseClick = () => closeBladeSoulCinematic();
    const onAudioClick = () => {
        if (!video) return;
        video.muted = false;
        void video.play?.().catch(() => {});
        if (audioBtn) audioBtn.hidden = true;
    };

    closeBtn?.addEventListener?.('click', onCloseClick);
    audioBtn?.addEventListener?.('click', onAudioClick);
    wrapper.addEventListener?.('click', onBackdropClick);
    wrapper.addEventListener?.('cancel', onCancel);
    globalThis.window?.addEventListener?.('keydown', onKeyDown);

    activeCleanup = () => {
        try {
            video?.pause?.();
        } catch {
            // ignore teardown error
        }
        try {
            if (wrapper.open && typeof wrapper.close === 'function') wrapper.close();
        } catch {
            // ignore dialog close error
        }
        closeBtn?.removeEventListener?.('click', onCloseClick);
        audioBtn?.removeEventListener?.('click', onAudioClick);
        wrapper.removeEventListener?.('click', onBackdropClick);
        wrapper.removeEventListener?.('cancel', onCancel);
        globalThis.window?.removeEventListener?.('keydown', onKeyDown);
        wrapper.remove?.();
    };

    if (!isReduced && video) {
        video.addEventListener?.('error', () => {
            root?.classList?.add('is-video-fallback');
        });
        const playPromise = video.play?.();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
                video.muted = true;
                if (audioBtn) audioBtn.hidden = false;
                void video.play?.().catch(() => {
                    root?.classList?.add('is-video-fallback');
                });
            });
        }
    }

    return { ok: true, rendered: true, payload, close: closeBladeSoulCinematic };
}

export function playBladeSoulCinematic(input = {}, options = {}) {
    if (ruleVariant('metal') === 'vanilla') {
        const message = 'As cinemáticas da Alma da Lâmina são exclusivas da variante Homebrew.';
        globalThis.ui?.notifications?.warn?.(message);
        return { ok: false, reason: message };
    }

    const shouldBroadcast = options.broadcast ?? input?.broadcast ?? true;
    if (shouldBroadcast && globalThis.game?.user && !globalThis.game.user.isGM) {
        const message = 'Somente o GM pode transmitir cinemáticas da Alma da Lâmina para a mesa.';
        globalThis.ui?.notifications?.warn?.(message);
        return { ok: false, reason: message };
    }

    const resolvedActor =
        input?.actor?.documentName === 'Actor'
            ? input.actor
            : input?.actorUuid && typeof globalThis.fromUuidSync === 'function'
              ? globalThis.fromUuidSync(input.actorUuid)
              : null;
    const enrichedInput =
        resolvedActor && !input?.actorName
            ? { ...input, actorName: resolvedActor.name ?? 'Caçador' }
            : input;

    const payload = normalizeBladeSoulCinematicPayload(enrichedInput);
    if (!payload) return null;

    let broadcasted = false;
    if (shouldBroadcast && globalThis.game?.socket?.emit) {
        globalThis.game.socket.emit(SOCKET_CHANNEL, {
            type: BLADE_SOUL_SOCKET_TYPE,
            payload,
        });
        broadcasted = true;
    }

    const view = renderBladeSoulCinematicOverlay(payload, { reducedMotion: options.reducedMotion });
    return {
        ok: true,
        payload,
        broadcasted,
        rendered: Boolean(view?.rendered),
        close: view?.close ?? closeBladeSoulCinematic,
    };
}

let actorMetalHookRegistered = false;

export function registerBladeSoulRuntime() {
    if (!actorMetalHookRegistered && typeof globalThis.Hooks?.on === 'function') {
        actorMetalHookRegistered = true;
        globalThis.Hooks.on('updateActor', async (actor, changes, options) => {
            if (options?.naBladeSoul) return;
            if (!changes?.system?.props || !Object.hasOwn(changes.system.props, 'metal_escolhido')) return;
            if (actorKind(actor) !== 'slayer' || ruleVariant('metal') === 'vanilla') return;
            const activeGm = globalThis.game?.users?.activeGM;
            if (activeGm ? !activeGm.isSelf : !globalThis.game?.user?.isGM && !actor.isOwner) return;

            const newColor = bladeSoulColorFromMetalKey(changes.system.props.metal_escolhido);
            const current = bladeSoulFromActor(actor) ?? parseBladeSoulState(null);
            if (current.color === newColor && actor.system?.props?.alma_lamina_resumo) return;

            const nextState = parseBladeSoulState({ ...current, color: newColor });
            const summary = bladeSoulSummary(nextState);
            await actor.setFlag?.(MODULE_ID, BLADE_SOUL_FLAG, nextState);
            await actor.update?.(
                {
                    [`system.props.${BLADE_SOUL_PROP_KEY}`]: JSON.stringify(nextState),
                    'system.props.alma_lamina_pdr_bonus': summary.pdrMaxBonus,
                    'system.props.alma_lamina_resumo': bladeSoulSummaryLine(summary),
                },
                { naCsbAutomation: true, naBladeSoul: true }
            );
        });
    }

    const socket = globalThis.game?.socket;
    if (!socket?.on || registeredSockets.has(socket)) return false;
    registeredSockets.add(socket);

    socket.on(SOCKET_CHANNEL, (message = {}) => {
        if (!message || message.type !== BLADE_SOUL_SOCKET_TYPE) return;
        const payload = normalizeBladeSoulCinematicPayload(message.payload);
        if (!payload) return;
        renderBladeSoulCinematicOverlay(payload);
    });
    return true;
}

export function getBladeSoulState(target) {
    if (!target) return parseBladeSoulState(null);
    if (target.documentName === 'Actor') {
        return bladeSoulFromActor(target) ?? parseBladeSoulState(null);
    }
    const itemFlag = target.getFlag?.(MODULE_ID, BLADE_SOUL_FLAG) ?? target.flags?.[MODULE_ID]?.[BLADE_SOUL_FLAG];
    if (itemFlag) return parseBladeSoulState(itemFlag);
    if (target.parent?.documentName === 'Actor') {
        return bladeSoulFromActor(target.parent) ?? parseBladeSoulState(null);
    }
    return parseBladeSoulState(target.system?.props?.[BLADE_SOUL_PROP_KEY]);
}

function assertHomebrewAndGm(actionLabel = 'alterar a Alma da Lâmina') {
    if (!globalThis.game?.user?.isGM) {
        const message = `Somente o GM pode ${actionLabel}.`;
        globalThis.ui?.notifications?.warn?.(message);
        throw new Error(message);
    }
    if (ruleVariant('metal') === 'vanilla') {
        const message = 'A Alma da Lâmina é exclusiva da variante Homebrew (Metal da Nichirin em Vanilla).';
        globalThis.ui?.notifications?.warn?.(message);
        return { ok: false, reason: message };
    }
    return { ok: true };
}

export async function saveBladeSoulState({ actor = null, item = null, state = {} } = {}) {
    const gate = assertHomebrewAndGm('salvar a Alma da Lâmina');
    if (!gate.ok) return gate;

    const normalized = parseBladeSoulState(state);
    const summary = bladeSoulSummary(normalized);
    const json = JSON.stringify(normalized);
    const metalKey = bladeSoulColorToMetalKey(normalized.color);
    if (item?.setFlag) {
        await item.setFlag(MODULE_ID, BLADE_SOUL_FLAG, normalized);
    }
    if (actor) {
        if (actor.setFlag) {
            await actor.setFlag(MODULE_ID, BLADE_SOUL_FLAG, normalized);
        }
        if (actor.update) {
            const patch = {
                [`system.props.${BLADE_SOUL_PROP_KEY}`]: json,
                'system.props.alma_lamina_pdr_bonus': summary.pdrMaxBonus,
                'system.props.alma_lamina_resumo': bladeSoulSummaryLine(summary),
            };
            if (metalKey) {
                patch['system.props.metal_escolhido'] = metalKey;
            }
            await actor.update(patch, { naCsbAutomation: true, naBladeSoul: true });
        }
    }
    return { ok: true, state: normalized, summary };
}

function worldSlayerActors(preferred) {
    const map = new Map();
    if (preferred?.uuid || preferred?.id) map.set(preferred.uuid ?? preferred.id, preferred);
    for (const actor of globalThis.game?.actors ?? []) {
        if (actorKind(actor) === 'slayer') map.set(actor.uuid ?? actor.id, actor);
    }
    return [...map.values()];
}

async function resolveTargetActor(options = {}) {
    if (options.actor?.documentName === 'Actor') return options.actor;
    if (options.actorUuid && typeof globalThis.fromUuid === 'function') {
        const doc = await globalThis.fromUuid(options.actorUuid);
        const resolved = doc?.actor ?? doc;
        if (resolved?.documentName === 'Actor') return resolved;
    }
    const controlled = globalThis.canvas?.ready ? (globalThis.canvas.tokens?.controlled ?? []) : [];
    const fromToken = controlled[0]?.actor ?? null;
    if (fromToken && actorKind(fromToken) === 'slayer') return fromToken;
    const fromChar = globalThis.game?.user?.character ?? null;
    if (fromChar && actorKind(fromChar) === 'slayer') return fromChar;
    return worldSlayerActors(null)[0] ?? null;
}

export function bladeSoulDialogHtml({ actors, selectedActor, state }) {
    const summary = bladeSoulSummary(state);
    const actorOptions = actors
        .map((entry) => {
            const id = entry.uuid ?? entry.id;
            const selected = id === (selectedActor?.uuid ?? selectedActor?.id) ? ' selected' : '';
            return `<option value="${escapeHtml(id)}"${selected}>${escapeHtml(entry.name)}</option>`;
        })
        .join('');

    const colorOptions = [
        '<option value="">[Não revelada]</option>',
        ...BLADE_SOUL_COLORS.map((c) => {
            const selected = c.key === summary.state.color ? ' selected' : '';
            return `<option value="${c.key}"${selected}>${c.roll}. ${escapeHtml(c.label)} — ${escapeHtml(c.title)}</option>`;
        }),
    ].join('');

    const baptismOptions = [
        '<option value="">[Ainda não forjada / secreto]</option>',
        ...BLADE_SOUL_BAPTISMS.map((b) => {
            const selected = b.key === summary.state.baptism ? ' selected' : '';
            return `<option value="${b.key}"${selected}>d6=${b.roll} · ${escapeHtml(b.label)}</option>`;
        }),
    ].join('');

    const discountText = summary.totalPdrDiscount > 0 ? `-${summary.totalPdrDiscount} PDR` : '0';

    return `
        <div class="na-csb-automation na-dual-soul-panel na-blade-soul-console">
            <header class="na-blood-ritual-header">
                <div class="na-blood-ritual-title-group">
                    <span class="na-dual-soul-kicker">Controle GM · Homebrew Exclusivo</span>
                    <h2>Alma da Lâmina & Primeiro Toque</h2>
                </div>
                <p class="na-blood-ritual-subtitle">Camada independente do Demônio. Descontos de PDR (Cinza -1 e Identidade -1) acumulam até mínimo 0.</p>
            </header>

            <div class="na-blood-ritual-grid">
                <section class="na-blood-ritual-controls">
                    <div class="na-blood-ritual-fields">
                        <label class="na-blood-ritual-field">
                            <span>Caçador (Portador)</span>
                            <select name="actorId">${actorOptions}</select>
                        </label>

                        <div class="na-blood-ritual-field-pair">
                            <label class="na-blood-ritual-field">
                                <span>Cor (1d12)</span>
                                <select name="color">${colorOptions}</select>
                            </label>
                            <label class="na-blood-ritual-field">
                                <span>Batismo de Forja (1d6 GM)</span>
                                <select name="baptism">${baptismOptions}</select>
                            </label>
                        </div>

                        <div class="na-blood-ritual-field-pair">
                            <label class="na-blood-ritual-field">
                                <span>Nome do Koe (Voz do Metal)</span>
                                <input type="text" name="koeName" value="${escapeHtml(summary.state.koeName)}" placeholder="Não é o Demônio" maxlength="80" />
                            </label>
                            <label class="na-blood-ritual-field">
                                <span>Metal / Núcleo de Liga</span>
                                <input type="text" name="metalAlloy" value="${escapeHtml(summary.state.metalAlloy)}" placeholder="Ex.: Nichirin Tamahagane" maxlength="80" />
                            </label>
                        </div>

                        <div class="na-blood-ritual-field-pair">
                            <label class="na-blood-ritual-field">
                                <span>Marcas de Memória</span>
                                <input type="number" name="marks" min="0" max="999" value="${summary.state.marks}" />
                            </label>
                            <label class="na-blood-ritual-field">
                                <span>Névoa Espiritual (0–5)</span>
                                <input type="number" name="mist" min="0" max="5" value="${summary.state.mist}" />
                            </label>
                        </div>

                        <label class="na-blood-ritual-check">
                            <input type="checkbox" name="baptismRevealed"${summary.state.baptismRevealed ? ' checked' : ''} />
                            <span>Batismo revelado ao jogador</span>
                        </label>

                        <label class="na-blood-ritual-check">
                            <input type="checkbox" name="broadcast" checked />
                            <span>Transmitir cinemática 16:9 para a mesa ao disparar vídeo</span>
                        </label>
                    </div>
                </section>

                <aside class="na-blood-ritual-stage-card na-blade-soul-card">
                    <div class="na-blade-soul-status-head">
                        <span class="na-blade-badge" data-na-bs-stage>${escapeHtml(summary.stage.label)}</span>
                        <span class="na-blade-badge is-pdr" data-na-bs-discount>Formas: ${discountText}</span>
                    </div>

                    <div class="na-blade-soul-metrics">
                        <div>
                            <span>PDR Máximo</span>
                            <strong data-na-bs-pdr-max>+${summary.pdrMaxBonus}</strong>
                        </div>
                        <div>
                            <span>Névoa Efetiva</span>
                            <strong data-na-bs-mist>${summary.effectiveMist}/5${summary.mistImmune ? ' (Imune)' : ''}</strong>
                        </div>
                    </div>

                    <p class="na-blade-soul-effect" data-na-bs-color-summary>${escapeHtml(summary.color?.summary ?? 'Selecione ou role a Cor (1d12).')}</p>
                    <p class="na-blade-soul-effect is-muted" data-na-bs-baptism-summary>${escapeHtml(summary.baptism?.effect ?? 'Batismo de Forja secreto ainda não rolado.')}</p>

                    <div class="na-blade-soul-actions">
                        <button type="button" class="na-blade-tool-btn" data-na-bs-action="roll-baptism">Rolar 1d6 Batismo (GM)</button>
                        <button type="button" class="na-blade-tool-btn" data-na-bs-action="roll-color">Rolar 1d12 Cor</button>
                    </div>

                    <div class="na-blade-soul-cinematics">
                        <button type="button" class="na-blade-video-btn is-forge" data-na-bs-video="batismo-forja">
                            <i class="fa-solid fa-hammer" aria-hidden="true"></i>
                            <span>Tocar Vídeo: Batismo de Forja</span>
                        </button>
                        <button type="button" class="na-blade-video-btn is-cinza" data-na-bs-video="primeiro-toque-cinza">
                            <i class="fa-solid fa-film" aria-hidden="true"></i>
                            <span>Tocar Vídeo: Primeiro Toque (Cinza)</span>
                        </button>
                    </div>
                </aside>
            </div>
        </div>
    `;
}

function readBladeSoulForm(button, dialog) {
    const root = button?.form ?? dialog?.element ?? null;
    const val = (name) => root?.querySelector?.(`[name="${name}"]`)?.value ?? '';
    const checked = (name) => Boolean(root?.querySelector?.(`[name="${name}"]`)?.checked ?? false);
    return {
        actorId: String(val('actorId')).trim(),
        broadcast: root?.querySelector?.('[name="broadcast"]')?.checked !== false,
        state: {
            color: String(val('color')).trim(),
            baptism: String(val('baptism')).trim(),
            baptismRevealed: checked('baptismRevealed'),
            koeName: String(val('koeName')).trim(),
            metalAlloy: String(val('metalAlloy')).trim(),
            marks: Math.max(0, Math.trunc(Number(val('marks')) || 0)),
            mist: Math.min(5, Math.max(0, Math.trunc(Number(val('mist')) || 0))),
        },
    };
}

export async function openBladeSoulManager(options = {}) {
    const gate = assertHomebrewAndGm('gerenciar a Alma da Lâmina');
    if (!gate.ok) return gate;

    const preferred = await resolveTargetActor(options);
    const actors = worldSlayerActors(preferred);
    if (actors.length === 0) {
        globalThis.ui?.notifications?.warn?.('Nenhum Caçador encontrado no mundo.');
        return null;
    }

    const selectedActor = preferred ?? actors[0];
    const initialState = getBladeSoulState(options.item ?? selectedActor);

    const decision = await foundry.applications.api.DialogV2.wait({
        classes: ['na-dual-soul-dialog', 'na-blood-ritual-window'],
        position: { width: 780 },
        window: { title: 'Alma da Lâmina — Homebrew' },
        content: bladeSoulDialogHtml({ actors, selectedActor, state: initialState }),
        modal: true,
        rejectClose: false,
        render: (_event, dialog) => {
            const root = dialog?.element;
            if (!root) return;
            const actorSelect = root.querySelector?.('[name="actorId"]');
            const colorSelect = root.querySelector?.('[name="color"]');
            const baptismSelect = root.querySelector?.('[name="baptism"]');
            const koeInput = root.querySelector?.('[name="koeName"]');
            const metalInput = root.querySelector?.('[name="metalAlloy"]');
            const marksInput = root.querySelector?.('[name="marks"]');
            const mistInput = root.querySelector?.('[name="mist"]');
            const revealedCheck = root.querySelector?.('[name="baptismRevealed"]');
            const broadcastCheck = root.querySelector?.('[name="broadcast"]');

            const stageEl = root.querySelector?.('[data-na-bs-stage]');
            const discountEl = root.querySelector?.('[data-na-bs-discount]');
            const pdrMaxEl = root.querySelector?.('[data-na-bs-pdr-max]');
            const mistEl = root.querySelector?.('[data-na-bs-mist]');
            const colorEl = root.querySelector?.('[data-na-bs-color-summary]');
            const baptismEl = root.querySelector?.('[data-na-bs-baptism-summary]');

            const syncPreview = () => {
                const summary = bladeSoulSummary({
                    color: colorSelect?.value ?? '',
                    baptism: baptismSelect?.value ?? '',
                    marks: marksInput?.value ?? 0,
                    mist: mistInput?.value ?? 0,
                });
                if (stageEl) stageEl.textContent = summary.stage.label;
                if (discountEl) {
                    discountEl.textContent =
                        summary.totalPdrDiscount > 0 ? `Formas: -${summary.totalPdrDiscount} PDR` : 'Formas: 0';
                }
                if (pdrMaxEl) pdrMaxEl.textContent = `+${summary.pdrMaxBonus}`;
                if (mistEl) {
                    mistEl.textContent = `${summary.effectiveMist}/5${summary.mistImmune ? ' (Imune)' : ''}`;
                }
                if (colorEl) {
                    colorEl.textContent = summary.color?.summary ?? 'Selecione ou role a Cor (1d12).';
                }
                if (baptismEl) {
                    baptismEl.textContent = summary.baptism?.effect ?? 'Batismo de Forja secreto ainda não rolado.';
                }
            };

            const applyActorState = () => {
                const chosen = actors.find((a) => (a.uuid ?? a.id) === actorSelect?.value) ?? selectedActor;
                const st = getBladeSoulState(chosen);
                if (colorSelect) colorSelect.value = st.color;
                if (baptismSelect) baptismSelect.value = st.baptism;
                if (koeInput) koeInput.value = st.koeName;
                if (metalInput) metalInput.value = st.metalAlloy;
                if (marksInput) marksInput.value = String(st.marks);
                if (mistInput) mistInput.value = String(st.mist);
                if (revealedCheck) revealedCheck.checked = st.baptismRevealed;
                syncPreview();
            };

            actorSelect?.addEventListener?.('change', applyActorState);
            for (const el of [colorSelect, baptismSelect, marksInput, mistInput]) {
                el?.addEventListener?.('change', syncPreview);
                el?.addEventListener?.('input', syncPreview);
            }

            root.querySelector?.('[data-na-bs-action="roll-baptism"]')?.addEventListener?.('click', () => {
                const roll = Math.floor(Math.random() * 6) + 1;
                const entry = findBladeSoulBaptism(roll);
                if (entry && baptismSelect) {
                    baptismSelect.value = entry.key;
                    if (entry.startingMarks && Number(marksInput?.value || 0) < 1 && marksInput) {
                        marksInput.value = String(entry.startingMarks);
                    }
                    syncPreview();
                    globalThis.ui?.notifications?.info?.(`Batismo secreto (1d6 = ${roll}): ${entry.label}`);
                }
            });

            root.querySelector?.('[data-na-bs-action="roll-color"]')?.addEventListener?.('click', () => {
                const roll = Math.floor(Math.random() * 12) + 1;
                const entry = findBladeSoulColor(roll);
                if (entry && colorSelect) {
                    colorSelect.value = entry.key;
                    syncPreview();
                    globalThis.ui?.notifications?.info?.(`Cor da Lâmina (1d12 = ${roll}): ${entry.label}`);
                }
            });

            for (const btn of root.querySelectorAll?.('[data-na-bs-video]') ?? []) {
                btn.addEventListener?.('click', () => {
                    const kind = btn.dataset?.naBsVideo ?? '';
                    const chosen = actors.find((a) => (a.uuid ?? a.id) === actorSelect?.value) ?? selectedActor;
                    playBladeSoulCinematic(
                        {
                            kind,
                            actorName: chosen?.name ?? 'Caçador',
                            weaponName: options.item?.name ?? (metalInput?.value || 'Nichirin'),
                        },
                        { broadcast: broadcastCheck?.checked !== false }
                    );
                });
            }
        },
        buttons: [
            {
                action: 'save',
                label: 'Salvar Alma da Lâmina',
                default: true,
                callback: (_event, button, dialog) => ({ mode: 'save', ...readBladeSoulForm(button, dialog) }),
            },
            {
                action: 'cancel',
                label: 'Fechar',
                callback: () => null,
            },
        ],
    });

    if (!decision || decision.mode !== 'save') return null;

    const postGate = assertHomebrewAndGm('salvar a Alma da Lâmina');
    if (!postGate.ok) return postGate;

    const targetActor = actors.find((a) => (a.uuid ?? a.id) === decision.actorId) ?? selectedActor;
    const saved = await saveBladeSoulState({
        actor: targetActor,
        item: options.item ?? null,
        state: decision.state,
    });
    if (saved.ok) {
        globalThis.ui?.notifications?.info?.(
            `Alma da Lâmina salva para ${targetActor.name}: ${saved.summary.stage.label}${saved.summary.color ? ` · ${saved.summary.color.label}` : ''}.`
        );
    }
    return saved;
}
