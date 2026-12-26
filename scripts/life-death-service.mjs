/**
 * @fileoverview Motor GM-authoritativo de Vida e Morte dos Slayers.
 */

import { ATTRIBUTES, MODULE_ID } from './constants.mjs';
import { changedProp, parseLevel, parseNumber, slayerMaxPdv } from './parsing.mjs';
import { consumeSlayerActions } from './action-service.mjs';
import { attemptLastChance, hasRecoveryBreathing } from './recovery-breathing-service.mjs';
import { formatStatusSummary, parseStatusState } from './status-service.mjs';
import { attemptDreamExchange } from './dream-passive-service.mjs';

const TURN_FLAG = 'lastLifeDeathTurn';
const SOCKET_TYPE = 'life-death-stabilize';
const resolving = new Set();
export const LIFE_DEATH_TRIGGER_PROPS = Object.freeze([
    'pdv_slayer_dano_tomado',
    'pdv_slayer_dano_ferida',
    'pdv_slayer_curado',
    'pdv_slayer_extra',
    'status_slayer_exaustao',
    'vida_morte_slayer_dados',
]);

export function defaultLifeDeathState() {
    return {
        version: 1,
        dying: false,
        stabilized: false,
        dead: false,
        deathMarks: 0,
        fallsThisCombat: 0,
        isoladoSurvivalUsed: false,
        finalDeterminationUsed: false,
        bondHelpUsed: false,
        combatId: '',
        lastTurnKey: '',
        lastPdv: null,
        lastDamage: 0,
        lastWound: 0,
    };
}

export function parseLifeDeathState(raw) {
    if (!raw) return defaultLifeDeathState();
    try {
        let value = raw;
        if (typeof value === 'string') {
            value = value
                .replace(/[<>]/g, '')
                .replaceAll('&quot;', '"')
                .replaceAll('&amp;', '&')
                .trim();
            const first = value.indexOf('{');
            const last = value.lastIndexOf('}');
            if (first >= 0 && last > first) value = value.slice(first, last + 1);
            value = JSON.parse(value);
        }
        const base = defaultLifeDeathState();
        return {
            ...base,
            ...value,
            dying: Boolean(value?.dying),
            stabilized: Boolean(value?.stabilized),
            dead: Boolean(value?.dead),
            deathMarks: Math.max(0, Math.min(3, Math.trunc(Number(value?.deathMarks) || 0))),
            fallsThisCombat: Math.max(
                0,
                Math.min(4, Math.trunc(Number(value?.fallsThisCombat) || 0))
            ),
            isoladoSurvivalUsed: Boolean(value?.isoladoSurvivalUsed),
            finalDeterminationUsed: Boolean(value?.finalDeterminationUsed),
            bondHelpUsed: Boolean(value?.bondHelpUsed),
            lastPdv: value?.lastPdv === null ? null : Math.max(0, Number(value?.lastPdv) || 0),
            lastDamage: Math.max(0, Number(value?.lastDamage) || 0),
            lastWound: Math.max(0, Number(value?.lastWound) || 0),
        };
    } catch {
        return defaultLifeDeathState();
    }
}

export { slayerMaxPdv };

export function slayerCurrentPdv(props = {}) {
    return Math.max(
        0,
        slayerMaxPdv(props) +
            parseNumber(props.pdv_slayer_curado) -
            parseNumber(props.pdv_slayer_dano_tomado)
    );
}

export function formatLifeDeathSummary(state) {
    if (state.dead) return 'Morto';
    if (state.dying && state.stabilized) return 'Desmaiado (aguardando cura)';
    if (state.dying) return 'Aguardando Teste de Morte (1d20 + VIT · CD 11)';
    return 'Estável';
}

function lifePatch(state) {
    return {
        'system.props.vida_morte_slayer_dados': JSON.stringify(state),
        'system.props.vida_morte_slayer_resumo': formatLifeDeathSummary(state),
        'system.props.vida_morte_slayer_marcas': state.deathMarks,
        'system.props.vida_morte_slayer_quedas': state.fallsThisCombat,
    };
}

