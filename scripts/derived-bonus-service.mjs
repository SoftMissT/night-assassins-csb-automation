/**
 * @fileoverview Agregador canônico e auditável de bônus derivados do Slayer.
 */

import { normalizeAbilityKey, parseLevel, parseNumber } from './parsing.mjs';
import { hasBreathingPassive } from './breathing-passive-rules.mjs';
import { foxPassiveBonuses } from './fox-passive-service.mjs';
import { metalForgeBonuses } from './metal-forge-passive.mjs';
import { soundPassiveBonuses } from './sound-passive-service.mjs';
import { windCurrentBonuses } from './wind-current-passive.mjs';
import { effectiveRulesAbility, isHomebrewExtra, ruleVariant, vanillaDerivedBonuses } from './rules-profile.mjs';
import { bladeSoulDerivedBonuses } from './blade-soul-core.mjs';

export const DERIVED_BONUS_CHANNELS = Object.freeze([
    'acerto',
    'bloqueio',
    'esquiva',
    'percepcaoVisual',
    'percepcaoAuditiva',
    'socialVoz',
    'danoFixo',
    'iniciativa',
    'pdrMaximo',
    'teste',
]);

/**
 * Bônus fixos que o jogador digita na ficha ("Bônus Fixos"). Cada template usa
 * o próprio prefixo de key; a primeira key presente na ficha vale. Ficha sem a
 * key (template antigo, sem reimportar) soma 0.
 */
export const SHEET_BONUS_KEYS = Object.freeze({
    acerto: [
        'bonus_acerto_slayer',
        'bonus_acerto_oni',
        'oni_minion_bonus_acerto',
        'npc_bonus_acerto',
    ],
    dano: ['bonus_dano_slayer', 'bonus_dano_oni', 'oni_minion_bonus_dano', 'npc_bonus_dano'],
    bloqueio: [
        'bonus_bloqueio_slayer',
        'bonus_bloqueio_oni',
        'oni_minion_bonus_bloqueio',
        'npc_bonus_bloqueio',
    ],
    esquiva: [
        'bonus_esquiva_slayer',
        'bonus_esquiva_oni',
        'oni_minion_bonus_esquiva',
        'npc_bonus_esquiva',
    ],
    percepcaoVisual: [
        'bonus_percepcao_visual_slayer',
        'bonus_percepcao_visual_oni',
        'oni_minion_bonus_percepcao_visual',
        'npc_bonus_percepcao_visual',
    ],
    percepcaoAuditiva: [
        'bonus_percepcao_auditiva_slayer',
        'bonus_percepcao_auditiva_oni',
        'oni_minion_bonus_percepcao_auditiva',
        'npc_bonus_percepcao_auditiva',
    ],
    socialVoz: [
        'bonus_social_voz_slayer',
        'bonus_social_voz_oni',
        'oni_minion_bonus_social_voz',
        'npc_bonus_social_voz',
    ],
    iniciativa: [
        'bonus_iniciativa_slayer',
        'bonus_iniciativa_oni',
        'oni_minion_bonus_iniciativa',
        'npc_bonus_iniciativa',
    ],
    pdrMaximo: [
        'bonus_pdr_maximo_slayer',
        'bonus_pdr_maximo_oni',
        'oni_minion_bonus_pdr_maximo',
        'npc_bonus_pdr_maximo',
    ],
    teste: ['bonus_teste_slayer', 'bonus_teste_oni', 'oni_minion_bonus_teste', 'npc_bonus_teste'],
});

/**
 * Bônus temporários que o jogador digita na ficha ("Bônus Temporários": buff de aliado,
 * efeito de cena, item de uma luta). Mesmo canal dos Bônus Fixos, mas separados na
 * ficha e na auditoria para dar para zerar no fim da cena sem mexer no que é permanente.
 * Só Slayer e NPC; a ficha de Oni não tem o painel.
 */
