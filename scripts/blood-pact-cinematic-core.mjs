import { MODULE_ID } from './constants.mjs';

export const BLOOD_PACT_CINEMATIC_SOCKET_TYPE = 'bloodPactCinematic';
export const BLOOD_PACT_VIDEO_PATH = `modules/${MODULE_ID}/assets/media/pacto-de-sangue.mp4`;

export const BLOOD_PACT_TIMING = Object.freeze({
    dropImpactMs: 1000,
    drainStartMs: 1200,
    sealPeakMs: 4000,
    durationMs: 8200,
});

export const BLOOD_PACT_PRESET_WEAPONS = Object.freeze([
    Object.freeze({ group: 'Hwan Enko', weapon: 'Cérbero', demon: 'Kerzael' }),
    Object.freeze({ group: 'Hwan Enko', weapon: 'Rebellion', demon: 'Aatrox' }),
    Object.freeze({ group: 'Hwan Enko', weapon: 'Red Queen', demon: 'Velkaris' }),
    Object.freeze({ group: 'Hwan Enko', weapon: 'Yamato', demon: 'Kairen' }),
    Object.freeze({ group: 'Han Jong-Un', weapon: 'Êxtase', demon: 'Lysara' }),
    Object.freeze({ group: 'Han Jong-Un', weapon: "Imperator's Edge", demon: 'Sevrael' }),
    Object.freeze({ group: 'Han Jong-Un', weapon: 'Orochimaru Jakkojin', demon: 'Nahrez' }),
    Object.freeze({ group: 'Han Jong-Un', weapon: 'Weal and Woe', demon: 'Eidran' }),
    Object.freeze({ group: 'Son Min', weapon: 'Boosted Gear', demon: 'Rakhen' }),
    Object.freeze({ group: 'Son Min', weapon: 'Fusion Sword', demon: 'Virelith' }),
    Object.freeze({ group: 'Son Min', weapon: 'Impurity Arms', demon: 'Varghan' }),
    Object.freeze({ group: 'Son Min', weapon: 'Ultima Weapon (Keyblade)', demon: 'Moraelyn' }),
    Object.freeze({ group: 'Kim Min-jae', weapon: 'Correntes de Jade', demon: 'Shaoren' }),
    Object.freeze({ group: 'Kim Min-jae', weapon: 'Gilgamesh', demon: 'Solvaren' }),
    Object.freeze({ group: 'Kim Min-jae', weapon: 'Gumbai', demon: 'Xuanrei' }),
    Object.freeze({ group: 'Kim Min-jae', weapon: 'Playful Cloud', demon: 'Renzai' }),
    Object.freeze({ group: 'Seong-hwan Ryu', weapon: 'Demon-Slayer Sword', demon: 'Licita' }),
    Object.freeze({ group: 'Seong-hwan Ryu', weapon: 'Dragon Slayer', demon: 'Vorgrim' }),
    Object.freeze({ group: 'Seong-hwan Ryu', weapon: 'Machados de Olaf', demon: 'Eivor' }),
    Object.freeze({ group: 'Seong-hwan Ryu', weapon: 'Rhitta', demon: 'Vaelthrys' }),
]);

/**
 * Monta o estado sanitizado para o Cartão Vivo do Sacrifício no console do GM.
 */
export function bloodPactRitualPreviewState({
    actorName = '',
    weaponName = '',
    demonName = '',
    payment = null,
} = {}) {
    const safeActor = cleanText(actorName, 'Caçador', 80);
    const safeWeapon = cleanText(weaponName, 'Arma de Pacto', 90);
    const safeDemon = cleanText(demonName, 'Demônio Selado', 80);

    const current = payment ? nonNegativeInt(payment.current) : null;
    const remaining = payment ? nonNegativeInt(payment.remaining) : null;
    const cost = payment ? nonNegativeInt(payment.cost) : null;
    const hasValidPdv = current !== null && remaining !== null && cost !== null;

    const afterPct =
        hasValidPdv && current > 0
            ? Math.max(4, Math.min(100, Math.round((remaining / current) * 100)))
            : 0;

    return Object.freeze({
        actorName: safeActor,
        weaponName: safeWeapon,
        demonName: safeDemon,
        hasValidPdv,
        current: hasValidPdv ? String(current) : '—',
        remaining: hasValidPdv ? String(remaining) : '—',
        cost: hasValidPdv ? `+${cost}` : '—',
        afterPct,
    });
}

export function escapeHtml(value = '') {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function cleanText(value, fallback, maxLength) {
    const text = String(value ?? '')
        .replace(/\s+/gu, ' ')
        .trim();
    if (!text) return fallback;
    return text.slice(0, maxLength);
}

function nonNegativeInt(value) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    if (String(value).trim() === '') return null;
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) return null;
    return Math.trunc(number);
}

/**
 * Sanitiza e valida o payload cosmético da cinemática do Pacto de Sangue.
 * Retorna `null` se os campos numéricos obrigatórios estiverem ausentes ou inválidos.
 */
