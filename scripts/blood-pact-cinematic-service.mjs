import { MODULE_ID } from './constants.mjs';
import { actorKind } from './actor-kind.mjs';
import { bloodPactPayment } from './blood-pact-core.mjs';
import {
    BLOOD_PACT_CINEMATIC_SOCKET_TYPE,
    BLOOD_PACT_PRESET_WEAPONS,
    BLOOD_PACT_TIMING,
    bloodPactCinematicMarkup,
    bloodPactRitualPreviewState,
    computeDrainProgress,
    escapeHtml,
    normalizeBloodPactCinematicPayload,
} from './blood-pact-cinematic-core.mjs';

const SOCKET_CHANNEL = `module.${MODULE_ID}`;
const OVERLAY_ID = 'na-blood-pact-cinematic-overlay';
const registeredSockets = new WeakSet();

let activeCleanup = null;

function prefersReducedMotion(explicit) {
    if (typeof explicit === 'boolean') return explicit;
    try {
        return Boolean(
            globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        );
    } catch {
        return false;
    }
}

export function closeBloodPactCinematic() {
    if (typeof activeCleanup === 'function') {
        const fn = activeCleanup;
        activeCleanup = null;
        fn();
    }
    const existing = globalThis.document?.getElementById?.(OVERLAY_ID);
    existing?.remove?.();
}

/**
 * Renderiza o palco 16:9 híbrido localmente no DOM do navegador.
 * Em ambiente headless (testes Node sem `document`), retorna um descritor seguro.
 */
export function renderBloodPactCinematicOverlay(input, { reducedMotion } = {}) {
    const payload = normalizeBloodPactCinematicPayload(input);
    if (!payload) return null;

    const isReduced = prefersReducedMotion(reducedMotion);
    const html = bloodPactCinematicMarkup(payload, { reducedMotion: isReduced });

    const doc = globalThis.document;
    if (!doc?.body) {
        return { ok: true, rendered: false, payload, html };
    }

    closeBloodPactCinematic();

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
    const pdvCount = wrapper.querySelector('[data-na-pdv-count]');
    const pdvBar = wrapper.querySelector('[data-na-pdv-bar]');
    const sealBanner = wrapper.querySelector('[data-na-seal-reveal]');
    const audioBtn = wrapper.querySelector('[data-na-cinematic-audio]');
    const closeBtn = wrapper.querySelector('[data-na-cinematic-close]');

    let rafId = null;
    let closed = false;
    const startedAt = Date.now();

    const applyProgress = (elapsedMs) => {
        const state = computeDrainProgress(elapsedMs, payload);
        if (pdvCount) pdvCount.textContent = String(state.currentPdv);
        if (pdvBar) pdvBar.style.width = `${state.barPct}%`;
        if (state.sealRevealed) {
            root?.classList?.add('is-sealed');
            sealBanner?.classList?.add('is-visible');
        }
        return state;
    };

    const tick = () => {
        if (closed) return;
        const elapsedMs =
            video && Number.isFinite(video.currentTime) && video.currentTime > 0
                ? video.currentTime * 1000
                : Date.now() - startedAt;
        const state = applyProgress(elapsedMs);
        if (!state.sealRevealed && elapsedMs < BLOOD_PACT_TIMING.durationMs) {
            rafId = globalThis.requestAnimationFrame?.(tick) ?? null;
        }
    };

    const onKeyDown = (event) => {
        if (event.key === 'Escape') closeBloodPactCinematic();
    };
    const onCancel = (event) => {
        event.preventDefault?.();
        closeBloodPactCinematic();
    };
    const onBackdropClick = (event) => {
        if (event.target === wrapper || event.target === root) {
            closeBloodPactCinematic();
        }
    };
    const onCloseClick = () => closeBloodPactCinematic();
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
        closed = true;
        if (rafId !== null) globalThis.cancelAnimationFrame?.(rafId);
        try {
            video?.pause?.();
        } catch {
            // ignore media teardown issues
        }
        try {
            if (wrapper.open && typeof wrapper.close === 'function') wrapper.close();
        } catch {
            // ignore dialog close issues
        }
        closeBtn?.removeEventListener?.('click', onCloseClick);
        audioBtn?.removeEventListener?.('click', onAudioClick);
        wrapper.removeEventListener?.('click', onBackdropClick);
        wrapper.removeEventListener?.('cancel', onCancel);
        globalThis.window?.removeEventListener?.('keydown', onKeyDown);
        wrapper.remove?.();
    };

    if (!isReduced) {
        if (video) {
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
        rafId = globalThis.requestAnimationFrame?.(tick) ?? null;
    }

    return { ok: true, rendered: true, payload, close: closeBloodPactCinematic };
}