export const TEMP_BONUS_KEYS = Object.freeze({
    acerto: ['bonus_temp_acerto_slayer', 'npc_bonus_temp_acerto'],
    dano: ['bonus_temp_dano_slayer', 'npc_bonus_temp_dano'],
    bloqueio: ['bonus_temp_bloqueio_slayer', 'npc_bonus_temp_bloqueio'],
    esquiva: ['bonus_temp_esquiva_slayer', 'npc_bonus_temp_esquiva'],
    teste: ['bonus_temp_teste_slayer', 'npc_bonus_temp_teste'],
});

/** @param {object} props @param {string} channel @returns {number} */
export function tempBonusValue(props = {}, channel) {
    const keyName = channel === 'danoFixo' ? 'dano' : channel;
    const key = (TEMP_BONUS_KEYS[keyName] ?? []).find((candidate) =>
        Object.prototype.hasOwnProperty.call(props, candidate)
    );
    return key ? parseNumber(props[key]) : 0;
}

const SHEET_CHANNELS = Object.freeze([
    'acerto',
    'bloqueio',
    'esquiva',
    'percepcaoVisual',
    'percepcaoAuditiva',
    'socialVoz',
    'danoFixo',
    'iniciativa',
    'pdrMaximo',
    'teste',
]);

/** @param {object} props @param {string} channel @returns {number} */
export function sheetBonusValue(props = {}, channel) {
    const keyName = channel === 'danoFixo' ? 'dano' : channel;
    const key = (SHEET_BONUS_KEYS[keyName] ?? []).find((candidate) =>
        Object.prototype.hasOwnProperty.call(props, candidate)
    );
    return key ? parseNumber(props[key]) : 0;
}

function abilityFallback(props, channel) {
    const ability = normalizeAbilityKey(props.hab_escolhida);
    const level = parseLevel(props.npc_nivel ?? props.nvl_num ?? props.nvl_pj);
    if (ability === 'hab_escolhida_tato') {
        if (channel === 'bloqueio') return level >= 6 ? 3 : 2;
        if (channel === 'esquiva') return level >= 6 ? 2 : 1;
    }
    if (ability === 'hab_escolhida_visao') {
        if (channel === 'acerto' || channel === 'esquiva') return 1;
        if (channel === 'percepcaoVisual') return 2;
    }
    if (ability === 'hab_escolhida_audicao') {
        if (channel === 'percepcaoAuditiva' || channel === 'socialVoz') return level >= 6 ? 3 : 2;
    }
    return 0;
}

function metalFallback(props, channel) {
    const selectedMetal = String(props.metal_escolhido ?? '')
        .trim()
        .toLowerCase();
    const metal = selectedMetal === 'metal_preto' ? 'metal_preta' : selectedMetal;
    const breathLevel = Math.max(0, parseLevel(props.nvl_respiracao_num ?? props.nvl_respiracao));
    const values = {
        acerto: metal === 'metal_dourada' ? 4 : 0,
        bloqueio:
            metal === 'metal_preta' || metal === 'metal_azul'
                ? metal === 'metal_preta'
                    ? 4
                    : 3
                : 0,
        esquiva: metal === 'metal_azul' ? 3 : 0,
        percepcaoVisual: metal === 'metal_branca' ? 3 : 0,
        danoFixo: metal === 'metal_vermelha' ? 2 : 0,
        iniciativa: metal === 'metal_coral' ? 4 : 0,
        pdrMaximo: metal === 'metal_rosa' ? 4 * breathLevel : 0,
    };
    return values[channel] ?? 0;
}

function resolvedProp(props, key, fallback) {
    return Object.prototype.hasOwnProperty.call(props, key) ? parseNumber(props[key]) : fallback;
}

function emptyChannel() {
    return { total: 0, sources: [] };
}

/**
 * Resolve os bônus sem depender de Foundry, DOM ou Roll.
 * `runtimeSources` recebe contribuições já resolvidas por Respiração/Status,
 * evitando duplicar regras e contá-las duas vezes.
 *
 * @param {object} props
 * @param {object} [context]
 * @param {Array<{channel:string,value:number,label:string,origin?:string,types?:string[]}>} [context.runtimeSources]
 * @returns {{channels: Record<string,{total:number,sources:Array}>, typedDamage:Array, allSources:Array}}
 */
