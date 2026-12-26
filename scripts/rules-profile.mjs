import vanilla from '../catalogs/rules-vanilla.json' with { type: 'json' };
import { actorKind } from './actor-kind.mjs';
import { STATUS_SLAYER } from './constants.mjs';
import { parseLevel } from './parsing.mjs';

const SLOT = Object.freeze({
    metal: 'na_vanilla_metal',
    ability: 'na_vanilla_ability',
    origin: 'na_vanilla_origin',
    class: 'na_vanilla_class',
});
const LABEL = Object.freeze({
    metal: 'Metal da Nichirin',
    ability: 'Habilidade Especial',
    origin: 'Origem',
    class: 'Classe',
});
const vanillaStatus = new Set(vanilla.status);
const VARIANT_GROUPS = Object.freeze({
    metal: 'metal',
    ability: 'habilidades',
    habilidades: 'habilidades',
    origin: 'origens',
    origens: 'origens',
    status: 'status',
    class: 'classes',
    classes: 'classes',
    properties: 'propriedades',
    property: 'propriedades',
    propriedades: 'propriedades',
    action: 'acoes',
    acoes: 'acoes',
    damage: 'dano',
    dano: 'dano',
    lifeDeath: 'vida_morte',
    vida_morte: 'vida_morte',
    breathing: 'respiracao',
    respiracao: 'respiracao',
    progression: 'progressao',
    progressao: 'progressao',
});
const RULE_VARIANT_KEYS = Object.freeze([
    'metal', 'habilidades', 'origens', 'status', 'classes', 'acoes', 'dano', 'vida_morte',
    'respiracao', 'progressao',
]);
const PROPERTY_KEYS = Object.freeze([
    'nitoryu', 'ryoto', 'morote', 'acuidade', 'concussao', 'manejavel', 'municiada', 'precisao',
]);
const PROPERTY_ALIASES = Object.freeze(Object.fromEntries(PROPERTY_KEYS.map(key => [key, key])));

/** Regras Vanilla estritas: tudo que o livro base define está ativo; extras da mesa não existem. */
function vanillaSelection() {
    return {
        ...Object.fromEntries(RULE_VARIANT_KEYS.map(key => [key, 'vanilla'])),
        propriedades: { ...Object.fromEntries(PROPERTY_KEYS.map(key => [key, 'vanilla'])), sojutsu: false },
    };
}

/** Returns the complete rulesSelection object, one group, or one weapon-property variant. */
export function getRuleSelection(group) {
    const selection = vanillaSelection();
    if (group === undefined) return selection;
    if (group === 'sojutsu') return selection.propriedades.sojutsu;
    if (Object.hasOwn(PROPERTY_ALIASES, group)) return selection.propriedades[PROPERTY_ALIASES[group]];
    const key = VARIANT_GROUPS[group];
    return key ? selection[key] : Object.hasOwn(selection, group) ? selection[group] : undefined;
}

/** Returns the active variant for a rules group or a selected weapon property. */
export function ruleVariant(group) {
    if (group === 'propriedades' || group === 'properties' || group === 'property') return null;
    if (Object.hasOwn(PROPERTY_ALIASES, group)) return 'vanilla';
    return VARIANT_GROUPS[group] ? 'vanilla' : null;
}

/** Sem extras Homebrew: nenhuma chave liga regras da mesa. */
export function isHomebrewExtra() {
    return false;
}

export function getRulesProfile() {
    return 'vanilla';
}

export function sheetRuleFlags() {
    return {
        ...Object.fromEntries(RULE_VARIANT_KEYS.map(group => [`na_regras_${group}`, 1])),
        ...Object.fromEntries(PROPERTY_KEYS.map(property => [`na_regras_propriedades_${property}`, 1])),
        na_rules_vanilla: 1,
    };
}

export function preserveVanillaSelectionsOnTemplateReload(actor, changes) {
    const next = changes.system;
    if (!Array.isArray(next?.hidden) || !next.props) return;
    const previousHidden = new Set(actor.system.hidden?.map(field => field.name));
    const nextHidden = new Set(next.hidden.map(field => field.name));
    const migrating = Object.values(SLOT).filter(key => previousHidden.has(key) && !nextHidden.has(key));
    if (!migrating.length) return;
    // CSB 6.1 reloads with prepared props, where legacy formulas replace the saved selections.
    const saved = actor.toObject().system.props;
    for (const key of migrating) {
        if (Object.hasOwn(next.props, key) && Object.hasOwn(saved, key)) next.props[key] = saved[key];
    }
}