/**
 * Dispara a cinemática híbrida do Pacto de Sangue localmente e, opcionalmente,
 * transmite para os demais jogadores conectados via socket do módulo.
 */
export function playBloodPactCinematic(input, { broadcast = true, reducedMotion } = {}) {
    const payload = normalizeBloodPactCinematicPayload(input);
    if (!payload) return null;

    let broadcasted = false;
    if (broadcast && globalThis.game?.socket?.emit) {
        globalThis.game.socket.emit(SOCKET_CHANNEL, {
            type: BLOOD_PACT_CINEMATIC_SOCKET_TYPE,
            payload,
        });
        broadcasted = true;
    }

    const view = renderBloodPactCinematicOverlay(payload, { reducedMotion });
    return {
        ok: true,
        payload,
        broadcasted,
        rendered: Boolean(view?.rendered),
        close: view?.close ?? closeBloodPactCinematic,
    };
}

/**
 * Registra o listener de socket (idempotente) para exibir o rito de sangue
 * recebido de outro cliente sem jamais mutar ficha ou aceitar URL arbitrária.
 */
export function registerBloodPactCinematicRuntime() {
    const socket = globalThis.game?.socket;
    if (!socket?.on || registeredSockets.has(socket)) return false;
    registeredSockets.add(socket);

    socket.on(SOCKET_CHANNEL, (message = {}) => {
        if (!message || message.type !== BLOOD_PACT_CINEMATIC_SOCKET_TYPE) return;
        const payload = normalizeBloodPactCinematicPayload(message.payload);
        if (!payload) return;
        renderBloodPactCinematicOverlay(payload);
    });
    return true;
}

async function resolveTargetSlayer(options = {}) {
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
    const worldSlayers = [...(globalThis.game?.actors ?? [])].filter(
        (entry) => actorKind(entry) === 'slayer'
    );
    return worldSlayers[0] ?? null;
}

function worldSlayerActors(preferred) {
    const map = new Map();
    if (preferred?.uuid) map.set(preferred.uuid, preferred);
    for (const actor of globalThis.game?.actors ?? []) {
        if (actorKind(actor) === 'slayer') {
            map.set(actor.uuid ?? actor.id, actor);
        }
    }
    return [...map.values()];
}

function safePaymentPreview(actor) {
    try {
        return bloodPactPayment(actor?.system?.props ?? {});
    } catch {
        return null;
    }
}

function groupedPresetOptions() {
    const groups = new Map();
    BLOOD_PACT_PRESET_WEAPONS.forEach((entry, index) => {
        const groupName = entry.group || 'Outras Armas';
        if (!groups.has(groupName)) groups.set(groupName, []);
        groups.get(groupName).push({ ...entry, index });
    });
    const parts = ['<option value="">Personalizada (preencher campos)</option>'];
    for (const [groupName, items] of groups.entries()) {
        const opts = items
            .map(
                (entry) =>
                    `<option value="${entry.index}">${escapeHtml(entry.weapon)} ${escapeHtml(entry.demon)}</option>`
            )
            .join('');
        parts.push(`<optgroup label="${escapeHtml(groupName)}">${opts}</optgroup>`);
    }
    return parts.join('');
}