export function resolveSlayerDerivedBonuses(props = {}, context = {}) {
    const channels = Object.fromEntries(
        DERIVED_BONUS_CHANNELS.map((channel) => [channel, emptyChannel()])
    );
    const typedDamage = [];
    const allSources = [];

    const add = ({ channel, value, label, origin = 'Regra', types = [] }) => {
        const amount = parseNumber(value);
        if (!amount || !channels[channel]) return;
        const source = { channel, value: amount, label, origin, types: [...types] };
        channels[channel].total += amount;
        channels[channel].sources.push(source);
        allSources.push(source);
    };

    const abilityVariant = context.rulesProfile ?? ruleVariant('habilidades');
    const metalVariant = context.rulesProfile ?? ruleVariant('metal');
    const abilityValues = abilityVariant === 'vanilla' ? {} : {
        acerto: resolvedProp(props, 'hab_acerto_bonus', abilityFallback(props, 'acerto')),
        bloqueio: resolvedProp(props, 'hab_bloqueio_bonus', abilityFallback(props, 'bloqueio')),
        esquiva: resolvedProp(props, 'hab_esquiva_bonus', abilityFallback(props, 'esquiva')),
        percepcaoVisual: resolvedProp(
            props,
            'hab_percepcao_visual_bonus',
            abilityFallback(props, 'percepcaoVisual')
        ),
        percepcaoAuditiva: resolvedProp(
            props,
            'hab_percepcao_auditiva_bonus',
            abilityFallback(props, 'percepcaoAuditiva')
        ),
        socialVoz: resolvedProp(props, 'hab_social_voz_bonus', abilityFallback(props, 'socialVoz')),
        danoFixo: resolvedProp(props, 'hab_dano_bonus', abilityFallback(props, 'danoFixo')),
    };
    for (const [channel, value] of Object.entries(abilityValues)) {
        add({ channel, value, label: 'Habilidade Especial', origin: 'Habilidade' });
    }

    const metalValues = metalVariant === 'vanilla' ? {} : {
        acerto: resolvedProp(props, 'metal_acerto_bonus', metalFallback(props, 'acerto')),
        bloqueio: resolvedProp(props, 'metal_bloqueio_bonus', metalFallback(props, 'bloqueio')),
        esquiva: resolvedProp(props, 'metal_esquiva_bonus', metalFallback(props, 'esquiva')),
        percepcaoVisual: resolvedProp(
            props,
            'metal_percepcao_visual_bonus',
            metalFallback(props, 'percepcaoVisual')
        ),
        danoFixo: resolvedProp(props, 'metal_dano_bonus', metalFallback(props, 'danoFixo')),
        iniciativa: resolvedProp(
            props,
            'metal_iniciativa_bonus',
            metalFallback(props, 'iniciativa')
        ),
        pdrMaximo: resolvedProp(props, 'metal_slayer_pdr_bonus', metalFallback(props, 'pdrMaximo')),
    };
    for (const [channel, value] of Object.entries(metalValues)) {
        add({ channel, value, label: 'Metal / Cor', origin: 'Metal' });
    }
    if (metalVariant !== 'vanilla') {
        for (const source of bladeSoulDerivedBonuses(props, { metalVariant })) {
            add(source);
        }
    }
    for (const source of vanillaDerivedBonuses(props, {
        ...context, ruleVariants: { habilidades: abilityVariant, metal: metalVariant, origens: context.rulesProfile ?? ruleVariant('origens') },
    })) add(source);

    if (isHomebrewExtra('olhos_escarlate') && hasBreathingPassive(props, 'Raposa')) {
        add({ channel: 'acerto', value: -1, label: 'Olhos Escarlate', origin: 'Respiração da Raposa' });
        // Livro base p. 65: o +1 de PDR máximo vale só no Nível 1 de Respiração. No Vanilla, o
        // bônus dos níveis 2 a 4 não existe; a variante Homebrew mantém o que já estava.
        const breathLevel = parseNumber(props.nvl_respiracao_num ?? props.respiracao_nivel ??
            props.nivel_respiracao ?? props.nvl_respiracao);
        if (ruleVariant('respiracao') !== 'vanilla' || breathLevel === 1)
            add({ channel: 'pdrMaximo', value: 1, label: 'Olhos Escarlate', origin: 'Respiração da Raposa' });
    }

    const fox = foxPassiveBonuses(props);
    const metalForge = metalForgeBonuses(props);
    const soundScore = soundPassiveBonuses(props);
    const windCurrent = windCurrentBonuses(props);
    for (const [channel, value, label] of [
        ['acerto', isHomebrewExtra('veus') ? fox.acerto : 0, 'Véus da Raposa'],
        ['esquiva', isHomebrewExtra('veus') ? fox.esquiva : 0, 'Véus da Raposa'],
        ['bloqueio', metalForge.bloqueio, 'Forja Viva / Metal Branco'],
        ['bloqueio', soundScore.bloqueio, 'Partitura Musical'], ['esquiva', soundScore.esquiva, 'Partitura Musical'],
        ['bloqueio', hasBreathingPassive(props, 'Vento') && windCurrent.mode === 'uncontrolled' ? -2 : 0, 'Furacão Descontrolado'],
        ['esquiva', hasBreathingPassive(props, 'Vento') && windCurrent.mode === 'uncontrolled' ? -2 : 0, 'Furacão Descontrolado'],
    ]) add({ channel, value, label, origin: 'Respiração' });

    for (const channel of SHEET_CHANNELS) {
        const keyName = channel === 'danoFixo' ? 'dano' : channel;
        add({
            channel,
            value: sheetBonusValue(props, keyName),
            label: `Bônus da ficha (${channel})`,
            origin: 'Ficha',
        });
        add({
            channel,
            value: tempBonusValue(props, keyName),
            label: `Bônus temporário (${channel})`,
            origin: 'Temporário',
        });
    }

    const poison = resolvedProp(
        props,
        'metal_dano_veneno',
        String(props.metal_escolhido ?? '').toLowerCase() === 'metal_roxa' ? 3 : 0
    );
    if (metalVariant !== 'vanilla' && poison) {
        const source = {
            channel: 'danoTipado',
            value: poison,
            label: 'Metal Roxo',
            origin: 'Metal',
            types: ['envenenamento'],
        };
        typedDamage.push(source);
        allSources.push(source);
    }

    for (const runtime of context.runtimeSources ?? []) {
        if (!runtime || runtime.channel === 'danoTipado') {
            const value = parseNumber(runtime?.value);
            if (value) {
                const source = {
                    channel: 'danoTipado',
                    value,
                    label: runtime.label ?? 'Efeito temporário',
                    origin: runtime.origin ?? 'Temporário',
                    types: [...(runtime.types ?? [])],
                };
                typedDamage.push(source);
                allSources.push(source);
            }
            continue;
        }
        add({
            ...runtime,
            label: runtime.label ?? 'Efeito temporário',
            origin: runtime.origin ?? 'Temporário',
        });
    }

    return { channels, typedDamage, allSources };
}