function statusPatch(props, { add = [], remove = [], exhaustion = 0, blockReaction = false } = {}) {
    const status = parseStatusState(props.status_slayer_dados);
    const active = new Set(status.active);
    for (const key of remove) {
        active.delete(key);
        delete status.effects[key];
    }
    for (const key of add) active.add(key);
    if (blockReaction) active.add('sem_reacao');
    status.active = [...active];
    status.exhaustion = Math.min(
        8,
        Math.max(status.exhaustion, Number(props.status_slayer_exaustao) || 0) + exhaustion
    );
    for (const key of add) {
        if (key === 'desorientado') {
            status.effects[key] = {
                damageFormula: '',
                remainingTurns: 1,
                sourceName: 'Vida e Morte',
                saveAttr: '',
                saveDc: 0,
                stacks: 1,
                tick: 'end',
            };
        } else if (key === 'desequilibrado' || key === 'sem_reacao') {
            status.effects[key] = {
                damageFormula: '',
                remainingTurns: 1,
                sourceName: 'Vida e Morte',
                saveAttr: '',
                saveDc: 0,
                stacks: 1,
                tick: 'start',
            };
        }
    }
    if (blockReaction) {
        status.effects.sem_reacao = status.effects.sem_reacao ?? {
            damageFormula: '',
            remainingTurns: 1,
            sourceName: 'Vida e Morte',
            saveAttr: '',
            saveDc: 0,
            stacks: 1,
            tick: 'start',
        };
    }
    return {
        'system.props.status_slayer_dados': JSON.stringify(status),
        'system.props.status_slayer_resumo': formatStatusSummary(status.active, status.exhaustion),
        'system.props.status_slayer_exaustao': status.exhaustion,
    };
}

function damageForCurrent(props, desired) {
    const maximum = slayerMaxPdv(props);
    return Math.max(0, maximum + parseNumber(props.pdv_slayer_curado) - Math.max(0, desired));
}

function isSlayer(actor) {
    const props = actor?.system?.props ?? {};
    return props.nome_slayer !== undefined || props.pdv_slayer_total_conta !== undefined;
}

function primaryActiveGm() {
    return (
        game.users
            ?.filter((user) => user.active && user.isGM)
            .sort((a, b) => String(a.id).localeCompare(String(b.id)))[0] ?? null
    );
}

function isPrimaryGm() {
    return game.user?.isGM && primaryActiveGm()?.id === game.user.id;
}

export function hasLifeDeathTrigger(changes = {}) {
    return LIFE_DEATH_TRIGGER_PROPS.some((key) => changedProp(changes, key) !== undefined);
}

export function isBadCsbNumber(raw) {
    if (raw === undefined || raw === null || raw === '') return true;
    if (typeof raw === 'object') return true;

    const text = String(raw)
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;|&#160;/gi, ' ')
        .trim();

    if (!text) return true;
    if (/\bERROR\b|\[object Object\]/i.test(text)) return true;

    return !/-?\d+(?:[,.]\d+)?/.test(text);
}

export function hasStableSlayerLifeInputs(actor) {
    const props = actor?.system?.props ?? {};

    if (!isSlayer(actor)) return false;
    if (isBadCsbNumber(props.pdv_slayer_total_conta)) return false;
    if (parseNumber(props.pdv_slayer_total_conta) <= 0) return false;
    if (parseNumber(props.nvl_pj) < 1) return false;
    if (ATTRIBUTES.some(({ key }) => parseNumber(props[`${key}_nvl1`]) <= 0)) return false;
    if (
        props.pdv_slayer_dano_tomado !== undefined &&
        typeof props.pdv_slayer_dano_tomado === 'object'
    )
        return false;
    if (
        props.pdv_slayer_dano_ferida !== undefined &&
        typeof props.pdv_slayer_dano_ferida === 'object'
    )
        return false;
    if (props.pdv_slayer_curado !== undefined && typeof props.pdv_slayer_curado === 'object')
        return false;

    return true;
}

export function shouldRunLifeDeath(actor, changes, options) {
    if (options?.naLifeDeath) return false;
    if (!isPrimaryGm()) return false;
    if (!actor?.update) return false;
    if (resolving.has(actor.id)) return false;
    if (!hasLifeDeathTrigger(changes)) return false;
    if (!hasStableSlayerLifeInputs(actor)) return false;
    return true;
}

function escapeHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

// Motivos podem trazer <br> como quebra de linha (ex.: "...<br>A morte foi aceita.").
// Escapa cada trecho separado e recoloca só as quebras reais.
export function escapeReason(reason) {
    return String(reason ?? '')
        .split('<br>')
        .map((part) => escapeHtml(part))
        .join('<br>');
}

