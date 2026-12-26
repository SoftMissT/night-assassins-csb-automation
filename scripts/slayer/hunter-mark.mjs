/**
 * @fileoverview Regras puras da Marca do Caçador v8.1.
 *
 * Referência canônica: `data/Marca do Cacador v8.1.md`.
 * - Despertar a partir do nível 12 (1d20 + FDV): CD 18 normal, CD 16 Descendente Perdido,
 *   CD 14 Marca do Destino (A Marca Fala), automático para Nascido Marcado.
 * - Ativação (1×/combate, Ação Livre, 0 PDR, sem curar PDV/PDR):
 *   - Corpo Marcado: +2 FOR/DEX/VIT/FDV, +1 SAB/INT/CAR, +1 no Atributo da Cicatriz.
 *   - Corpo Perfeito (Nascido Marcado): +3 FOR/DEX/VIT/FDV, +2 SAB/INT/CAR, +1 no Atributo da Cicatriz.
 * - Crítico Marcado contra Onis: 19–20 (ou 18–20 para Nascido Marcado).
 * - Frequência Cardíaca Elevada: 1×/combate após Ação de Ataque → +1 Ataque Padrão.
 * - Corte de Ruptura (4 PDR, 1×/combate contra Oni): +2d12 (ou +3d12 Corte Perfeito), após crítico.
 * - Preço ao encerrar: +2 Exaustão + 2d6 Dano Necrótico Irredutível (Nascido Marcado: +1 Exaustão, 0 dano).
 */
import { isDestinyMark as isDestinyAbility, parseNumber } from '../parsing.mjs';

const ATTRIBUTE_KEYS = Object.freeze(['vit', 'dex', 'for', 'car', 'fdv', 'int', 'sab']);
const PHYSICAL_KEYS = Object.freeze(['vit', 'dex', 'for', 'fdv']);
const MENTAL_KEYS = Object.freeze(['car', 'int', 'sab']);
const SCAR_CANDIDATE_KEYS = Object.freeze(['for', 'dex', 'vit', 'fdv']);

function toInt(value) {
    return Math.trunc(parseNumber(value)) || 0;
}

export function isVanillaDescendant(props = {}) {
    const vanillaOrigin = String(props.na_vanilla_origin ?? '').trim();
    const legacyOrigin = String(props.origem_dropdown ?? '').trim();
    return vanillaOrigin === 'origem_descendente' || legacyOrigin === 'origem_descendente';
}

export function isLostDescendant(props = {}) {
    return isVanillaDescendant(props);
}

export function isDestinyMark(props = {}) {
    return isDestinyAbility(props.hab_escolhida);
}

export function isBornMarked(props = {}) {
    return isLostDescendant(props) && isDestinyMark(props);
}

export function markMinLevel(_props = {}) {
    return 12;
}

/** CD do teste 1d20 + FDV para despertar a Marca v8.1. */
export function markAwakenCd(props = {}) {
    const bornMarked = isBornMarked(props);
    if (bornMarked) {
        return {
            cd: 0,
            autoAwaken: true,
            label: 'Nascido Marcado (Despertar Automático)',
        };
    }
    if (isDestinyMark(props)) {
        return {
            cd: 14,
            autoAwaken: false,
            label: 'A Marca Fala (Marca do Destino · CD 14)',
        };
    }
    if (isLostDescendant(props)) {
        return {
            cd: 16,
            autoAwaken: false,
            label: 'Descendente Perdido (CD 16)',
        };
    }
    return {
        cd: 18,
        autoAwaken: false,
        label: 'Marca Normal (CD 18)',
    };
}

/** Resolve o Atributo da Cicatriz (Dom Marca do Destino fixa o seu atributo; caso contrário FOR/DEX/VIT/FDV). */
export function resolveScarAttribute(props = {}) {
    if (isDestinyMark(props)) {
        const destinyAttr = String(props.hab_marca_destino_atributo ?? '').trim().toLowerCase();
        if (ATTRIBUTE_KEYS.includes(destinyAttr)) return destinyAttr;
    }
    const saved = String(props.marca_cicatriz ?? '').trim().toLowerCase();
    if (SCAR_CANDIDATE_KEYS.includes(saved)) return saved;
    return '';
}

/** Alcance da Ressonância da Marca (metros) conforme herança. */
export function markResonanceRangeMeters(props = {}) {
    if (isBornMarked(props)) return 60;
    if (isLostDescendant(props)) return 45;
    if (isDestinyMark(props)) return 30;
    return 18;
}