export function ritualDialogHtml({ actors, selectedActor, payment }) {
    const actorOptions = actors
        .map((entry) => {
            const id = entry.uuid ?? entry.id;
            const selected = id === (selectedActor?.uuid ?? selectedActor?.id) ? ' selected' : '';
            return `<option value="${escapeHtml(id)}"${selected}>${escapeHtml(entry.name)}</option>`;
        })
        .join('');

    const preview = bloodPactRitualPreviewState({
        actorName: selectedActor?.name,
        weaponName: '',
        demonName: '',
        payment,
    });

    return `
        <div class="na-csb-automation na-dual-soul-panel na-blood-pact-panel na-blood-ritual-console">
            <header class="na-blood-ritual-header">
                <div class="na-blood-ritual-title-group">
                    <span class="na-dual-soul-kicker">Controle GM · Rito v3.0</span>
                    <h2>Pacto de Sangue</h2>
                </div>
                <p class="na-blood-ritual-subtitle">Rito único: reduz o PDV atual para <strong>10% (mínimo 1)</strong>, curável normalmente após a cena.</p>
            </header>

            <div class="na-blood-ritual-grid">
                <section class="na-blood-ritual-controls" aria-label="Configuração do Rito">
                    <div class="na-blood-ritual-fields">
                        <label class="na-blood-ritual-field">
                            <span>Portador (Caçador)</span>
                            <select name="actorId">${actorOptions}</select>
                        </label>

                        <label class="na-blood-ritual-field">
                            <span>Arma canônica v3.0</span>
                            <select name="presetIndex">${groupedPresetOptions()}</select>
                        </label>

                        <div class="na-blood-ritual-field-pair">
                            <label class="na-blood-ritual-field">
                                <span>Nome da arma</span>
                                <input type="text" name="weaponName" value="" placeholder="Ex.: Dragon Slayer" maxlength="90" />
                            </label>

                            <label class="na-blood-ritual-field">
                                <span>Demônio único</span>
                                <input type="text" name="demonName" value="" placeholder="Ex.: Vorgrim" maxlength="80" />
                            </label>
                        </div>

                        <label class="na-blood-ritual-check">
                            <input type="checkbox" name="broadcast" checked />
                            <span>Transmitir cinemática 16:9 para a mesa</span>
                        </label>
                    </div>
                </section>

                <aside class="na-blood-ritual-stage-card" aria-label="Cartão Vivo do Sacrifício">
                    <div class="na-blood-ritual-mini-stage">
                        <div class="na-blood-ritual-seal-ring" aria-hidden="true"><span></span></div>
                        <span class="na-blood-ritual-mini-kicker">Prévia ao vivo do selo</span>
                        <strong class="na-blood-ritual-mini-weapon" data-na-preview-weapon>${escapeHtml(preview.weaponName)}</strong>
                        <p class="na-blood-ritual-mini-demon">
                            <span>Demônio</span>
                            <strong data-na-preview-demon>${escapeHtml(preview.demonName)}</strong>
                        </p>
                    </div>

                    <div class="na-blood-ritual-vitals">
                        <div class="na-blood-ritual-vitals-head">
                            <span>Portador</span>
                            <strong data-na-preview-actor>${escapeHtml(preview.actorName)}</strong>
                        </div>

                        <div class="na-blood-ritual-meter" aria-hidden="true">
                            <div class="na-blood-ritual-meter-ghost"></div>
                            <div class="na-blood-ritual-meter-after" data-na-preview-bar style="width: ${preview.afterPct}%"></div>
                        </div>

                        <div class="na-blood-ritual-stats">
                            <div>
                                <span>PDV atual</span>
                                <strong data-na-preview-current>${escapeHtml(preview.current)}</strong>
                            </div>
                            <i aria-hidden="true">→</i>
                            <div>
                                <span>Após o rito</span>
                                <strong data-na-preview-remaining>${escapeHtml(preview.remaining)}</strong>
                            </div>
                            <div class="is-cost">
                                <span>Dano tomado</span>
                                <strong data-na-preview-cost>${escapeHtml(preview.cost)}</strong>
                            </div>
                        </div>

                        <p class="na-dual-soul-warning na-blood-ritual-warning" data-na-preview-warning${preview.hasValidPdv ? ' hidden' : ''}>
                            PDV atual não calculado nesta ficha. Abra a ficha antes de cobrar o sangue (a prévia visual continua disponível).
                        </p>
                    </div>
                </aside>
            </div>
        </div>
    `;
}