async function markDead(actor, state, reason) {
    state.dead = true;
    state.dying = false;
    state.stabilized = false;
    await actor.update(
        { ...lifePatch(state), ...statusPatch(actor.system.props, { remove: ['derrubado'] }) },
        { naCsbAutomation: true, naLifeDeath: true }
    );
    for (const combat of game.combats ?? []) {
        const updates = [...combat.combatants]
            .filter((entry) => entry.actorId === actor.id && !entry.defeated)
            .map((entry) => ({ _id: entry.id, defeated: true }));
        if (updates.length) await combat.updateEmbeddedDocuments('Combatant', updates);
    }
    const name = escapeHtml(actor.name);
    const safeReason = escapeReason(reason);
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<strong>${name} morreu.</strong><br>${safeReason}`,
    });
}

async function revive(
    actor,
    state,
    pdv,
    { exhaustion = 1, status = null, blockReaction = false, reason = '' } = {}
) {
    const props = actor.system.props;
    state.dying = false;
    state.stabilized = false;
    state.dead = false;
    state.deathMarks = 0;
    state.lastPdv = pdv;
    const remove = ['derrubado', ...(blockReaction ? [] : ['sem_reacao'])];
    await actor.update(
        {
            ...lifePatch(state),
            ...statusPatch(props, {
                add: status ? [status] : [],
                remove,
                exhaustion,
                blockReaction,
            }),
            'system.props.pdv_slayer_dano_tomado': damageForCurrent(props, pdv),
        },
        { naCsbAutomation: true, naLifeDeath: true }
    );
    const name = escapeHtml(actor.name);
    const safeReason = reason ? escapeReason(reason) : '';
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<strong>${name} voltou com ${pdv} PDV.</strong>${safeReason ? `<br>${safeReason}` : ''}`,
    });
}

async function finalDetermination(actor, state, reason) {
    if (state.finalDeterminationUsed)
        return markDead(
            actor,
            state,
            `${reason}<br>Determinação Final já utilizada neste combate.`
        );
    const bondDisabled = state.bondHelpUsed ? ' disabled' : '';
    const decision = await foundry.applications.api.DialogV2.wait({
        window: { title: `Determinação Final ${actor.name}` },
        modal: true,
        rejectClose: false,
        content: `<div class="na-csb-automation" style="display:grid;gap:9px"><p><strong>${reason}</strong></p><label>Motivo Forte<textarea name="motive" rows="3"></textarea></label><label>CD<select name="dc"><option value="15">15 perigo comum</option><option value="18" selected>18 Oni importante/crítico</option><option value="20">20 chefe/morte dramática</option><option value="custom">Customizada pelo Mestre</option></select></label><label>CD personalizada<input type="number" name="customDc" min="1" max="99" placeholder="CD do Mestre"></label><label><input type="checkbox" name="bond"${bondDisabled}> Ajuda de Vínculo (+2)${state.bondHelpUsed ? ' · já utilizada neste combate' : ''}</label></div>`,
        buttons: [
            {
                action: 'roll',
                label: 'Tentar Determinação',
                callback: (_event, _button, dialog) => {
                    const dcSelect = String(
                        dialog.element.querySelector('[name="dc"]')?.value ?? '18'
                    );
                    const customDc = Number(
                        dialog.element.querySelector('[name="customDc"]')?.value || 0
                    );
                    const dc =
                        dcSelect === 'custom' ? (customDc >= 1 ? customDc : 18) : Number(dcSelect);
                    return {
                        motive: String(
                            dialog.element.querySelector('[name="motive"]')?.value ?? ''
                        ).trim(),
                        dc,
                        bond: Boolean(dialog.element.querySelector('[name="bond"]')?.checked),
                    };
                },
            },
            { action: 'die', label: 'Aceitar a morte', callback: () => null },
        ],
    });
    if (decision === null || decision === undefined)
        return markDead(actor, state, `${reason}<br>A morte foi aceita.`);
    if (!decision.motive)
        return markDead(actor, state, `${reason}<br>Nenhum Motivo Forte foi declarado.`);
    state.finalDeterminationUsed = true;
    const fdv = parseNumber(actor.system.props.fdv_display);
    const bonus = decision.bond && !state.bondHelpUsed ? 2 : 0;
    if (bonus) state.bondHelpUsed = true;
    const roll = await Roll.create(`1d20 + ${fdv} + ${bonus}`).evaluate();
    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({ actor }),
        flavor: `<strong>Determinação Final</strong> FDV contra CD ${decision.dc}<br>${decision.motive}`,
    });
    const natural = roll.dice?.[0]?.results?.[0]?.result;
    if (natural === 1) return markDead(actor, state, '1 natural: o corpo não responde.');
    if (natural === 20) {
        const recovery = await Roll.create('1d4').evaluate();
        return revive(
            actor,
            state,
            Math.max(1, recovery.total + parseNumber(actor.system.props.vit_display)),
            { exhaustion: 1, status: null, reason: '20 natural na Determinação Final.' }
        );
    }
    if (roll.total >= decision.dc)
        return revive(actor, state, 1, {
            exhaustion: 2,
            status: 'desorientado',
            reason: 'Determinação Final bem-sucedida.',
        });
    return markDead(actor, state, 'Determinação Final falhou.');
}

