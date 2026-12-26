import { MODULE_ID } from './constants.mjs';
import { FLAME_HEAT_FLAG, FLAME_STATE_KEY, parseFlameBreathingState } from './flame-breathing-service.mjs';
import { parseMistBreathingState } from './mist-breathing-service.mjs';
import { parseWindBreathingState, WIND_STATE_KEY } from './wind-breathing-service.mjs';

/**
 * Resumo em texto puro dos acúmulos de passiva da ficha (Slayer e NPC).
 * Texto puro porque o CSB avalia o `value` do label: HTML vira lixo (lição 15).
 */
export const PASSIVE_SUMMARY_KEY = 'resp_acumulos_resumo';
export const EMPTY_PASSIVE_SUMMARY = 'Nenhum acúmulo ativo';

const WIND_SCARS_KEY = 'resp_vento_cicatrizes';
const FLAME_SUMMARY_KEY = 'resp_chamas_resumo';
const SCAR_DAMAGE_TYPES = ['cortante', 'perfurante'];
const FLAME_HEAT_MAX = 60;
const BURNING_THRESHOLD = 5;

const WATCHED_PROP_KEYS = Object.freeze([
    FLAME_STATE_KEY,
    FLAME_SUMMARY_KEY,
    'resp_nevoa_estado',
    WIND_STATE_KEY,
    WIND_SCARS_KEY,
]);

function int(value) {
    const number = Math.trunc(Number(value));
    return Number.isFinite(number) ? Math.max(0, number) : 0;
}

/**
 * Respirações que o personagem usa, pelas Formas na ficha ("Vento: 1º Estilo …").
 * Os contadores delas aparecem sempre, mesmo em 0: o jogador precisa ver quanto já tem.
 */
export function breathingFamilies(items = []) {
    const families = new Set();
    for (const item of items ?? []) {
        if (item?.system?.props?.inventario_categoria !== 'respiracao') continue;
        const prefix = String(item.name ?? '').split(':')[0];
        const family = prefix.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
        if (family) families.add(family);
    }
    return families;
}

function flameLine(props, always = false) {
    const heat = int(parseFlameBreathingState(props[FLAME_STATE_KEY]).weaponHeat);
    if (heat <= 0) return always ? `Fogo Fátuo 0/${FLAME_HEAT_MAX}` : null;
    const detailed = String(props[FLAME_SUMMARY_KEY] ?? '').trim();
    return detailed && !detailed.includes('<') ? detailed : `Fogo Fátuo ${heat}/${FLAME_HEAT_MAX}`;
}

function emberLine(heatMap) {
    const heats = Object.values(heatMap ?? {}).map((entry) => int(entry?.heat)).filter((heat) => heat > 0);
    if (!heats.length) return null;
    const highest = Math.max(...heats);
    const sources = heats.length > 1 ? ` de ${heats.length} fontes` : '';
    const burning = highest >= BURNING_THRESHOLD ? ' (Queimando)' : '';
    return `Brasas Ardentes ${highest}${sources}${burning}`;
}

function windLines(props, always = false) {
    const wind = parseWindBreathingState(props[WIND_STATE_KEY]);
    const scars = Math.max(int(props[WIND_SCARS_KEY]), int(wind.scars));
    const vitBonus = Math.min(4, int(wind.vitBonus));
    const pending =
        int(wind.battleDamage?.cutPierce) +
        SCAR_DAMAGE_TYPES.reduce((sum, type) => sum + int(wind.battleDamage?.[type]), 0);
    const pendingBleed = int(wind.battleDamage?.bleedInfection);
    const lines = [];
    if (scars > 0 || always) lines.push(`Cicatrizes ${scars}`);
    if (vitBonus > 0) lines.push(`Resistência Vital +${vitBonus}`);
    if (pending > 0) lines.push(`Dano para Cicatrizes ${pending}`);
    if (pendingBleed > 0) lines.push(`Sangramento/Infecção ${pendingBleed}`);
    return lines;
}

const MIST_PATTERN_LABELS = Object.freeze([
    ['cyclone', 'Ciclone'],
    ['stigma', 'Estigma'],
    ['reflection', 'Reflexão'],
]);

function mistLine(props, always = false) {
    const mist = parseMistBreathingState(props.resp_nevoa_estado);
    const earned = MIST_PATTERN_LABELS.filter(([key]) => mist.patterns?.[key]?.earned).map(
        ([, label]) => label
    );
    if (earned.length > 0) return `Padrões da Névoa ${earned.length}/3 (${earned.join(', ')})`;
    return always ? 'Padrões da Névoa 0/3' : null;
}

