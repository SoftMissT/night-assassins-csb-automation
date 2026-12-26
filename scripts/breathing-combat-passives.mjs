import { MODULE_ID } from './constants.mjs';
import { flameWeaponTier } from './flame-breathing-data.mjs';
import {
    FLAME_HEAT_FLAG,
    flameStatePatch,
    flameWeaponHeat,
    parseFlameBreathingState,
} from './flame-breathing-service.mjs';
import { mistStatePatch, parseMistBreathingState } from './mist-breathing-service.mjs';
import { breathingFamilies, buildPassiveSummary } from './passive-summary-service.mjs';
import {
    clearWindBreathingState,
    consolidateWindScars,
    vanillaScarCharismaBonus,
    windStatePatch,
    windStateWithManualScars,
} from './wind-breathing-service.mjs';

const locks = new Map();
let sequence = 0;
export const PASSIVE_DAMAGE_KEY = 'resp_passivas_dano_pendente';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizeFamilyKey(raw = '') {
    const cleaned = String(raw ?? '')
        .replace(/^resp_slayer_/i, '')
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/gu, '')
        .toLowerCase();
    return cleaned === 'selecionar' || cleaned === 'nenhuma' ? '' : cleaned;
}

export function detectActorBreathingFamilies(actor) {
    const props = actor?.system?.props ?? {};
    const families = new Set(breathingFamilies(actor?.items ?? []));
    for (const key of ['resp_slayer_display', 'resp_slayer_display_2']) {
        const fam = normalizeFamilyKey(props[key]);
        if (fam) families.add(fam);
    }
    return families;
}

export function passiveExecutionId(actor) {
    return `${actor.uuid ?? actor.id}:${Date.now()}:${++sequence}`;
}

export function breathingPassiveContext(actor, combat = globalThis.game?.combat) {
    const combatId = combat?.started === false ? '' : String(combat?.uuid ?? combat?.id ?? '');
    return {
        props: actor.system?.props ?? {},
        actorUuid: actor.uuid,
        combatId,
        round: combat?.round ?? 0,
        turn: combat?.turn ?? 0,
        actorTurnKey: `${combatId}:${combat?.round ?? 0}:${combat?.turn ?? 0}:${combat?.combatant?.id ?? ''}`,
    };
}

/**
 * Vanilla estrito: as passivas de combate homebrew (Véus da Raposa, Forja Viva,
 * Corrente do Vendaval e Partitura Musical) saíram na limpeza de 2026-12-24.
 * Só resta a limpeza de pendências legadas gravadas na ficha.
 */
export function pendingPassiveDamage(props = {}, executionId = '') {
    let entries;
    try {
        entries = JSON.parse(props[PASSIVE_DAMAGE_KEY] || '[]');
    } catch {
        entries = [];
    }
    return Array.isArray(entries)
        ? entries.filter(
              (entry) =>
                  entry &&
                  entry.executionId === executionId &&
                  !['Metal Branco', 'Partitura Musical', 'Requiem'].includes(entry.source)
          )
        : [];
}

export async function recordBreathingPassiveEvent(actor, event = {}) {
    if (!actor?.update) return {};
    const key = actor.uuid ?? actor;
    const previous = locks.get(key) ?? Promise.resolve();
    const task = previous
        .catch(() => {})
        .then(async () => {
            const context = { ...breathingPassiveContext(actor), props: actor.system?.props ?? {} };
            const patch = {};
            if (
                context.props[PASSIVE_DAMAGE_KEY] &&
                ['combatEnd', 'turnStart'].includes(event.type) &&
                (event.isActorTurn || event.type === 'combatEnd')
            )
                patch[`system.props.${PASSIVE_DAMAGE_KEY}`] = '';
            if (
                context.props.resp_passivas_defesa_forma &&
                ['combatEnd', 'turnStart'].includes(event.type) &&
                (event.isActorTurn || event.type === 'combatEnd')
            )
                patch['system.props.resp_passivas_defesa_forma'] = '';
            if (Object.keys(patch).length)
                await actor.update(patch, { naCsbAutomation: true, naCombatPassives: true });
            return { effects: [], bonusDamage: [], healing: 0 };
        });
    locks.set(key, task);
    let result;
    try {
        result = await task;
    } finally {
        if (locks.get(key) === task) locks.delete(key);
    }
    return result;
}