export function vanillaRuleCatalog(category, kind = 'slayer') {
    if (!Object.hasOwn(SLOT, category)) return {};
    if (category === 'origin') return vanilla[kind === 'oni' ? 'oniOrigin' : 'slayerOrigin'];
    if (category === 'class') return vanilla[kind === 'oni' ? 'oniClass' : 'slayerClass'];
    return vanilla[category];
}

export function vanillaRuleSelection(props = {}, category, kind = actorKind({ system: { props } })) {
    const catalog = vanillaRuleCatalog(category, kind);
    const key = String(props[SLOT[category]] ?? '');
    if (!Object.hasOwn(catalog, key)) return null;
    // A restrição de aquisição do Metal Preto é validada em buildVanillaSelectionPatch.
    return { key, ...catalog[key] };
}

/**
 * A chave da classe é a mesma no livro base e no Homebrew. Ao trocar a mesa para
 * Vanilla, a ficha que já tinha classe escolhida não deve ficar sem classe até
 * alguém reescolher no select novo.
 */
export function vanillaClassFromHomebrew(props = {}, kind = 'slayer') {
    if (kind === 'oni' || props.na_vanilla_class) return '';
    const key = String(props.classe_escolhida ?? '');
    if (!key || key === 'classe_escolha') return '';
    return Object.hasOwn(vanillaRuleCatalog('class', 'slayer'), key) ? key : '';
}

export function effectiveRulesAbility(props = {}) {
    return vanillaRuleSelection(props, 'ability')?.key ?? '';
}

export function vanillaClassRank(rawLevel, kind = 'slayer') {
    const level = parseLevel(rawLevel);
    const levels = kind === 'oni' ? vanilla.oniClassRankLevels : vanilla.slayerClassRankLevels;
    return Object.keys(levels).findLast(rank => level >= levels[rank]) ?? null;
}

export function ruleStatusCatalog({ active = [] } = {}) {
    const activeKeys = new Set(active);
    return STATUS_SLAYER.filter(status => vanillaStatus.has(status.key) || activeKeys.has(status.key));
}

export function isRulesStatusSelectable(key) {
    return vanillaStatus.has(key);
}

/**
 * Contextual effects require the caller to confirm the roll's purpose. Results
 * use the normal derived-bonus source shape for auditing and chat attribution.
 */
export function vanillaDerivedBonuses(props = {}, context = {}) {
    const metal = vanillaRuleSelection(props, 'metal');
    const ability = vanillaRuleSelection(props, 'ability');
    const origin = vanillaRuleSelection(props, 'origin');
    const level = Math.max(0, parseLevel(props.npc_nivel ?? props.nvl_num ?? props.nvl_pj));
    const sources = [];
    const add = (rule, channel, value, originLabel) => {
        if (value) sources.push({ channel, value, label: rule.label, origin: originLabel });
    };
    if (metal) {
        if (context.isTechnique && context.isAttack && context.dealsDamage)
            add(metal, 'acerto', metal.attackTechniqueDamage, 'Metal');
        if (context.isTechnique && context.isAttack && context.appliesCondition && context.dealsDamage === false)
            add(metal, 'acerto', metal.attackTechniqueCondition, 'Metal');
        if (context.defenseAgainstAttack)
            add(metal, 'bloqueio', metal.block, 'Metal');
        if (context.isTechnique && (context.actionType === 'reacao' || context.protectsSomeone) && context.channel)
            add(metal, context.channel, metal.reactionOrProtection, 'Metal');
        add(metal, 'pdrMaximo', metal.pdrMaximum, 'Metal');
    }
    if (ability) {
        if (context.isAttack) add(ability, 'acerto', ability.attack, 'Habilidade Especial');
        if (context.testAttribute === 'CAR') add(ability, 'teste', ability.carTest, 'Habilidade Especial');
        if (context.smellPerception) add(ability, 'teste', ability.smell, 'Habilidade Especial');
        if (context.surpriseDefense && ['bloqueio', 'esquiva'].includes(context.channel))
            add(ability, context.channel, ability.surpriseDefense, 'Habilidade Especial');
        add(ability, 'pdrMaximo', (ability.pdrPerLevel ?? 0) * level, 'Habilidade Especial');
    }
    if (origin && level >= origin.initiativeLevel && context.enemyCount > 1)
        add(origin, 'iniciativa', origin.initiativeMultipleEnemies, 'Origem');
    return sources;
}