function slayerVanillaOrigin(props = {}) {
    return String(props.na_vanilla_origin ?? props.origem_dropdown ?? '').trim();
}

/**
 * Tsuguko N6 (Imortal): ao cair a 0 PDV, soma +1 no teste de VIT para cada aliado do grupo.
 */
export function tsugukoAllyBonus(actorOrProps, explicitAllies = null) {
    const props = actorOrProps?.system?.props ?? actorOrProps ?? {};
    if (slayerVanillaOrigin(props) !== 'origem_tsuguko') return 0;
    const level = parseLevel(props.nvl_num ?? props.nvl_pj);
    if (level < 6) return 0;
    if (explicitAllies !== null && explicitAllies !== undefined) {
        return Math.max(0, Math.trunc(Number(explicitAllies) || 0));
    }
    const actorId = actorOrProps?.id;
    const combat = globalThis.game?.combat;
    if (!combat?.combatants) return 0;
    let allies = 0;
    for (const c of combat.combatants) {
        if (!c?.actor || c.actorId === actorId || c.defeated) continue;
        const disp = c.token?.disposition ?? c.actor?.prototypeToken?.disposition ?? 0;
        if (disp >= 1) allies += 1;
    }
    return allies;
}

/**
 * Isolado N1 (Sobrevivência): ao chegar a 0 PDV, 1x por combate como Reação,
 * rola 1d20 + VIT; 10+ fica com 1 PDV em vez de morrer.
 */
export async function processIsoladoSurvival(actor, { force = false } = {}) {
    if (!actor?.update || (!force && !isPrimaryGm())) return { processed: false };
    const props = actor.system.props ?? {};
    if (slayerVanillaOrigin(props) !== 'origem_isolado') return { processed: false };
    const state = parseLifeDeathState(props.vida_morte_slayer_dados);
    if (!state.dying || state.dead || state.isoladoSurvivalUsed) return { processed: false };
    const vit = parseNumber(props.vit_display);
    const roll = await Roll.create(`1d20 + ${vit}`).evaluate();
    const passed = Number(roll.total) >= 10;
    state.isoladoSurvivalUsed = true;
    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({ actor }),
        flavor: `<strong>Sobrevivência (Isolado) — ${escapeHtml(actor.name)}</strong> · Reação VIT (${vit >= 0 ? `+${vit}` : vit}) · CD 10 · ${passed ? 'Sucesso (1 PDV)' : 'Falha'}`,
    });
    if (passed) {
        await revive(actor, state, 1, {
            exhaustion: 0,
            status: null,
            blockReaction: true,
            reason: `Sobrevivência (Isolado): ${roll.total} ≥ 10 — permanece com 1 PDV.`,
        });
    } else {
        await actor.update(lifePatch(state), { naCsbAutomation: true, naLifeDeath: true });
    }
    return { processed: true, total: roll.total, passed };
}