/** Vanilla estrito: não há passivas de combate homebrew para registrar. */
export function registerCombatPassiveEngine() {
    return;
}

function parseWaterState(raw) {
    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw;
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function enemyEmbersFromActor(actor) {
    const list = [];
    const combatants = [...(globalThis.game?.combat?.combatants ?? [])];
    const seen = new Set();
    for (const c of combatants) {
        const target = c.actor;
        if (!target || seen.has(target.id)) continue;
        seen.add(target.id);
        const map = target.getFlag?.(MODULE_ID, FLAME_HEAT_FLAG) ?? {};
        const entry = map?.[actor.id];
        if (entry?.heat > 0) {
            list.push({ name: target.name, heat: Number(entry.heat) || 0 });
        }
    }
    return list;
}

/**
 * Monta o conteúdo HTML e a lista de ações do Gerenciador de Passivas da Respiração (Vanilla).
 * @param {Actor} actor
 * @returns {{ html: string, families: Set<string>, summary: string, actions: Array<{action:string,label:string}> }}
 */
export function buildPassiveManagerView(actor) {
    const props = actor?.system?.props ?? {};
    const families = detectActorBreathingFamilies(actor);
    const heatMap = actor?.getFlag?.(MODULE_ID, FLAME_HEAT_FLAG) ?? {};
    const summary = buildPassiveSummary(props, heatMap, families);
    const sections = [];
    const actions = [];

    if (families.has('chamas')) {
        const flame = parseFlameBreathingState(props.resp_chamas_estado);
        const heat = flameWeaponHeat(flame);
        const tier = flameWeaponTier(heat, 'vanilla');
        const weaponName = flame.synchronizedWeapon?.name || 'Arma sincronizada';
        const embers = enemyEmbersFromActor(actor);
        const embersHtml = embers.length
            ? embers
                  .map(
                      (e) =>
                          `<li><strong>${escapeHtml(e.name)}</strong>: ${e.heat} Brasas Ardentes${e.heat >= 5 ? ' (Queimando)' : ''}</li>`
                  )
                  .join('')
            : '<li style="opacity:.7;">Nenhum inimigo com Brasas Ardentes no combate atual.</li>';
        sections.push(`
            <section style="background:#171411;border:1px solid #5d2929;border-left:4px solid #ff6b2b;border-radius:5px;padding:10px;display:grid;gap:6px;">
                <strong style="color:#ff8a3d;">🔥 Chamas · Esquentar (Fogo Fátuo &amp; Brasas Ardentes)</strong>
                <div>Fogo Fátuo (${escapeHtml(weaponName)}): <strong>${heat}/60</strong> · Acerto <strong>+${tier.hit}</strong> · Dano <strong>+${tier.weaponDamage ?? 0}</strong></div>
                <small style="color:#a99f93;">Patamares de Brasas nos inimigos: 5 (+1 Exaustão), 10 (+5 dano), 20 (+10 dano), 30 (+15 dano), 40 (+20 dano), 50 (Atordoamento 2t), 60 (Incineração).</small>
                <ul style="margin:2px 0 0 16px;padding:0;font-size:12px;">${embersHtml}</ul>
            </section>`);
        actions.push(
            { action: 'flame_plus1', label: '+1 Fogo Fátuo' },
            { action: 'flame_plus5', label: '+5 Fogo Fátuo' },
            { action: 'flame_reset', label: 'Zerar Fogo Fátuo' }
        );
    }

    if (families.has('vento')) {
        const wind = windStateWithManualScars(props);
        const carBonus = vanillaScarCharismaBonus(props);
        const vitBonus = Math.min(4, Math.max(0, Math.trunc(Number(wind.vitBonus) || 0)));
        const cutPierce = Math.max(0, Math.trunc(Number(wind.battleDamage?.cutPierce) || 0));
        const bleedInfection = Math.max(
            0,
            Math.trunc(Number(wind.battleDamage?.bleedInfection) || 0)
        );
        sections.push(`
            <section style="background:#171411;border:1px solid #2b4d2b;border-left:4px solid #6bd968;border-radius:5px;padding:10px;display:grid;gap:6px;">
                <strong style="color:#8fd14f;">🌪️ Vento · Sangue Especial (Cicatrizes &amp; Resistência Vital)</strong>
                <div>Cicatrizes permanentes: <strong>${wind.scars}</strong> (<strong>+${carBonus} CAR</strong>, máx. +4) · Resistência Vital: <strong>+${vitBonus} VIT</strong></div>
                <div>Acumulado nesta batalha: Corte/Perfuração <strong>${cutPierce}</strong> (a cada 30 = +1 Cicatriz) · Sangramento/Infecção <strong>${bleedInfection}</strong> (a cada 25 = +1 VIT)</div>
            </section>`);
        actions.push({ action: 'wind_edit_scars', label: 'Editar Cicatrizes' });
        if (cutPierce >= 30 || bleedInfection >= 25) {
            actions.push({ action: 'wind_consolidate', label: 'Consolidar Cicatrizes' });
        }
        if (cutPierce > 0 || bleedInfection > 0) {
            actions.push({ action: 'wind_clear_battle', label: 'Zerar Dano Batalha' });
        }
    }

    if (families.has('nevoa')) {
        const mist = parseMistBreathingState(props.resp_nevoa_estado);
        const p = mist.patterns ?? {};
        const fmt = (entry, label) => {
            if (!entry?.earned) return `<span style="opacity:.65;">${label}: não conquistado</span>`;
            return entry.benefitAvailable
                ? `<strong style="color:#7ce7ff;">${label}: conquistado (benefício pronto)</strong>`
                : `<span style="color:#a9d9e6;">${label}: conquistado (benefício usado)</span>`;
        };
        const extras = [];
        if (mist.collapse) extras.push('Colapso da Névoa ATIVO');
        if (mist.fog?.bonus) extras.push(`Neblina (+${mist.fog.bonus} dano/acerto)`);
        sections.push(`
            <section style="background:#171411;border:1px solid #254b68;border-left:4px solid #6ee7ff;border-radius:5px;padding:10px;display:grid;gap:6px;">
                <strong style="color:#7ce7ff;">🌫️ Névoa · Padrões da Névoa</strong>
                <div style="display:grid;gap:3px;font-size:12px;">
                    <div>• ${fmt(p.cyclone, 'Ciclone (1ª/2ª Forma custo 0)')}</div>
                    <div>• ${fmt(p.stigma, 'Estigma (atordoar 1t ao acertar)')}</div>
                    <div>• ${fmt(p.reflection, 'Reflexão (vantagem na Recuperação)')}</div>
                </div>
                ${extras.length ? `<div style="font-size:12px;color:#ffd27d;">${escapeHtml(extras.join(' · '))}</div>` : ''}
            </section>`);
        actions.push(
            { action: 'mist_toggle_cyclone', label: 'Ciclone' },
            { action: 'mist_toggle_stigma', label: 'Estigma' },
            { action: 'mist_toggle_reflection', label: 'Reflexão' },
            { action: 'mist_reset', label: 'Limpar Névoa' }
        );
    }

    if (families.has('agua')) {
        const water = parseWaterState(props.resp_agua_estado);
        const active = [];
        if (water.block?.bonus) active.push(`Gota de Chuva (+${water.block.bonus} Bloqueio)`);
        if (water.water9?.evasion)
            active.push(
                `Respingos (+${water.water9.evasion} Esquiva, ${water.water9.turns ?? 1}t)`
            );
        if (water.calm) active.push('11ª Calmaria PRONTA (anula próximo ataque)');
        if (water.pendingDamage?.formula)
            active.push(`Dano pendente: ${water.pendingDamage.formula}`);
        sections.push(`
            <section style="background:#171411;border:1px solid #1e4b6e;border-left:4px solid #2ea8ff;border-radius:5px;padding:10px;display:grid;gap:6px;">
                <strong style="color:#4db8ff;">💧 Água · Posturas &amp; Estados Ativos</strong>
                <div>${active.length ? escapeHtml(active.join(' · ')) : 'Nenhum estado temporário da Água ativo no momento.'}</div>
            </section>`);
        if (active.length) {
            actions.push({ action: 'water_clear', label: 'Limpar Água' });
        }
    }

    const rawBuffs = actor?.getFlag?.(MODULE_ID, 'buffs');
    const activeBuffs = Array.isArray(rawBuffs) ? rawBuffs.filter(Boolean) : [];
    if (families.has('som') || families.has('eclipse') || activeBuffs.length > 0) {
        const buffText = activeBuffs.length
            ? activeBuffs
                  .map((b) => {
                      const mods = Object.entries(b.mods ?? {})
                          .map(([k, v]) => `${k} ${v >= 0 ? '+' : ''}${v}`)
                          .join(', ');
                      return `${b.label || b.id}${mods ? ` (${mods})` : ''}`;
                  })
                  .join(' · ')
            : 'Nenhum buff temporário ativo no momento.';
        const title = [
            families.has('som') ? 'Som' : '',
            families.has('eclipse') ? 'Eclipse' : '',
        ]
            .filter(Boolean)
            .join(' / ');
        sections.push(`
            <section style="background:#171411;border:1px solid #493b31;border-left:4px solid #bb97f9;border-radius:5px;padding:10px;display:grid;gap:6px;">
                <strong style="color:#bb97f9;">✨ ${escapeHtml(title || 'Buffs')} · Efeitos Ativos</strong>
                <div>${escapeHtml(buffText)}</div>
            </section>`);
    }

    if (sections.length === 0) {
        sections.push(`
            <section style="background:#171411;border:1px solid #493b31;border-radius:5px;padding:10px;">
                Nenhuma Respiração com acúmulos configurada nesta ficha ainda. Selecione sua Respiração ou importe suas Formas.
            </section>`);
    }

    const html = `
        <div class="na-csb-automation" style="display:grid;gap:10px;padding:4px 0;">
            <div style="background:#100e0c;border:1px solid #493b31;border-radius:4px;padding:8px 10px;">
                <small style="color:#a99f93;display:block;">RESUMO ATUAL NA FICHA</small>
                <strong style="color:#ff8a3d;">${escapeHtml(summary)}</strong>
            </div>
            ${sections.join('')}
        </div>`;

    return { html, families, summary, actions };
}

/**
 * Abre o Gerenciador de Passivas da Respiração (Vanilla) para o Actor.
 * @param {{ actor?: Actor, actorUuid?: string }} [options]
 */
export async function openBreathingPassiveManager(options = {}) {
    let actor = options.actor ?? null;
    if (!actor && options.actorUuid && typeof globalThis.fromUuid === 'function') {
        const doc = await globalThis.fromUuid(options.actorUuid);
        actor = doc?.actor ?? doc ?? null;
    }
    if (!actor) {
        actor =
            globalThis.canvas?.tokens?.controlled?.[0]?.actor ??
            globalThis.game?.user?.character ??
            null;
    }
    if (!actor) {
        return ui.notifications?.warn?.('Selecione um personagem para abrir Passivas da Respiração.');
    }

    while (true) {
        const view = buildPassiveManagerView(actor);
        const choice = await foundry.applications.api.DialogV2.wait({
            window: { title: `Passivas da Respiração — ${actor.name}` },
            content: view.html,
            modal: false,
            rejectClose: false,
            buttons: [
                ...view.actions.map((entry) => ({
                    action: entry.action,
                    label: entry.label,
                    callback: () => entry.action,
                })),
                {
                    action: 'close',
                    label: 'Fechar',
                    default: true,
                    callback: () => 'close',
                },
            ],
        });

        if (!choice || choice === 'close') return { ok: true };

        const props = actor.system?.props ?? {};
        if (choice === 'flame_plus1' || choice === 'flame_plus5' || choice === 'flame_reset') {
            const state = parseFlameBreathingState(props.resp_chamas_estado);
            const nextHeat =
                choice === 'flame_reset'
                    ? 0
                    : Math.min(60, flameWeaponHeat(state) + (choice === 'flame_plus5' ? 5 : 1));
            const nextState = { ...state, weaponHeat: nextHeat };
            const weaponId = state.synchronizedWeapon?.id;
            if (weaponId) {
                nextState.weaponHeatById = { ...(state.weaponHeatById ?? {}), [weaponId]: nextHeat };
            }
            const tier = flameWeaponTier(nextHeat, 'vanilla');
            const label = state.synchronizedWeapon?.name
                ? ` · ${state.synchronizedWeapon.name}`
                : '';
            const resumo =
                nextHeat > 0
                    ? `Fogo Fátuo ${nextHeat}/60${label} · Acerto +${tier.hit} · Dano +${tier.weaponDamage ?? 0}`
                    : '';
            await actor.update(
                {
                    ...flameStatePatch(nextState),
                    'system.props.resp_chamas_resumo': resumo,
                },
                { naCsbAutomation: true, naBreathing: true }
            );
            continue;
        }
        if (choice === 'wind_edit_scars') {
            const { openWindScarsDialog } = await import('./slayer/wind-scars-dialog.mjs');
            await openWindScarsDialog({ actor });
            continue;
        }
        if (choice === 'wind_consolidate') {
            const state = windStateWithManualScars(props);
            const consolidated = consolidateWindScars(state);
            await actor.update(windStatePatch(consolidated), {
                naCsbAutomation: true,
                naBreathing: true,
            });
            continue;
        }
        if (choice === 'wind_clear_battle') {
            await actor.update(clearWindBreathingState(props.resp_vento_estado), {
                naCsbAutomation: true,
                naBreathing: true,
            });
            continue;
        }
        if (
            choice === 'mist_toggle_cyclone' ||
            choice === 'mist_toggle_stigma' ||
            choice === 'mist_toggle_reflection' ||
            choice === 'mist_reset'
        ) {
            const state = parseMistBreathingState(props.resp_nevoa_estado);
            if (choice === 'mist_reset') {
                state.patterns = {
                    cyclone: { earned: false, benefitAvailable: false, turnsRemaining: 0 },
                    stigma: { earned: false, benefitAvailable: false, turnsRemaining: 0 },
                    reflection: { earned: false, benefitAvailable: false, turnsRemaining: 0 },
                };
                state.collapse = false;
                state.fog = null;
            } else {
                const key = choice.replace('mist_toggle_', '');
                const cur = state.patterns?.[key]?.earned === true;
                state.patterns = {
                    ...(state.patterns ?? {}),
                    [key]: cur
                        ? { earned: false, benefitAvailable: false, turnsRemaining: 0 }
                        : { earned: true, benefitAvailable: true, turnsRemaining: 1 },
                };
            }
            await actor.update(mistStatePatch(state), {
                naCsbAutomation: true,
                naBreathing: true,
            });
            continue;
        }
        if (choice === 'water_clear') {
            await actor.update(
                { 'system.props.resp_agua_estado': JSON.stringify({ version: 1 }) },
                { naCsbAutomation: true, naBreathing: true }
            );
            continue;
        }
    }
}