/** Margem de crítico da Marca v8.1 contra Onis (19–20 normal, 18–20 Nascido Marcado). */
export function markCriticalMargin(props = {}, options = {}) {
    if (parseNumber(props.marca_ativa) !== 1) return null;
    if (!options.targetIsOni) return null;
    return isBornMarked(props) ? 18 : 19;
}

/** Frequência Cardíaca Elevada: 1×/combate após Ação de Ataque (não Ação Completa nem técnica). */
export function markExtraAttack(props = {}, options = {}) {
    if (parseNumber(props.marca_ativa) !== 1) return false;
    if (options.actionType !== 'ataque') return false;
    if (options.classTechniquePending) return false;
    if (options.usedThisCombat || options.usedThisTurn) return false;
    return true;
}

/** Overdrive foi removido na Marca v8.1. */
export function markOverdriveLimit(_props = {}) {
    return 0;
}

/** Dados do Corte de Ruptura (2d12) / Corte Perfeito (3d12) por 4 PDR contra Oni. */
export function markRuptureSpec(props = {}) {
    const bornMarked = isBornMarked(props);
    return {
        cost: 4,
        dice: bornMarked ? 3 : 2,
        faces: 12,
        label: bornMarked ? 'Corte Perfeito' : 'Corte de Ruptura',
    };
}

/** Benefícios v8.1 ao ativar a Marca (0 PDR, sem cura imediata de PDV/PDR). */
export function markActivationBenefits(props = {}) {
    const bornMarked = isBornMarked(props);
    const scarAttr = resolveScarAttribute(props);
    return {
        bornMarked,
        destinyMark: isDestinyMark(props),
        descendant: isLostDescendant(props),
        scarAttr,
        physicalBonus: bornMarked ? 3 : 2,
        mentalBonus: bornMarked ? 2 : 1,
        scarBonus: scarAttr ? 1 : 0,
        attributeBonus: bornMarked ? 3 : 2,
        pdvRecover: 0,
        pdrRecover: 0,
        tempPdv: 0,
        tempPdr: 0,
        critMargin: bornMarked ? 18 : 19,
        ruptureDice: bornMarked ? 3 : 2,
    };
}

/** Campos de atributos temporários (Corpo Marcado ou Corpo Perfeito + Cicatriz). */
export function markAttributeBonusPatch(active = true, props = {}) {
    if (!active) {
        return Object.fromEntries(
            ATTRIBUTE_KEYS.map((key) => [`system.props.${key}_marca_temp`, 0])
        );
    }
    const benefits = markActivationBenefits(props);
    return Object.fromEntries(
        ATTRIBUTE_KEYS.map((key) => {
            const base = PHYSICAL_KEYS.includes(key)
                ? benefits.physicalBonus
                : MENTAL_KEYS.includes(key)
                  ? benefits.mentalBonus
                  : 0;
            const scar = benefits.scarAttr === key ? benefits.scarBonus : 0;
            return [`system.props.${key}_marca_temp`, base + scar];
        })
    );
}

/** Campos de `system.props` gravados na ativação v8.1. */
export function markActivationFields(props = {}) {
    const scarAttr = resolveScarAttribute(props);
    return {
        marca_anos_queimados: 0,
        marca_intensidade: 0,
        marca_overdrive: 0,
        marca_dano_dados: 0,
        marca_dano_faces: 0,
        marca_temp_pdv: 0,
        marca_temp_pdr: 0,
        ...(scarAttr ? { marca_cicatriz: scarAttr } : {}),
    };
}

/**
 * Encerramento da Marca v8.1:
 * - Normal / Descendente Perdido / Marca do Destino: +2 Exaustão + 2d6 Dano Necrótico Irredutível.
 * - Nascido Marcado: +1 Exaustão e 0 Dano Necrótico.
 */
export function markFinishOutcome(props = {}) {
    const bornMarked = isBornMarked(props);
    return {
        activations: toInt(props.marca_ativacoes_dia) + 1,
        bornMarked,
        lifeCost: 0,
        necroticDice: bornMarked ? 0 : 2,
        necroticFaces: 6,
        exhaustion: bornMarked ? 1 : 2,
        destinyExtra: 0,
        tempPdv: 0,
        tempPdr: 0,
    };
}