export async function processDeathTest(actor, { force = false, allyCount = null } = {}) {
    if (!actor?.update || (!force && !isPrimaryGm())) return { processed: false };
    const state = parseLifeDeathState(actor.system.props.vida_morte_slayer_dados);
    if (!state.dying || state.stabilized || state.dead) return { processed: false };
    const vit = parseNumber(actor.system.props.vit_display);
    const imortalBonus = tsugukoAllyBonus(actor, allyCount);
    const formula = imortalBonus > 0 ? `1d20 + ${vit} + ${imortalBonus}` : `1d20 + ${vit}`;
    const roll = await Roll.create(formula).evaluate();
    const passed = Number(roll.total) >= 11;
    const imortalText = imortalBonus > 0 ? ` · Imortal (Tsuguko +${imortalBonus})` : '';
    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({ actor }),
        flavor: `<strong>Teste de Morte ${escapeHtml(actor.name)}</strong> · VIT (${vit >= 0 ? `+${vit}` : vit})${imortalText} · CD 11 · ${passed ? 'Sucesso (Desmaiado)' : 'Falha (Morto)'}`,
    });
    const natural = roll.dice?.[0]?.results?.[0]?.result ?? roll.total;
    if (passed) {
        state.stabilized = true;
        await actor.update(lifePatch(state), { naCsbAutomation: true, naLifeDeath: true });
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            content: `<div class="na-csb-automation"><p><strong>${escapeHtml(actor.name)}</strong> passou no Teste de Morte (${roll.total} ≥ 11) e permanece vivo, porém desmaiado e sem ações até receber cura.</p></div>`,
        });
    } else {
        await markDead(actor, state, `Falha no Teste de Morte (${roll.total} < 11).`);
    }
    return { processed: true, natural, total: roll.total, passed, imortalBonus };
}

export async function reconcileActor(actor) {
    if (!isPrimaryGm() || !isSlayer(actor) || resolving.has(actor.id)) return;
    const props = actor.system.props;
    const state = parseLifeDeathState(props.vida_morte_slayer_dados);
    const maximum = slayerMaxPdv(props);
    const pdv = slayerCurrentPdv(props);
    const damage = parseNumber(props.pdv_slayer_dano_tomado);
    const wound = parseNumber(props.pdv_slayer_dano_ferida);
    resolving.add(actor.id);
    try {
        if (pdv <= 0 && !state.dying && !state.dead) {
            if (maximum > 0 && (await attemptDreamExchange(actor))) return;
            if (maximum > 0 && hasRecoveryBreathing(actor)) {
                const recovery = await attemptLastChance(actor, { combatId: game.combat?.id });
                if (recovery?.success && slayerCurrentPdv(actor.system.props) > 0) return;
            }
            if (maximum <= 0) {
                await markDead(actor, state, 'PDV máximo reduzido a 0.');
                return;
            }
            state.fallsThisCombat = Math.min(4, state.fallsThisCombat + 1);
            state.dying = true;
            state.stabilized = false;
            if (state.fallsThisCombat >= 2) {
                await markDead(
                    actor,
                    state,
                    'Segunda queda a 0 PDV no mesmo combate (Teste de Morte é 1 vez por combate).'
                );
            } else {
                await actor.update(
                    {
                        ...lifePatch(state),
                        ...statusPatch(actor.system.props, { add: ['derrubado'] }),
                    },
                    { naCsbAutomation: true, naLifeDeath: true }
                );
            }
        } else if (pdv > 0 && state.dying) {
            await revive(actor, state, pdv, {
                exhaustion: 0,
                status: null,
                blockReaction: false,
                reason: 'Cura recebida enquanto estava desmaiado.',
            });
        }
        const previousLastPdv = state.lastPdv;
        const previousLastDamage = state.lastDamage;
        const previousLastWound = state.lastWound;

        state.lastPdv = pdv;
        state.lastDamage = damage;
        state.lastWound = wound;

        const changedSnapshot =
            previousLastPdv !== state.lastPdv ||
            previousLastDamage !== state.lastDamage ||
            previousLastWound !== state.lastWound;

        const hasCombatState =
            state.dying ||
            state.dead ||
            state.stabilized ||
            state.fallsThisCombat > 0 ||
            damage > 0 ||
            wound > 0;

        if (!state.dead && changedSnapshot && hasCombatState) {
            await actor.update(lifePatch(state), {
                naCsbAutomation: true,
                naLifeDeath: true,
                render: false,
            });
        }
    } finally {
        resolving.delete(actor.id);
    }
}