/**
 * Vanilla (livro base): Fogo Fátuo, Brasas, Cicatrizes, Resistência Vital e Padrões da Névoa.
 * @param {object} props props do Actor CSB (já com as mudanças pendentes aplicadas)
 * @param {object} [heatMap] flag `flameHeat` do próprio Actor (Brasas recebidas)
 * @param {Set<string>} [families] Respirações do personagem (`breathingFamilies`)
 * @returns {string}
 */
export function buildPassiveSummary(props = {}, heatMap = {}, families = new Set()) {
    const lines = [
        flameLine(props, families.has('chamas')),
        emberLine(heatMap),
        mistLine(props, families.has('nevoa')),
        ...windLines(props, families.has('vento')),
    ].filter(Boolean);
    return lines.length ? lines.join(' · ') : EMPTY_PASSIVE_SUMMARY;
}

function pendingHeatMap(actor, changes) {
    const flags = changes.flags?.[MODULE_ID] ?? {};
    if (Object.hasOwn(flags, `-=${FLAME_HEAT_FLAG}`)) return {};
    const current = actor.getFlag?.(MODULE_ID, FLAME_HEAT_FLAG) ?? {};
    const pending = flags[FLAME_HEAT_FLAG];
    return pending && typeof pending === 'object' ? { ...current, ...pending } : current;
}

/**
 * Hook `preUpdateActor`: injeta o resumo na MESMA gravação que mexe num acúmulo.
 * Uma gravação e um render, em vez de gravar o resumo depois (cascata medida no QA).
 */
export function injectPassiveSummary(actor, changes) {
    const props = actor?.system?.props;
    if (!props || !changes || typeof changes !== 'object') return;
    const flat = foundry.utils.flattenObject(changes);
    const touchesProps = WATCHED_PROP_KEYS.some((key) => Object.hasOwn(flat, `system.props.${key}`));
    const touchesHeat = Object.keys(flat).some((key) => key.startsWith(`flags.${MODULE_ID}.`) && key.includes(FLAME_HEAT_FLAG));
    if (!touchesProps && !touchesHeat) return;
    const nextProps = { ...props };
    for (const key of WATCHED_PROP_KEYS)
        if (Object.hasOwn(flat, `system.props.${key}`)) nextProps[key] = flat[`system.props.${key}`];
    const summary = buildPassiveSummary(nextProps, pendingHeatMap(actor, changes), breathingFamilies(actor.items));
    if (summary !== props[PASSIVE_SUMMARY_KEY])
        foundry.utils.setProperty(changes, `system.props.${PASSIVE_SUMMARY_KEY}`, summary);
}

/** Hooks `createItem`/`deleteItem`: uma Forma nova ou removida muda quais contadores aparecem. */
export async function refreshPassiveSummaryForItem(item) {
    const actor = item?.parent;
    if (item?.system?.props?.inventario_categoria !== 'respiracao' || !actor?.system?.props) return;
    if (!actor.isOwner || !actor.update) return;
    const summary = buildPassiveSummary(
        actor.system.props,
        actor.getFlag?.(MODULE_ID, FLAME_HEAT_FLAG) ?? {},
        breathingFamilies(actor.items)
    );
    if (summary !== actor.system.props[PASSIVE_SUMMARY_KEY])
        await actor.update({ [`system.props.${PASSIVE_SUMMARY_KEY}`]: summary }, { naCsbAutomation: true });
}

/** Recalcula as fichas do mundo uma vez (fichas antigas ou acúmulos já existentes). */
export async function backfillPassiveSummaries(actors = []) {
    const updates = [];
    for (const actor of actors) {
        const props = actor?.system?.props;
        if (!props || !actor.id) continue;
        const summary = buildPassiveSummary(
            props,
            actor.getFlag?.(MODULE_ID, FLAME_HEAT_FLAG) ?? {},
            breathingFamilies(actor.items)
        );
        if (summary !== props[PASSIVE_SUMMARY_KEY])
            updates.push({ _id: actor.id, [`system.props.${PASSIVE_SUMMARY_KEY}`]: summary });
    }
    // ponytail: só Actors do mundo; tokens não vinculados recalculam no próximo acúmulo.
    if (updates.length) await Actor.updateDocuments(updates, { naCsbAutomation: true });
    return updates.length;
}