/** Máximos do NPC a partir da base e dos bônus automáticos da ficha. */
export function npcResourceMaximums(props = {}) {
    const level = Math.min(14, Math.max(1, parseLevel(props.npc_nivel) || 1));
    const abilityVariant = ruleVariant('habilidades');
    const ability = normalizeAbilityKey(effectiveRulesAbility(props, abilityVariant));
    const lifePerLevel =
        ability === 'hab_escolhida_tsuyoi' ? (level >= 6 ? 3 : 2) : 0;
    const pdrPerLevel = abilityVariant === 'vanilla' ? 0 :
        ability === 'hab_escolhida_marechi' ? 1 : ability === 'hab_escolhida_oketsu' ? 2 : 0;
    return {
        pdvMax: Math.max(0, parseNumber(props.npc_pdv_base) + lifePerLevel * level),
        pdrMax: Math.max(
            0,
            parseNumber(props.npc_pdr_base) + pdrPerLevel * level +
                resolveSlayerDerivedBonuses(props).channels.pdrMaximo.total
        ),
    };
}

/** @param {string} test @param {string} [modality] @returns {string|null} */
export function derivedChannelForTest(test, modality = '') {
    const normalized = `${test} ${modality}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    if (normalized.includes('acerto')) return 'acerto';
    if (normalized.includes('bloqueio')) return 'bloqueio';
    if (normalized.includes('esquiva')) return 'esquiva';
    if (normalized.includes('percepc') && normalized.includes('audit')) return 'percepcaoAuditiva';
    if (normalized.includes('percepc')) return 'percepcaoVisual';
    if (normalized.includes('iniciativ')) return 'iniciativa';
    if (normalized.includes('social') || normalized.includes('voz')) return 'socialVoz';
    return null;
}

/** @param {ReturnType<typeof resolveSlayerDerivedBonuses>} resolved @returns {string} */
export function derivedBonusSummary(resolved) {
    const labels = [
        ['Acerto', 'acerto'],
        ['Bloqueio', 'bloqueio'],
        ['Esquiva', 'esquiva'],
        ['Percepção visual', 'percepcaoVisual'],
        ['Percepção auditiva', 'percepcaoAuditiva'],
        ['Social / voz', 'socialVoz'],
        ['Dano', 'danoFixo'],
        ['Iniciativa', 'iniciativa'],
        ['PDR máximo', 'pdrMaximo'],
        ['Testes', 'teste'],
    ];
    return labels
        .map(
            ([label, key]) =>
                `${label} ${resolved.channels[key].total >= 0 ? '+' : ''}${resolved.channels[key].total}`
        )
        .join(' · ');
}

function escapeHtml(value) {
    const escape = globalThis.foundry?.utils?.escapeHTML;
    if (typeof escape === 'function') return escape(String(value ?? ''));
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

async function resolveActor(options = {}) {
    if (options.actor?.system?.props) return options.actor;
    if (options.actorUuid && typeof globalThis.fromUuid === 'function') {
        const document = await fromUuid(options.actorUuid);
        return document?.actor ?? document ?? null;
    }
    return (
        globalThis.canvas?.tokens?.controlled?.[0]?.actor ??
        globalThis.game?.user?.character ??
        null
    );
}

/** Abre a auditoria detalhada somente para GM. */
export async function openDerivedBonusAudit(options = {}) {
    if (!globalThis.game?.user?.isGM)
        return globalThis.ui?.notifications?.warn?.('Somente o GM pode auditar bônus derivados.');
    const actor = await resolveActor(options);
    if (!actor)
        return globalThis.ui?.notifications?.warn?.(
            'Nenhum Actor encontrado para auditoria de bônus.'
        );
    const resolved = resolveSlayerDerivedBonuses(actor.system?.props ?? {});
    const rows = resolved.allSources.length
        ? resolved.allSources
              .map(
                  (source) =>
                      `<tr><td>${escapeHtml(source.origin)}</td><td>${escapeHtml(source.label)}</td><td>${escapeHtml(source.channel)}</td><td>${source.value > 0 ? '+' : ''}${source.value}${source.types.length ? ` (${escapeHtml(source.types.join(', '))})` : ''}</td></tr>`
              )
              .join('')
        : '<tr><td colspan="4">Nenhum bônus derivado ativo.</td></tr>';
    const content = `<div class="na-form-creator na-derived-audit"><p><strong>${escapeHtml(actor.name)}</strong></p><p>${escapeHtml(derivedBonusSummary(resolved))}</p><table><thead><tr><th scope="col">Origem</th><th scope="col">Fonte</th><th scope="col">Canal</th><th scope="col">Valor</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    return foundry.applications.api.DialogV2.wait({
        classes: ['na-form-creator-window'],
        window: { title: `Auditar bônus ${actor.name}`, resizable: true },
        position: { width: 860 },
        content,
        buttons: [{ action: 'close', label: 'Fechar', default: true, callback: () => false }],
        rejectClose: false,
    });
}