export function normalizeBloodPactCinematicPayload(input = {}) {
    if (!input || typeof input !== 'object') return null;
    const pdvBefore = nonNegativeInt(input.pdvBefore);
    const pdvAfter = nonNegativeInt(input.pdvAfter);
    if (pdvBefore === null || pdvAfter === null) return null;

    const explicitCost = nonNegativeInt(input.cost);
    const cost = explicitCost !== null ? explicitCost : Math.max(0, pdvBefore - pdvAfter);
    const preview = Boolean(input.preview);
    const barBeforePct = pdvBefore > 0 ? 100 : 0;
    const barAfterPct =
        pdvBefore > 0 ? Math.max(4, Math.min(100, Math.round((pdvAfter / pdvBefore) * 100))) : 0;

    return Object.freeze({
        actorName: cleanText(input.actorName, 'Caçador', 80),
        weaponName: cleanText(input.weaponName, 'Arma de Pacto', 90),
        demonName: cleanText(input.demonName, 'Demônio Selado', 80),
        stageLabel: cleanText(input.stageLabel, 'SELO ROMPIDO · ESTÁGIO I ATIVO', 90),
        footnote: cleanText(
            input.footnote,
            preview
                ? 'Prévia visual do rito nenhum PDV foi alterado na ficha.'
                : 'Rito único concluído o Sangue de Pacto não será cobrado novamente.',
            160
        ),
        pdvBefore,
        pdvAfter,
        cost,
        barBeforePct,
        barAfterPct,
        preview,
    });
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Calcula o estado interpolado da barra e contador de PDV em função do tempo do vídeo.
 */
export function computeDrainProgress(elapsedMs, payload) {
    const time = Math.max(0, Number(elapsedMs) || 0);
    const { drainStartMs, sealPeakMs } = BLOOD_PACT_TIMING;
    if (time <= drainStartMs) {
        return {
            ratio: 0,
            currentPdv: payload.pdvBefore,
            barPct: payload.barBeforePct,
            sealRevealed: false,
        };
    }
    if (time >= sealPeakMs) {
        return {
            ratio: 1,
            currentPdv: payload.pdvAfter,
            barPct: payload.barAfterPct,
            sealRevealed: true,
        };
    }
    const raw = (time - drainStartMs) / Math.max(1, sealPeakMs - drainStartMs);
    const ratio = easeInOutCubic(Math.min(1, Math.max(0, raw)));
    const currentPdv = Math.round(
        payload.pdvBefore + (payload.pdvAfter - payload.pdvBefore) * ratio
    );
    const barPct = Number(
        (payload.barBeforePct + (payload.barAfterPct - payload.barBeforePct) * ratio).toFixed(2)
    );
    return {
        ratio,
        currentPdv,
        barPct,
        sealRevealed: false,
    };
}

/**
 * Monta o HTML sanitizado do palco 16:9 híbrido (vídeo + HUD dinâmico).
 */
export function bloodPactCinematicMarkup(payload, { reducedMotion = false } = {}) {
    const safe = normalizeBloodPactCinematicPayload(payload);
    if (!safe) {
        throw new Error('Payload inválido para a cinemática do Pacto de Sangue.');
    }

    const initialPdv = reducedMotion ? safe.pdvAfter : safe.pdvBefore;
    const initialBar = reducedMotion ? safe.barAfterPct : safe.barBeforePct;
    const kicker = safe.preview
        ? 'PRÉVIA DO RITO · PACTO DE SANGUE'
        : 'PACTO DE SANGUE · RITO ÚNICO';
    const mediaBlock = reducedMotion
        ? '<div class="na-blood-cinematic-static-seal" aria-hidden="true"><span></span></div>'
        : `<video class="na-blood-cinematic-video" src="${BLOOD_PACT_VIDEO_PATH}" playsinline preload="auto"></video>`;

    return `
        <div
            class="na-csb-automation na-blood-cinematic${reducedMotion ? ' is-reduced-motion is-sealed' : ''}"
            role="dialog"
            aria-modal="true"
            aria-label="Pacto de Sangue ${escapeHtml(safe.weaponName)}"
        >
            <div class="na-blood-cinematic-frame">
                <div class="na-blood-cinematic-stage">
                    <div class="na-blood-cinematic-fallback" aria-hidden="true"></div>
                    ${mediaBlock}
                    <div class="na-blood-cinematic-vignette" aria-hidden="true"></div>

                    <header class="na-blood-cinematic-header">
                        <span class="na-blood-cinematic-kicker">${escapeHtml(kicker)}</span>
                        <h2>${escapeHtml(safe.weaponName)}</h2>
                        <p class="na-blood-cinematic-demon">
                            <span>Demônio</span>
                            <strong>${escapeHtml(safe.demonName)}</strong>
                        </p>
                    </header>

                    <div class="na-blood-cinematic-seal-banner${reducedMotion ? ' is-visible' : ''}" data-na-seal-reveal>
                        <strong>${escapeHtml(safe.stageLabel)}</strong>
                        <span>${escapeHtml(safe.footnote)}</span>
                    </div>

                    <footer class="na-blood-cinematic-hud">
                        <div class="na-blood-cinematic-actor-row">
                            <span class="na-blood-cinematic-actor">${escapeHtml(safe.actorName)}</span>
                            <span class="na-blood-cinematic-pdv-readout">
                                <span class="na-blood-cinematic-pdv-origin">${safe.pdvBefore}</span>
                                <i aria-hidden="true">→</i>
                                <strong data-na-pdv-count>${initialPdv}</strong>
                                <em>PDV</em>
                                <small class="na-blood-cinematic-cost">(-${safe.cost})</small>
                            </span>
                        </div>

                        <div class="na-blood-cinematic-bar-track" aria-hidden="true">
                            <div class="na-blood-cinematic-bar-fill" data-na-pdv-bar style="width: ${initialBar}%"></div>
                        </div>

                        <div class="na-blood-cinematic-controls">
                            <button type="button" class="na-blood-cinematic-btn is-muted-toggle" data-na-cinematic-audio hidden>
                                <i class="fa-solid fa-volume-xmark" aria-hidden="true"></i>
                                <span>Ativar som</span>
                            </button>
                            <button type="button" class="na-blood-cinematic-btn is-close" data-na-cinematic-close>
                                <span>Fechar</span>
                            </button>
                        </div>
                    </footer>
                </div>
            </div>
        </div>
    `;
}