async function resolveActor(actorUuid) {
    if (actorUuid) {
        const document = await fromUuid(actorUuid);
        const actor = document?.actor ?? document;
        if (actor?.system?.props) return actor;
    }
    return canvas.tokens.controlled[0]?.actor ?? game.user?.character ?? null;
}

async function resolveActorUuid(actorUuid) {
    if (!actorUuid) return null;
    const document = await fromUuid(actorUuid);
    const actor = document?.actor ?? document;
    return actor?.system?.props ? actor : null;
}

export async function openLifeDeathManager({ actorUuid } = {}) {
    const actor = await resolveActor(actorUuid);
    if (!actor) return ui.notifications.warn('Não há personagem ativo.');
    const state = parseLifeDeathState(actor.system.props.vida_morte_slayer_dados);
    const vit = parseNumber(actor.system.props.vit_display);
    const origin = slayerVanillaOrigin(actor.system.props);
    const imortalBonus = tsugukoAllyBonus(actor);
    const canIsoladoSurvival =
        (game.user.isGM || actor.isOwner) &&
        origin === 'origem_isolado' &&
        state.dying &&
        !state.dead &&
        !state.isoladoSurvivalUsed;
    const canRoll =
        (game.user.isGM || actor.isOwner) && state.dying && !state.stabilized && !state.dead;
    const canReset = game.user.isGM && (state.dead || state.dying || state.fallsThisCombat > 0);
    const result = await foundry.applications.api.DialogV2.wait({
        window: { title: `Vida e Morte — ${actor.name}` },
        modal: true,
        rejectClose: false,
        content: `<div class="na-csb-automation" style="display:grid;gap:8px"><h3>${escapeHtml(formatLifeDeathSummary(state))}</h3><div>PDV atual: <strong>${slayerCurrentPdv(actor.system.props)}</strong> · VIT: <strong>${vit}</strong>${imortalBonus > 0 ? ` · Imortal (Tsuguko): <strong>+${imortalBonus}</strong>` : ''}</div><div>Quedas no combate: <strong>${state.fallsThisCombat}</strong> (1 Teste de Morte por combate)</div><p style="margin:0;opacity:.85;">Regra oficial: ao chegar a 0 PDV, role <strong>1d20 + VIT${imortalBonus > 0 ? ` + ${imortalBonus}` : ''}</strong> contra <strong>CD 11</strong>. Sucesso: permanece vivo, porém desmaiado e sem ações até receber qualquer cura. Falha: morte.</p></div>`,
        buttons: [
            ...(canIsoladoSurvival
                ? [
                      {
                          action: 'isolado',
                          label: 'Sobrevivência (Isolado · CD 10)',
                          callback: () => 'isolado',
                      },
                  ]
                : []),
            ...(canRoll
                ? [
                      {
                          action: 'roll',
                          label: `Rolar Teste de Morte (1d20 + VIT${imortalBonus > 0 ? ` + ${imortalBonus}` : ''})`,
                          callback: () => 'roll',
                      },
                  ]
                : []),
            ...(canReset
                ? [{ action: 'reset', label: 'Reviver / Resetar estado', callback: () => 'reset' }]
                : []),
            ...(game.user.isGM
                ? [{ action: 'kill', label: 'Declarar morte', callback: () => 'kill' }]
                : []),
            { action: 'close', label: 'Fechar', default: true, callback: () => null },
        ],
    });
    if (result === 'isolado') await processIsoladoSurvival(actor, { force: true });
    if (result === 'roll') await processDeathTest(actor, { force: true });
    if (result === 'reset') {
        const fresh = defaultLifeDeathState();
        await actor.update(lifePatch(fresh), { naCsbAutomation: true, naLifeDeath: true });
        ui.notifications?.info?.(`Estado de Vida e Morte resetado para ${actor.name}.`);
    }
    if (result === 'kill') await openDirectDeath(actor, state);
}

async function openDirectDeath(actor, state) {
    if (!game.user.isGM) return;
    const result = await foundry.applications.api.DialogV2.wait({
        window: { title: `Declarar morte — ${actor.name}` },
        modal: true,
        rejectClose: false,
        content: `<div class="na-csb-automation" style="display:grid;gap:9px"><label>Causa / cena<textarea name="reason" rows="3" placeholder="Causa da morte..."></textarea></label></div>`,
        buttons: [
            {
                action: 'die',
                label: 'Declarar morte',
                default: true,
                callback: (_event, _button, dialog) => ({
                    reason: String(
                        dialog.element.querySelector('[name="reason"]')?.value ?? ''
                    ).trim(),
                }),
            },
            { action: 'cancel', label: 'Cancelar', callback: () => null },
        ],
    });
    if (!result) return;
    await markDead(actor, state, result.reason || 'Morte declarada pelo Mestre.');
}