function readForm(button, dialog) {
    const root = button?.form ?? dialog?.element ?? null;
    const valueOf = (name) => root?.querySelector?.(`[name="${name}"]`)?.value ?? '';
    const checkedOf = (name) => Boolean(root?.querySelector?.(`[name="${name}"]`)?.checked ?? true);
    return {
        actorId: String(valueOf('actorId') ?? '').trim(),
        weaponName: String(valueOf('weaponName') ?? '').trim(),
        demonName: String(valueOf('demonName') ?? '').trim(),
        broadcast: checkedOf('broadcast'),
    };
}

/**
 * Ferramenta exclusiva do GM (Controle GM) para conduzir o rito único de
 * Sangue de Pacto para qualquer Caçador e qualquer uma das 20 Armas v3.0.
 */
export async function openBloodPactRitualTool(options = {}) {
    if (!globalThis.game?.user?.isGM) {
        const message = 'Somente o GM pode conduzir o rito do Pacto de Sangue.';
        ui.notifications?.warn?.(message);
        throw new Error(message);
    }

    const preferred = await resolveTargetSlayer(options);
    const actors = worldSlayerActors(preferred);
    if (actors.length === 0) {
        ui.notifications?.warn?.('Nenhum Caçador disponível para o Pacto de Sangue.');
        return null;
    }

    const selectedActor = preferred ?? actors[0];
    const initialPayment = safePaymentPreview(selectedActor);
    const initialPayments = new Map(
        actors.map((entry) => [entry.uuid ?? entry.id, safePaymentPreview(entry)])
    );

    const decision = await foundry.applications.api.DialogV2.wait({
        classes: ['na-dual-soul-dialog', 'na-blood-pact-dialog', 'na-blood-ritual-window'],
        position: { width: 740 },
        window: { title: 'Pacto de Sangue Rito v3.0' },
        content: ritualDialogHtml({ actors, selectedActor, payment: initialPayment }),
        modal: true,
        rejectClose: false,
        render: (_event, dialog) => {
            const root = dialog?.element;
            if (!root) return;
            const actorSelect = root.querySelector?.('[name="actorId"]');
            const presetSelect = root.querySelector?.('[name="presetIndex"]');
            const weaponInput = root.querySelector?.('[name="weaponName"]');
            const demonInput = root.querySelector?.('[name="demonName"]');

            const previewWeapon = root.querySelector?.('[data-na-preview-weapon]');
            const previewDemon = root.querySelector?.('[data-na-preview-demon]');
            const previewActor = root.querySelector?.('[data-na-preview-actor]');
            const previewCurrent = root.querySelector?.('[data-na-preview-current]');
            const previewRemaining = root.querySelector?.('[data-na-preview-remaining]');
            const previewCost = root.querySelector?.('[data-na-preview-cost]');
            const previewBar = root.querySelector?.('[data-na-preview-bar]');
            const previewWarning = root.querySelector?.('[data-na-preview-warning]');

            const syncPreview = () => {
                const chosenId = actorSelect?.value ?? '';
                const chosenActor =
                    actors.find((entry) => (entry.uuid ?? entry.id) === chosenId) ?? selectedActor;
                const state = bloodPactRitualPreviewState({
                    actorName: chosenActor?.name,
                    weaponName: weaponInput?.value ?? '',
                    demonName: demonInput?.value ?? '',
                    payment: safePaymentPreview(chosenActor),
                });
                if (previewWeapon) previewWeapon.textContent = state.weaponName;
                if (previewDemon) previewDemon.textContent = state.demonName;
                if (previewActor) previewActor.textContent = state.actorName;
                if (previewCurrent) previewCurrent.textContent = state.current;
                if (previewRemaining) previewRemaining.textContent = state.remaining;
                if (previewCost) previewCost.textContent = state.cost;
                if (previewBar) previewBar.style.width = `${state.afterPct}%`;
                if (previewWarning) previewWarning.hidden = state.hasValidPdv;
            };

            presetSelect?.addEventListener?.('change', () => {
                const idx = Number(presetSelect.value);
                const preset = Number.isInteger(idx) ? BLOOD_PACT_PRESET_WEAPONS[idx] : null;
                if (preset) {
                    if (weaponInput) weaponInput.value = preset.weapon;
                    if (demonInput) demonInput.value = preset.demon;
                }
                syncPreview();
            });
            actorSelect?.addEventListener?.('change', syncPreview);
            weaponInput?.addEventListener?.('input', syncPreview);
            demonInput?.addEventListener?.('input', syncPreview);
        },
        buttons: [
            {
                action: 'charge',
                label: 'Selar Pacto (10% PDV atual)',
                callback: (_event, button, dialog) => ({
                    mode: 'charge',
                    ...readForm(button, dialog),
                }),
            },
            {
                action: 'preview',
                label: 'Prévia visual (sem alterar PDV)',
                callback: (_event, button, dialog) => ({
                    mode: 'preview',
                    ...readForm(button, dialog),
                }),
            },
            {
                action: 'cancel',
                label: 'Cancelar',
                default: true,
                callback: () => null,
            },
        ],
    });

    if (!decision || (decision.mode !== 'charge' && decision.mode !== 'preview')) {
        return null;
    }

    if (!globalThis.game?.user?.isGM) {
        const message = 'Somente o GM pode concluir o rito do Pacto de Sangue.';
        ui.notifications?.warn?.(message);
        throw new Error(message);
    }

    const targetActor =
        actors.find((entry) => (entry.uuid ?? entry.id) === decision.actorId) ?? selectedActor;
    const targetInitialPayment = initialPayments.get(targetActor.uuid ?? targetActor.id) ?? null;
    const weaponName = decision.weaponName || 'Arma de Pacto';
    const demonName = decision.demonName || 'Demônio Selado';
    const broadcast = decision.broadcast !== false;

    if (decision.mode === 'preview') {
        const previewPayment = safePaymentPreview(targetActor) ?? {
            current: 100,
            remaining: 10,
            cost: 90,
        };
        const cinematic = playBloodPactCinematic(
            {
                actorName: targetActor.name,
                weaponName,
                demonName,
                pdvBefore: previewPayment.current,
                pdvAfter: previewPayment.remaining,
                cost: previewPayment.cost,
                preview: true,
            },
            { broadcast }
        );
        return { ok: true, mode: 'preview', actor: targetActor, cinematic };
    }

    let payment;
    try {
        payment = bloodPactPayment(targetActor.system?.props ?? {});
    } catch (error) {
        ui.notifications?.warn?.(error.message);
        return null;
    }

    if (
        targetInitialPayment &&
        (payment.current !== targetInitialPayment.current ||
            payment.damageBefore !== targetInitialPayment.damageBefore)
    ) {
        ui.notifications?.warn?.(
            'O PDV mudou durante a confirmação. Abra o rito novamente para conferir a oferta de sangue.'
        );
        return null;
    }

    await targetActor.update(
        {
            'system.props.pdv_slayer_dano_tomado': payment.damageAfter,
        },
        {
            naCsbAutomation: true,
            naSpecialWeapon: true,
            naLifeDeath: true,
            naBloodPact: true,
        }
    );

    const persistedDamage = Number(targetActor.system?.props?.pdv_slayer_dano_tomado);
    if (!Number.isFinite(persistedDamage) || persistedDamage !== payment.damageAfter) {
        throw new Error('O Sangue de Pacto não foi persistido em Dano Tomado.');
    }

    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: targetActor }),
        content: `
            <div class="na-csb-automation na-dual-soul-chat">
                <h2>Pacto de Sangue ${escapeHtml(weaponName)}</h2>
                <p><strong>${escapeHtml(targetActor.name)}</strong> selou o vínculo com <strong>${escapeHtml(demonName)}</strong>.</p>
                <p><strong>Sangue de Pacto (rito único):</strong> ${payment.current} → <strong>${payment.remaining} PDV</strong> (Dano Tomado +${payment.cost}; curável normalmente após a Cerimônia).</p>
            </div>
        `,
    });

    const cinematic = playBloodPactCinematic(
        {
            actorName: targetActor.name,
            weaponName,
            demonName,
            pdvBefore: payment.current,
            pdvAfter: payment.remaining,
            cost: payment.cost,
            preview: false,
        },
        { broadcast }
    );

    return { ok: true, mode: 'charge', actor: targetActor, payment, cinematic };
}