export function buildVanillaSelectionPatch(selections = {}, kind = 'slayer') {
    const patch = {};
    for (const [category, property] of Object.entries(SLOT)) {
        if (!Object.hasOwn(selections, category)) continue;
        const key = String(selections[category] ?? '');
        const catalog = vanillaRuleCatalog(category, kind);
        if ((kind === 'oni' && category === 'ability' && key) || (key && !Object.hasOwn(catalog, key)))
            return { ok: false, reason: `Opção inválida para ${LABEL[category]}.` };
        patch[`system.props.${property}`] = key;
    }
    const metal = vanilla.metal[selections.metal];
    if (metal?.requiredOrigin && Object.hasOwn(selections, 'origin') && selections.origin !== metal.requiredOrigin)
        return { ok: false, reason: 'Metal Preto exige a origem Descendente na variante Vanilla.' };
    return { ok: true, patch };
}

const escapeHtml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export async function openRulesProfileManager({ actor, actorUuid } = {}) {
    if (!actor && actorUuid) {
        const document = await fromUuid(actorUuid);
        actor = document?.actor ?? document;
    }
    actor ??= globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? globalThis.game?.user?.character;
    const kind = actorKind(actor);
    if (!actor?.update || (!actor.isOwner && !globalThis.game?.user?.isGM) || !['npc', 'slayer', 'oni'].includes(kind))
        return ui.notifications?.warn?.('Escolha uma ficha que você possa controlar.');
    const categories = Object.keys(SLOT).filter(key => kind !== 'oni' || key !== 'ability');
    const props = actor.system?.props ?? {};
    const selectHtml = categories.map(category => {
        const choices = Object.entries(vanillaRuleCatalog(category, kind));
        return `<label>${LABEL[category]} <select name="${category}"><option value="">Nenhum</option>${choices
            .map(([key, entry]) => `<option value="${escapeHtml(key)}"${props[SLOT[category]] === key ? ' selected' : ''}>${escapeHtml(entry.label)}</option>`).join('')}</select></label>`;
    }).join('');
    const definitions = categories.map(category => {
        const choices = Object.values(vanillaRuleCatalog(category, kind));
        return `<details><summary>${LABEL[category]} · regras</summary>${choices.map(entry =>
            `<p><strong>${escapeHtml(entry.label)}.</strong> ${escapeHtml(entry.effect)} <small>${entry.source === 'supplement' ? 'Beginning Hour' : 'Livro base'} · p. ${entry.page}</small></p>`).join('')}</details>`;
    }).join('');
    const result = await foundry.applications.api.DialogV2.wait({
        window: { title: 'Escolhas Vanilla' },
        classes: ['na-table-rules-window'],
        position: { width: 550 },
        content: `<div class="na-table-rules"><div class="na-table-rules-fields">${selectHtml}</div>${definitions}</div>`,
        buttons: [
            { action: 'save', label: 'Salvar', default: true, callback: (_event, button) =>
                Object.fromEntries(categories.map(key => [key, button.form.elements[key]?.value ?? ''])) },
            { action: 'close', label: 'Fechar', callback: () => false },
        ],
        rejectClose: false,
    });
    if (!result || typeof result !== 'object') return null;
    if (!actor.isOwner && !globalThis.game?.user?.isGM) return null;
    const choices = Object.fromEntries(categories.map(key => [key, result[key]]));
    const plan = buildVanillaSelectionPatch(choices, kind);
    if (!plan.ok) return ui.notifications?.warn?.(plan.reason);
    await actor.update(plan.patch, { naCsbAutomation: true, naRulesProfile: true });
    return plan;
}