export async function stabilizeSlayer(helper, target, attr = 'INT', { force = false } = {}) {
    if ((!force && !isPrimaryGm()) || !helper?.update || !target?.update)
        return { ok: false, reason: 'invalid-context' };
    const targetState = parseLifeDeathState(target.system.props.vida_morte_slayer_dados);
    if (!targetState.dying || targetState.dead) return { ok: false, reason: 'target-not-dying' };
    const action = await consumeSlayerActions(helper, 'unica', { update: false });
    if (!action.ok) {
        ui.notifications.warn(action.reason);
        return action;
    }
    const attribute = String(attr).toUpperCase() === 'SAB' ? 'SAB' : 'INT';
    const bonus = parseNumber(helper.system.props[`${attribute.toLowerCase()}_display`]);
    const roll = await Roll.create(`1d20 + ${bonus}`).evaluate();
    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({ actor: helper }),
        flavor: `<strong>Estabilizar ${target.name}</strong> ${attribute} CD 12`,
    });
    const natural = roll.dice?.[0]?.results?.[0]?.result;
    if (natural === 1) targetState.deathMarks = Math.min(3, targetState.deathMarks + 1);
    const success = natural === 20 || roll.total >= 12;
    if (success) targetState.stabilized = true;
    if (natural === 20) targetState.deathMarks = Math.max(0, targetState.deathMarks - 1);
    await Promise.all([
        helper.update(action.patch ?? {}, { naCsbAutomation: true, naLifeDeath: true }),
        target.update(lifePatch(targetState), { naCsbAutomation: true, naLifeDeath: true }),
    ]);
    if (targetState.deathMarks >= 3)
        await finalDetermination(target, targetState, 'Falha crítica ao tentar estabilizar.');
    return { ok: true, success, natural, total: roll.total, state: targetState };
}

async function processCurrentTurn(combat) {
    if (!isPrimaryGm() || !combat?.started) return;
    const actor = combat.combatant?.actor;
    if (!isSlayer(actor)) return;
    const key = `${combat.id}:${combat.round}:${combat.turn}:${combat.combatant.id}`;
    if (combat.getFlag(MODULE_ID, TURN_FLAG) === key) return;
    await combat.setFlag(MODULE_ID, TURN_FLAG, key);
    await processDeathTest(actor);
}

export function registerLifeDeathEngine() {
    game.socket.on(`module.${MODULE_ID}`, async (message) => {
        if (!isPrimaryGm() || message?.type !== SOCKET_TYPE) return;
        const requester = game.users.get(message.requesterId);
        const helper = await resolveActorUuid(message.helperUuid);
        const target = await resolveActorUuid(message.targetUuid);
        if (
            !requester ||
            !helper?.testUserPermission?.(requester, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER)
        )
            return;
        await stabilizeSlayer(helper, target, message.attr, { force: true });
    });
    Hooks.on('updateActor', (actor, changes, options) => {
        if (!shouldRunLifeDeath(actor, changes, options)) return;
        void reconcileActor(actor, options);
    });
    Hooks.on('combatStart', (combat) => void processCurrentTurn(combat));
    Hooks.on('updateCombat', (combat, changes) => {
        if (Object.hasOwn(changes, 'turn') || Object.hasOwn(changes, 'round'))
            void processCurrentTurn(combat);
    });
    Hooks.on('combatEnd', (combat) => {
        if (!isPrimaryGm()) return;
        for (const combatant of combat.combatants ?? []) {
            const actor = combatant.actor;
            if (!isSlayer(actor)) continue;
            const state = parseLifeDeathState(actor.system.props.vida_morte_slayer_dados);
            state.fallsThisCombat = 0;
            state.isoladoSurvivalUsed = false;
            state.finalDeterminationUsed = false;
            state.bondHelpUsed = false;
            state.combatId = '';
            void actor.update(lifePatch(state), { naCsbAutomation: true, naLifeDeath: true });
        }
    });
}
