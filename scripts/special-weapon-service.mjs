/**
 * @fileoverview Runtime universal de Armas Especiais.
 *
 * v0.11.59: primeiro slice funcional da Yamato.
 * - hidrata dados estáticos a partir do Compendium oficial sem depender de IDs de World;
 * - abre o painel de habilidades;
 * - arma Veredito Entre Cortes e Oito Gargantas para o próximo ataque;
 * - executa Corte do Julgamento (Rank B+);
 * - expõe o pending para hit-service/damage-service sem duplicar o pipeline normal.
 */

import { ATTRIBUTES, MODULE_ID, TIPOS_ACAO, TIPOS_DANO } from './constants.mjs';
import { consumeSlayerActions } from './action-service.mjs';
import { applyStackingBreathingStatus } from './breath-service.mjs';
import { buildEntryFormula, isValidDamageFormula } from './damage-formula.mjs';
import { normalizePresetEntry } from './damage-preset-service.mjs';
import { resolveSheetAttribute } from './sheet-attributes.mjs';
import { slayerWeaponRank, weaponProfilesForActor } from './weapon-service.mjs';
import { escapeHtml } from './blade-soul-core.mjs';
import { itemSheetKind } from './item-sheet-skin.mjs';
import {
    YAMATO_V3_ABILITIES,
    YAMATO_V3_CAPACITIES,
    YAMATO_V3_CD,
    YAMATO_V3_FLAG,
    YAMATO_V3_POSSESSION_PHASES,
    YAMATO_V3_PROP_KEY,
    YAMATO_V3_STAGE_NAMES,
    evaluateYamatoAbilities,
    isYamatoWeapon,
    normalizeCapacity,
    parseYamatoV3State,
    tickYamatoStageOnRound,
    yamatoCisaoPenalty,
    yamatoKairenDisputeMod,
    yamatoMaxLinhasLidas,
    yamatoRankDiceFormula,
    yamatoStageActivationCheck,
} from './yamato-v3-core.mjs';

export const SPECIAL_WEAPON_PENDING_FLAG = 'specialWeaponPending';
export const YAMATO_NAME = "Yamato The Rift-Walker's Legacy";
/** Campos que só existem em arma especial já vinculada à Dupla Alma. */
const DUAL_SOUL_DATA_KEYS = Object.freeze([
    'dupla_alma_vinculo_json',
    'dupla_alma_cerimonia_json',
    'dupla_alma_despertar_json',
]);

function normalizeText(value = '') {
    return String(value ?? '')
        .trim()
        .toLocaleLowerCase('pt-BR')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/gu, '');
}

function structured(value, fallback = {}) {
    if (value && typeof value === 'object') return value;
    if (typeof value !== 'string' || !value.trim()) return fallback;
    try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
        return fallback;
    }
}

function emptyRuntimeValue(value) {
    if (value === undefined || value === null) return true;
    if (typeof value !== 'string') return false;
    const text = value.trim();
    return text === '' || text === '{}' || text === '[]';
}

function combatStamp() {
    return {
        combatId: game.combat?.id ?? null,
        round: game.combat?.round ?? null,
        turn: game.combat?.turn ?? null,
    };
}

function pendingIsCurrent(pending) {
    if (!pending || typeof pending !== 'object') return false;
    if (pending.combatId === null || pending.combatId === undefined) return true;
    return (
        pending.combatId === (game.combat?.id ?? null) &&
        pending.round === (game.combat?.round ?? null) &&
        pending.turn === (game.combat?.turn ?? null)
    );
}

async function resolveSpecialItem(options = {}) {
    if (options.item && options.item.documentName !== 'Actor') return options.item;
    if (options.itemUuid) {
        const doc = await fromUuid(options.itemUuid);
        if (doc && doc.documentName !== 'Actor') return doc;
    }
    return null;
}

async function resolveBearer(item, options = {}) {
    if (item?.parent?.documentName === 'Actor') return item.parent;
    if (options.actor?.documentName === 'Actor') return options.actor;
    if (options.actorUuid) {
        const doc = await fromUuid(options.actorUuid);
        const actor = doc?.actor ?? doc;
        if (actor?.documentName === 'Actor') return actor;
    }
    return canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? null;
}

let specialCatalogPromise = null;

/**
 * As armas especiais saíram do Compêndio (2026-10-25); os dados canônicos vivem
 * em `catalogs/special-weapons.json`, carregado só quando a Dupla Alma precisa.
 * @returns {Promise<Map<string, object>>} documento por nome
 */
function specialWeaponCatalog() {
    specialCatalogPromise ??= import('../catalogs/special-weapons.json', {
        with: { type: 'json' },
    })
        .then(({ default: catalog }) => {
            const documents = Array.isArray(catalog?.documents) ? catalog.documents : [];
            return new Map(documents.map((document) => [document.name, document]));
        })
        .catch((error) => {
            specialCatalogPromise = null;
            throw error;
        });
    return specialCatalogPromise;
}

async function canonicalSpecialWeapon(item) {
    const name = String(item?.system?.props?.arma_nome ?? item?.name ?? '').trim();
    if (!name) return null;
    return (await specialWeaponCatalog()).get(name) ?? null;
}

export async function hydrateSpecialWeaponItem(item) {
    if (!item) return { ok: false, reason: 'Item inválido.' };
    if (item.pack) return { ok: true, canonical: item, patch: {} };
    if (!item.update) return { ok: false, reason: 'Item inválido.' };
    let canonical = null;
    try {
        canonical = await canonicalSpecialWeapon(item);
    } catch (error) {
        console.warn?.(`[${MODULE_ID}] Catálogo de armas especiais indisponível`, error);
    }
    if (!canonical) {
        // Arma do mundo fora do catálogo: vale o que ela já carrega.
        const local = item.system?.props ?? {};
        // A própria arma é a fonte (como no ramo `item.pack`): os consumidores
        // leem `canonical.system.props` e não podem receber `{}`.
        if (DUAL_SOUL_DATA_KEYS.some((key) => !emptyRuntimeValue(local[key])))
            return { ok: true, canonical: item, patch: {} };
        return {
            ok: false,
            reason: 'Arma especial sem dados da Dupla Alma: use uma arma oficial ou preencha o vínculo na ficha.',
        };
    }

    const local = item.system?.props ?? {};
    const source = canonical.system?.props ?? {};
    const copyIfEmpty = [
        'arma_entidade',
        'arma_demonio',
        'arma_lado_dominante',
        'arma_gatilho_despertar',
        'arma_reacao_entidade',
        'arma_ritual',
        'arma_despertar',
        'arma_integracao',
        'arma_especial_forma_atual',
        'arma_habilidade_resumo',
        'arma_especial_estados_json',
        'arma_especial_habilidades_json',
        'arma_especial_rank_effects_json',
        'arma_especial_integracao_json',
        'dupla_alma_vinculo_json',
        'dupla_alma_cerimonia_json',
        'dupla_alma_despertar_json',
        'dupla_alma_despertar_runtime_json',
        'arma_marcas_demonio_tabela_json',
        'arma_especial_despertar_runtime_json',
    ];
    const patch = {};
    for (const key of copyIfEmpty) {
        if (!emptyRuntimeValue(local[key]) || emptyRuntimeValue(source[key])) continue;
        patch[`system.props.${key}`] = source[key];
    }

    if (Object.keys(patch).length > 0)
        await item.update(patch, { naCsbAutomation: true, naSpecialWeapon: true });

    return { ok: true, canonical, patch };
}

export function normalizeYamatoSide(value = '') {
    const text = normalizeText(value);
    if (text.includes('forseti')) return 'forseti';
    if (text.includes('orochi')) return 'orochi';
    return '';
}

export function currentYamatoSide(itemProps = {}) {
    const runtime = structured(itemProps.arma_especial_despertar_runtime_json, {});

    const runtimeSide = normalizeYamatoSide(runtime.side);

    if (runtimeSide) {
        return runtimeSide;
    }

    return normalizeYamatoSide(itemProps.arma_lado_dominante);
}

export function isSpecialWeaponAwakened(itemProps = {}) {
    const state = normalizeText(itemProps.arma_especial_estado_atual);
    return Boolean(state) && !state.startsWith('selad');
}

export function rankAtLeast(currentRank = '', requiredRank = '') {
    const ranks = ['D', 'C', 'B', 'A', 'S', 'SS'];
    const current = ranks.indexOf(String(currentRank).toUpperCase());
    const required = ranks.indexOf(String(requiredRank).toUpperCase());
    return current >= 0 && required >= 0 && current >= required;
}

export function yamatoOrochiBonusState(marks = 0) {
    const value = Math.max(0, Math.trunc(Number(marks) || 0));
    if (value >= 7) return { marks: value, bonus: 5, wound: 2 };
    if (value >= 5) return { marks: value, bonus: 4, wound: 2 };
    if (value >= 3) return { marks: value, bonus: 3, wound: 1 };
    if (value >= 1) return { marks: value, bonus: 2, wound: 1 };
    return { marks: value, bonus: 1, wound: 0 };
}

function newPending(item, data = {}) {
    const stamp = combatStamp();
    return {
        version: 1,
        token:
            globalThis.foundry?.utils?.randomID?.() ??
            globalThis.crypto?.randomUUID?.() ??
            String(Date.now()),
        weaponId: item.id,
        weaponName: item.name,
        createdAt: Date.now(),
        ...stamp,
        ...data,
    };
}

async function storePending(actor, pending, extraPatch = {}) {
    await actor.update(
        {
            ...extraPatch,
            [`flags.${MODULE_ID}.${SPECIAL_WEAPON_PENDING_FLAG}`]: pending,
        },
        { naCsbAutomation: true, naSpecialWeapon: true }
    );
    return pending;
}

async function payWound(actor, amount) {
    const cost = Math.max(0, Math.trunc(Number(amount) || 0));
    if (!cost) return 0;
    const current = Math.max(
        0,
        Math.trunc(Number(actor.system?.props?.pdv_slayer_dano_ferida) || 0)
    );
    await actor.update(
        { 'system.props.pdv_slayer_dano_ferida': current + cost },
        { naCsbAutomation: true, naSpecialWeapon: true }
    );
    return cost;
}

function abilityButton(action, label) {
    return {
        action,
        label,
        callback: () => action,
    };
}

async function yamatoDimensionalProfileIndex(item, actor) {
    const canonical = await canonicalSpecialWeapon(item);
    const attackProps = {
        ...(canonical?.system?.props ?? {}),
        ...(item.system?.props ?? {}),
    };
    const profiles = weaponProfilesForActor(attackProps, actor.system?.props ?? {});
    return profiles.findIndex((profile) =>
        normalizeText(profile.nome).includes('corte dimensional')
    );
}

let specialWeaponRuntimeRegistered = false;

function isPrimaryGm() {
    const primary = globalThis.game?.users
        ?.filter?.((user) => user.active && user.isGM)
        ?.sort((a, b) => String(a.id).localeCompare(String(b.id)))?.[0];
    return Boolean(
        globalThis.game?.user?.isGM && (!primary || primary.id === globalThis.game.user.id)
    );
}

function actorEmbeddedItems(actor) {
    if (Array.isArray(actor?.items?.contents)) return actor.items.contents;
    try {
        return [...(actor?.items ?? [])];
    } catch {
        return [];
    }
}

export function registerSpecialWeaponRuntime() {
    if (specialWeaponRuntimeRegistered) return;
    specialWeaponRuntimeRegistered = true;

    Hooks.on('createItem', (item) => {
        if (item?.parent?.documentName !== 'Actor') return;
        const props = item.system?.props ?? {};
        if (
            normalizeText(props.arma_categoria) !== 'especial' &&
            String(props.arma_nome ?? item.name ?? '') !== YAMATO_NAME
        )
            return;
        void hydrateSpecialWeaponItem(item).catch((error) =>
            console.warn?.(`[${MODULE_ID}] Falha ao hidratar arma especial`, error)
        );
    });

    Hooks.on('updateCombat', (combat, changes) => {
        if (!isPrimaryGm() || !Object.hasOwn(changes ?? {}, 'round')) return;
        const combatId = String(combat?.id ?? '');
        const round = Number(combat?.round ?? 0);
        for (const combatant of combat?.combatants ?? []) {
            for (const item of actorEmbeddedItems(combatant?.actor)) {
                if (!isYamatoWeapon(item)) continue;
                const state = getYamatoV3State(item);
                const ticked = tickYamatoStageOnRound(state, combatId, round);
                if (!ticked.changed) continue;
                void saveYamatoV3State(item, ticked.state).then(() => {
                    if (ticked.expired) {
                        globalThis.ui?.notifications?.info?.(
                            `${item.name}: duração da Liberação encerrada retorno automático ao Estágio I.`
                        );
                    }
                });
            }
        }
    });
}

const abilityDamageActions = TIPOS_ACAO.filter(({ key, damage }) => damage && key !== 'epica');
const MANUAL_ABILITIES_KEY = 'arma_especial_habilidades_json';

function hasAbilityDamage(damage = {}) {
    return Boolean(damage.dado || Number(damage.fixo ?? 0) !== 0 || damage.attrs?.length || damage.tiposDano?.length);
}

function abilityDamageEntry(raw = {}) {
    const entry = normalizePresetEntry(raw);
    if (!entry?.tiposDano.length || !(entry.dado || entry.fixo || entry.attrs.length) ||
        !Number.isFinite(Number(raw.fixo ?? 0))) return null;
    const attrs = Object.fromEntries(ATTRIBUTES.map(({ key }) => [key, 1]));
    return isValidDamageFormula(buildEntryFormula(entry.dado, entry.fixo, entry.attrs, attrs)) ? entry : null;
}

function manualAbilityErrors(values, registered) {
    const { nome, efeito, tiposDano } = values;
    const hasDamage = hasAbilityDamage(values);
    const required = registered || nome || efeito || hasDamage;
    return {
        nome: required && !nome ? 'Informe o nome.' : nome.length > 70 ? 'Use até 70 caracteres no nome.' : '',
        efeito: required && !efeito ? 'Descreva o efeito.' : efeito.length > 1500 ? 'Use até 1500 caracteres no efeito.' : '',
        tipo: hasDamage && !tiposDano.length ? 'Escolha o tipo de dano.' : '',
        dado: hasDamage && tiposDano.length && !abilityDamageEntry(values)
            ? 'Informe uma fórmula, um valor fixo ou um atributo de dano válido.' : '',
    };
}

function renderManualAbilityFields(index, { nome = '', efeito = '', dano } = {}, registered = false) {
    const select = (name, selected, choices, emptyLabel) => `<select name="${name}">
        <option value="">${emptyLabel}</option>
        ${choices.map(({ key, label }) => `<option value="${key}"${selected === key ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}
    </select>`;
    return `<div class="na-form-grid na-manual-ability-fields">
        <div class="na-manual-ability-description">
            <label>Nome <input name="nome${index}" maxlength="70" value="${escapeHtml(nome)}"></label>
            <label>Efeito e regras de uso <textarea name="efeito${index}" rows="6" maxlength="1500">${escapeHtml(efeito)}</textarea></label>
        </div>
        <fieldset class="na-manual-ability-damage">
            <legend>Dano</legend>
            <div class="na-form-grid">
                <label>Fórmula de dano <input name="dado${index}" maxlength="80" value="${escapeHtml(dano?.dado)}" placeholder="Ex.: 2d6"></label>
                <label>Dano fixo <input name="fixo${index}" type="number" step="any" value="${escapeHtml(dano?.fixo || '')}"></label>
                <div class="na-form-classification">
                    <label>Atributo ${select(`atributo${index}`, dano?.attrs?.[0], ATTRIBUTES, 'Nenhum')}</label>
                    <label>Tipo de dano ${select(`tipo${index}`, dano?.tiposDano?.[0], TIPOS_DANO, 'Escolher tipo')}</label>
                    <label>Ação ${select(`acao${index}`, dano?.tipoAcao ?? 'ataque', abilityDamageActions, 'Sem ação')}</label>
                </div>
                ${registered && abilityDamageEntry(dano) ? `<button type="button" data-na-ability-damage="${index}" aria-label="Rolar dano de ${escapeHtml(nome)}">Rolar dano</button>` : ''}
            </div>
        </fieldset>
    </div>`;
}

async function promptManualWeaponAbilities(itemName, { editable, references, manuals }) {
    const fieldValue = (form, field) => form.elements[field]?.value.trim() ?? '';
    const read = form => Array.from({ length: manuals.length + 1 }, (_, index) => ({
        nome: fieldValue(form, `nome${index}`),
        efeito: fieldValue(form, `efeito${index}`),
        dado: fieldValue(form, `dado${index}`),
        fixo: fieldValue(form, `fixo${index}`),
        attrs: [fieldValue(form, `atributo${index}`)].filter(Boolean),
        tiposDano: [fieldValue(form, `tipo${index}`)].filter(Boolean),
        tipoAcao: fieldValue(form, `acao${index}`),
    }));
    let damageIndex = null;
    const result = await foundry.applications.api.DialogV2.wait({
        classes: ['na-form-creator-window', 'na-form-creator-editor'],
        window: { title: 'Habilidades da Arma Especial', resizable: true },
        position: { width: 1000 },
        modal: true,
        rejectClose: false,
        content: `<div class="na-form-creator">
            <section aria-label="Habilidades registradas">
                <header><h3>Habilidades registradas</h3><p>${escapeHtml(itemName)}</p></header>
                ${references.map(entry => `<article><h4>${escapeHtml(entry.nome)}</h4>
                    <p>${escapeHtml([entry.tipo, entry.alvo, entry.efeito ?? entry.efeitos ?? entry.base, entry.observacao]
                        .filter(Boolean).flat().join('\n')).replaceAll('\n', '<br>')}</p></article>`).join('')}
                ${editable ? manuals.map(([, entry], index) => renderManualAbilityFields(index, entry, true)).join('') : ''}
                ${!references.length && !(editable && manuals.length) ? '<p>Nenhuma habilidade cadastrada.</p>' : ''}
            </section>
            ${editable ? `<section aria-label="Nova habilidade">
                <header><h3>Nova habilidade</h3><p>Preencha o dano se a habilidade for ofensiva.</p></header>
                ${renderManualAbilityFields(manuals.length)}
            </section>` : ''}
        </div>`,
        render: (_event, dialog) => {
            if (!editable) return;
            const form = dialog.element.querySelector('form');
            const initialValues = JSON.stringify(read(form));
            for (const button of dialog.element.querySelectorAll('[data-na-ability-damage]')) {
                button.addEventListener('click', () => {
                    if (damageIndex !== null) return;
                    if (JSON.stringify(read(form)) !== initialValues) {
                        ui.notifications?.warn?.('Salve as alterações das habilidades antes de rolar o dano.');
                        return;
                    }
                    damageIndex = Number(button.dataset.naAbilityDamage);
                    void dialog.close();
                });
            }
            const validate = (event) => {
                if (event.type === 'click' && !event.target.closest('button[data-action="salvar"]')) return;
                for (const [index, values] of read(form).entries()) {
                    const errors = manualAbilityErrors(values, index < manuals.length);
                    for (const [field, message] of Object.entries(errors)) {
                        form.elements[`${field}${index}`].setCustomValidity(message);
                    }
                }
                if (form.reportValidity()) return;
                event.preventDefault();
                event.stopImmediatePropagation();
            };
            form.addEventListener('click', validate, { capture: true });
            form.addEventListener('submit', validate, { capture: true });
            form.addEventListener('input', () => {
                for (const field of form.querySelectorAll(':invalid')) {
                    if (field.validity?.customError) field.setCustomValidity('');
                }
            });
        },
        buttons: [
            ...(editable ? [{ action: 'salvar', label: 'Salvar habilidades', default: true,
                callback: (_event, button) => read(button.form) }] : []),
            { action: 'cancelar', label: editable ? 'Cancelar' : 'Fechar', type: 'button', callback: () => false },
        ],
    });
    return { result, damageIndex };
}

async function rollManualAbilityDamage(item, ability, options) {
    const damage = abilityDamageEntry(ability?.dano);
    if (!damage) return ui.notifications?.warn?.('O dano desta habilidade está inválido.');
    const actor = await resolveBearer(item, options);
    if (!actor || !(actor.isOwner || game.user?.isGM))
        return ui.notifications?.warn?.('Selecione o portador da arma em uma ficha que você possa controlar.');
    const { rollDamage } = await import('./damage-service.mjs');
    return rollDamage({ actor, nome: ability.nome, entradas: [damage], weaponItem: item,
        weaponLabel: item.name, promptHealOrDamage: true });
}

async function saveManualWeaponAbilities(item, values, { stored, manuals }) {
    if (values.length !== manuals.length + 1 || values.some((row, index) =>
        Object.values(manualAbilityErrors(row, index < manuals.length)).some(Boolean)))
        return ui.notifications?.warn?.('Confira o nome, o efeito e os dados de dano da habilidade.');
    const updated = structuredClone(stored ?? {});
    const mergeAbility = (entry, values) => {
        const merged = { ...entry, nome: values.nome, efeito: values.efeito };
        const damage = abilityDamageEntry(values);
        if (damage) merged.dano = damage;
        else delete merged.dano;
        return merged;
    };
    for (const [index, [id, entry]] of manuals.entries()) updated[id] = mergeAbility(entry, values[index]);
    const added = mergeAbility({ manual: true }, values.at(-1));
    if (added.nome) {
        if (Array.isArray(updated)) updated.push(added);
        else updated[`custom_${foundry.utils.randomID()}`] = added;
    }
    const serialized = JSON.stringify(updated);
    if (serialized === JSON.stringify(stored ?? {})) return null;
    await item.update({ [`system.props.${MANUAL_ABILITIES_KEY}`]: serialized }, { naCsbAutomation: true, naSpecialWeapon: true });
    ui.notifications?.info?.('Habilidades salvas.');
    return { ok: true };
}

async function openManualWeaponAbilities(item, options) {
    const raw = item.system?.props?.[MANUAL_ABILITIES_KEY];
    const before = JSON.stringify(raw);
    const stored = structured(raw, null);
    if (!stored && !emptyRuntimeValue(raw))
        return ui.notifications?.warn?.('Os dados anteriores de habilidades estão inválidos.');
    const canEdit = () => !item.pack && typeof item.update === 'function' && (item.isOwner || game.user?.isGM);
    const editable = canEdit();
    const official = await canonicalSpecialWeapon(item).catch(() => null);
    const catalog = structured(official?.system?.props?.[MANUAL_ABILITIES_KEY]);
    const references = Object.values({ ...catalog, ...stored }).filter(entry => entry?.nome && (!editable || entry.manual !== true));
    const manuals = Object.entries(stored ?? {}).filter(([, entry]) => entry?.manual === true);
    const { result, damageIndex } = await promptManualWeaponAbilities(item.name, { editable, references, manuals });
    if (damageIndex === null && (!editable || !Array.isArray(result))) return null;
    if (!canEdit() || JSON.stringify(item.system?.props?.[MANUAL_ABILITIES_KEY]) !== before) {
        const action = damageIndex === null ? 'salvar' : 'rolar o dano';
        return ui.notifications?.warn?.(`A arma mudou. Reabra as habilidades antes de ${action}.`);
    }
    if (damageIndex !== null) return rollManualAbilityDamage(item, manuals[damageIndex]?.[1], options);
    return saveManualWeaponAbilities(item, result, { stored, manuals });
}

export async function openSpecialWeaponAbilities(options = {}) {
    const item = await resolveSpecialItem(options);
    if (!item) return ui.notifications?.warn?.('Arma especial não encontrada.');
    const isYamato = isYamatoWeapon(item);
    const name = String(item.system?.props?.arma_nome ?? item.name ?? '');
    if (!isYamato && name !== YAMATO_NAME) {
        if (itemSheetKind(item) !== 'especial') return ui.notifications?.warn?.('Arma especial não encontrada.');
        return openManualWeaponAbilities(item, options);
    }
    const actor = await resolveBearer(item, options);
    if (!actor)
        return ui.notifications?.warn?.(
            'A arma precisa estar vinculada a um Actor para usar habilidades.'
        );

    const hydration = await hydrateSpecialWeaponItem(item);
    const localProps = item.system?.props ?? {};
    if (isYamato) {
        return openYamatoV3Console({ ...options, item, actor });
    }

    const canonicalProps = hydration.canonical?.system?.props ?? {};
    const rank = slayerWeaponRank(actor.system?.props ?? {});
    const side = currentYamatoSide(localProps);
    const state = String(localProps.arma_especial_estado_atual ?? 'Selada');
    const marks = Math.max(0, Math.trunc(Number(localProps.arma_marcas_demonio) || 0));
    const basal =
        structured(canonicalProps.arma_especial_habilidades_json, null) ??
        canonicalProps.arma_habilidades_basais_despertar ??
        {};
    const rankEffects =
        structured(canonicalProps.arma_especial_rank_effects_json, null) ??
        canonicalProps.arma_efeitos_por_rank ??
        {};
    const forseti =
        basal.forseti ?? canonicalProps.arma_habilidades_basais_despertar?.forseti ?? {};
    const orochi = basal.orochi ?? canonicalProps.arma_habilidades_basais_despertar?.orochi ?? {};
    const corte = rankEffects.B ?? canonicalProps.arma_efeitos_por_rank?.B ?? {};

    const content = `
        <div class="na-csb-automation">
            <p><strong>${YAMATO_NAME}</strong></p>
            <p>Rank: <strong>${rank || '—'}</strong> · Estado: <strong>${state}</strong> · Lado: <strong>${side || 'não definido'}</strong> · Marcas: <strong>${marks}</strong></p>
            <hr>
            <p><strong>${forseti.nome || 'Veredito Entre Cortes'}</strong><br>${forseti.efeito || 'Próximo ataque: +2 no acerto e alcance dimensional de 12m.'}</p>
            <p><strong>${orochi.nome || 'Oito Gargantas'}</strong><br>${orochi.efeito || 'Próximo ataque recebe Dano Bônus de Orochi e aplica Sangramento 2.'}</p>
            <p><strong>${corte.nome || 'Corte do Julgamento'}</strong> Rank B+<br>${corte.base || 'Ataque dimensional a 12m usando o dano atual da Yamato.'}</p>
        </div>`;

    const selected = await foundry.applications.api.DialogV2.wait({
        window: { title: 'Yamato Habilidades' },
        content,
        modal: true,
        rejectClose: false,
        buttons: [
            abilityButton('yamato.veredito', 'Veredito Entre Cortes'),
            abilityButton('yamato.oito_gargantas', 'Oito Gargantas'),
            abilityButton('yamato.corte_julgamento', 'Corte do Julgamento [Rank B+]'),
            { action: 'close', label: 'Fechar', callback: () => null },
        ],
    });
    if (!selected) return null;
    return useSpecialWeaponAbility({ ...options, item, actor, abilityId: selected });
}

export function specialWeaponPendingForAttack(actor, item) {
    const pending = actor?.getFlag?.(MODULE_ID, SPECIAL_WEAPON_PENDING_FLAG);
    if (!pending || pending.weaponId !== item?.id || !pendingIsCurrent(pending)) return null;
    return pending;
}

export async function clearSpecialWeaponPending(actor, pending = null) {
    if (!actor?.unsetFlag) return;
    const current = actor.getFlag?.(MODULE_ID, SPECIAL_WEAPON_PENDING_FLAG);
    if (!current) return;
    if (pending?.token && current.token !== pending.token) return;
    await actor.unsetFlag(MODULE_ID, SPECIAL_WEAPON_PENDING_FLAG);
}

export async function applySpecialWeaponHitEffects({ actor, item, pending } = {}) {
    if (!pending || pending.weaponId !== item?.id) return;
    const bleed = Math.max(0, Math.trunc(Number(pending.bleedAmount) || 0));
    if (!bleed) return;

    const targets = [...(game.user?.targets ?? [])].map((token) => token.actor).filter(Boolean);
    if (targets.length === 0) {
        ui.notifications?.warn?.(
            `${pending.label || item.name}: acerto confirmado, mas nenhum alvo está marcado para receber Sangramento.`
        );
        return;
    }
    if (targets.length > 1)
        ui.notifications?.warn?.(
            `${pending.label || item.name}: habilidade de alvo único; Sangramento aplicado somente em ${targets[0].name}.`
        );

    await applyStackingBreathingStatus(targets[0], 'sangramento', {
        damageFormula: String(bleed),
        remainingTurns: Math.max(1, Math.trunc(Number(pending.bleedTurns) || 1)),
        sourceName: `${item.name} · ${pending.label || 'Habilidade'}`,
        tick: 'start',
        stacks: 1,
    });
}

export async function rollSpecialWeaponItem(options = {}) {
    const item = await resolveSpecialItem(options);
    if (!item) return ui.notifications?.warn?.('Item de arma não encontrado.');
    const actor = await resolveBearer(item, options);
    if (!actor)
        return ui.notifications?.warn?.(
            'A arma precisa estar vinculada a um Caçador para calcular o ataque.'
        );

    const pending = specialWeaponPendingForAttack(actor, item);
    if (!pending) {
        const stale = actor.getFlag?.(MODULE_ID, SPECIAL_WEAPON_PENDING_FLAG);
        if (stale?.weaponId === item.id && !pendingIsCurrent(stale))
            await clearSpecialWeaponPending(actor, stale);
        const { rollWeaponItem } = await import('./damage-service.mjs');
        return rollWeaponItem({ ...options, item, actor, startWithHit: true });
    }

    const { rollHit } = await import('./hit-service.mjs');
    const result = await rollHit({
        actor,
        requiredWeaponId: item.id,
        requiredWeaponProfileIndex: Number.isInteger(pending.requiredWeaponProfileIndex)
            ? pending.requiredWeaponProfileIndex
            : undefined,
        forceActionType: pending.forceActionType || undefined,
        bonus: Number(pending.hitBonus) || 0,
        advantage: pending.advantage === true,
        criticalThreshold: Number.isFinite(Number(pending.criticalThreshold))
            ? Number(pending.criticalThreshold)
            : undefined,
        autoDamage: true,
    });

    if (result?.attempts?.length && pending.deferWound === true && Number(pending.woundCost) > 0)
        await payWound(actor, pending.woundCost);

    if (result?.attempts?.length && result.hits < 1)
        await clearSpecialWeaponPending(actor, pending);

    return result;
}

export async function useSpecialWeaponAbility(options = {}) {
    const item = await resolveSpecialItem(options);
    if (!item) return ui.notifications?.warn?.('Arma especial não encontrada.');
    const actor = await resolveBearer(item, options);
    if (!actor)
        return ui.notifications?.warn?.(
            'A arma precisa estar vinculada a um Actor para usar habilidades.'
        );

    await hydrateSpecialWeaponItem(item);
    const props = item.system?.props ?? {};
    const name = String(props.arma_nome ?? item.name ?? '');
    const abilityId = String(options.abilityId ?? '');

    if (name !== YAMATO_NAME)
        return ui.notifications?.warn?.('Esta habilidade ainda não possui runtime implementado.');

    if (!isSpecialWeaponAwakened(props))
        return ui.notifications?.warn?.(
            `${props.arma_nome ?? item.name ?? 'A arma'} está Selada. Realize a Cerimônia e retire a arma do selamento antes de usar efeitos da Entidade ou do Demônio.`
        );

    const side = currentYamatoSide(item.system?.props ?? {});

    if (!side)
        return ui.notifications?.warn?.(
            'A Yamato não possui lado ativo válido. Conclua a Cerimônia e realize o despertar.'
        );
    const marks = Math.max(0, Math.trunc(Number(item.system?.props?.arma_marcas_demonio) || 0));
    const orochi = yamatoOrochiBonusState(marks);

    if (abilityId === 'yamato.veredito') {
        if (side !== 'forseti')
            return ui.notifications?.warn?.('Veredito Entre Cortes exige Forseti como lado ativo.');
        const action = await consumeSlayerActions(actor, ['especial'], { update: false });
        if (!action.ok) return ui.notifications?.warn?.(action.reason);
        const profileIndex = await yamatoDimensionalProfileIndex(item, actor);
        const pending = newPending(item, {
            source: 'yamato.veredito',
            label: 'Veredito Entre Cortes',
            hitBonus: 2,
            range: 12,
            requiredWeaponProfileIndex: profileIndex >= 0 ? profileIndex : undefined,
        });
        await storePending(actor, pending, action.patch);
        ui.notifications?.info?.(
            'Veredito Entre Cortes preparado: próximo ataque da Yamato neste turno recebe +2 no acerto e alcance de 12m.'
        );
        return pending;
    }

    if (abilityId === 'yamato.oito_gargantas') {
        if (side !== 'orochi')
            return ui.notifications?.warn?.(
                'Oito Gargantas exige Yamata no Orochi como lado ativo.'
            );
        const action = await consumeSlayerActions(actor, ['especial'], { update: false });
        if (!action.ok) return ui.notifications?.warn?.(action.reason);
        const pending = newPending(item, {
            source: 'yamato.oito_gargantas',
            label: 'Oito Gargantas',
            damageBonus: orochi.bonus,
            bleedAmount: 2,
            bleedTurns: 1,
            woundCost: orochi.wound,
        });
        const currentWound = Math.max(
            0,
            Math.trunc(Number(actor.system?.props?.pdv_slayer_dano_ferida) || 0)
        );
        const extraPatch =
            orochi.wound > 0
                ? {
                      ...action.patch,
                      'system.props.pdv_slayer_dano_ferida': currentWound + orochi.wound,
                  }
                : action.patch;
        await storePending(actor, pending, extraPatch);
        ui.notifications?.info?.(
            `Oito Gargantas preparado: +${orochi.bonus} dano no próximo ataque; Sangramento 2 por 1 turno${orochi.wound ? `; custo ${orochi.wound} Ferida` : ''}.`
        );
        return pending;
    }

    if (abilityId === 'yamato.corte_julgamento') {
        const rank = slayerWeaponRank(actor.system?.props ?? {});
        if (!rankAtLeast(rank, 'B'))
            return ui.notifications?.warn?.(
                `Corte do Julgamento exige Rank B. Rank atual: ${rank || 'abaixo de D'}.`
            );

        const profileIndex = await yamatoDimensionalProfileIndex(item, actor);
        if (profileIndex < 0)
            return ui.notifications?.warn?.(
                'Perfil Corte Dimensional não foi encontrado na Yamato.'
            );

        const iai = normalizeText(item.system?.props?.arma_especial_forma_atual).includes('iai');
        const pending = newPending(item, {
            source: 'yamato.corte_julgamento',
            label: 'Corte do Julgamento',
            hitBonus: side === 'forseti' ? 1 : 0,
            damageBonus: side === 'orochi' ? orochi.bonus : 0,
            bleedAmount: iai ? 2 : 0,
            bleedTurns: 1,
            woundCost: side === 'orochi' ? orochi.wound : 0,
            deferWound: side === 'orochi' && orochi.wound > 0,
            range: 12,
            requiredWeaponProfileIndex: profileIndex,
            forceActionType: 'ataque',
        });
        await storePending(actor, pending);
        return rollSpecialWeaponItem({ item, actor });
    }

    return ui.notifications?.warn?.(`Habilidade desconhecida: ${abilityId}`);
}

// =============================================================================
// YAMATO v3.0 (KAIREN) DESBLOQUEIO AUTOMÁTICO E EXECUÇÃO
// =============================================================================

function turnStampKey() {
    if (!globalThis.game?.combat?.id) return '';
    return `${globalThis.game.combat.id}:${globalThis.game.combat.round ?? 0}:${globalThis.game.combat.turn ?? 0}`;
}

export function getYamatoV3State(item) {
    if (!item) return parseYamatoV3State(null);
    const flag =
        item.getFlag?.(MODULE_ID, YAMATO_V3_FLAG) ?? item.flags?.[MODULE_ID]?.[YAMATO_V3_FLAG];
    if (flag && typeof flag === 'object') return parseYamatoV3State(flag);
    const prop = item.system?.props?.[YAMATO_V3_PROP_KEY];
    if (prop) return parseYamatoV3State(prop);
    const rawState = normalizeText(item.system?.props?.arma_especial_estado_atual);
    if (rawState.includes('verdadeir')) return parseYamatoV3State({ stage: 3, pacted: true });
    if (rawState.includes('primeiro') || rawState.includes('pacto')) {
        return parseYamatoV3State({ stage: rawState.includes('primeiro') ? 2 : 1, pacted: true });
    }
    return parseYamatoV3State(null);
}

export async function saveYamatoV3State(item, rawState) {
    const state = parseYamatoV3State(rawState);
    const serialized = JSON.stringify(state);
    if (item?.setFlag) {
        await item.setFlag(MODULE_ID, YAMATO_V3_FLAG, state);
    }
    const stageEstado =
        state.stage === 0
            ? 'Selada'
            : state.stage === 1
              ? 'Pacto Inicial'
              : state.stage === 2
                ? 'Primeiro Despertar'
                : 'Despertar Verdadeiro';
    const stageForma = YAMATO_V3_STAGE_NAMES[state.stage] ?? YAMATO_V3_STAGE_NAMES[0];
    if (item?.update) {
        await item.update(
            {
                [`system.props.${YAMATO_V3_PROP_KEY}`]: serialized,
                'system.props.arma_especial_estado_atual': stageEstado,
                'system.props.arma_especial_forma_atual': stageForma,
                'system.props.arma_marcas_demonio': state.cisao,
            },
            { naCsbAutomation: true, naSpecialWeapon: true }
        );
    }
    return state;
}

function actorFdv(actor) {
    return (
        Number(resolveSheetAttribute(actor, 'FDV') ?? actor?.system?.props?.fdv_display ?? 0) || 0
    );
}

function fdvBonusTerm(fdv) {
    return fdv >= 0 ? `+ ${fdv}` : `- ${Math.abs(fdv)}`;
}

async function rollD20Formula(formula, flavor, actor) {
    const rollInstance =
        typeof globalThis.Roll?.create === 'function'
            ? globalThis.Roll.create(formula)
            : new globalThis.Roll(formula);
    const roll = await rollInstance.evaluate();
    await roll.toMessage?.({
        flavor,
        speaker: globalThis.ChatMessage?.getSpeaker?.({ actor }),
    });
    return roll;
}

function currentCombatStamp(state) {
    const combatId = String(globalThis.game?.combat?.id ?? '');
    if (!combatId || state.combat.combatId === combatId) return state;
    return {
        ...state,
        zanshinGuard: false,
        justFrameWindow: false,
        reflexoArmed: false,
        estrelaPrepared: false,
        shoshinBlades: 0,
        combat: {
            ...parseYamatoV3State(null).combat,
            combatId,
        },
    };
}

export async function executeYamatoV3Ability({
    item,
    actor,
    abilityId,
    targetName = '',
    extra = {},
} = {}) {
    if (!item || !actor) return { ok: false, reason: 'Item ou Actor inválido para a Yamato v3.0.' };
    if (!actor.isOwner && !globalThis.game?.user?.isGM) {
        return { ok: false, reason: 'Você não tem permissão para agir com esta ficha.' };
    }

    const rank = slayerWeaponRank(actor.system?.props ?? {}) || 'D';
    let state = currentCombatStamp(getYamatoV3State(item));
    const turnKey = turnStampKey();
    const fdv = actorFdv(actor);

    // Ações de controle de Estágio e Meta-Pacto
    if (abilityId === 'yamato.v3.stage') {
        const targetStage = Math.min(3, Math.max(0, Math.trunc(Number(extra.stage) || 0)));
        if (targetStage === 0) {
            state = { ...state, stage: 0, stageRoundsLeft: 0 };
            return { ok: true, state: await saveYamatoV3State(item, state) };
        }
        if (targetStage === 1) {
            state = { ...state, stage: 1, pacted: true, stageRoundsLeft: 0 };
            return { ok: true, state: await saveYamatoV3State(item, state) };
        }
        const combatId = String(globalThis.game?.combat?.id ?? '');
        const check = yamatoStageActivationCheck(state, targetStage, rank, combatId);
        if (!check.ok) {
            globalThis.ui?.notifications?.warn?.(check.reason);
            return check;
        }
        if (targetStage === 3) {
            const action = await consumeSlayerActions(actor, ['completa'], { update: false });
            if (!action.ok && globalThis.game?.combat?.started) {
                globalThis.ui?.notifications?.warn?.(action.reason);
                return action;
            }
            if (action.ok && Object.keys(action.patch ?? {}).length > 0 && actor.update) {
                await actor.update(action.patch, { naCsbAutomation: true, naSpecialWeapon: true });
            }
        } else if (targetStage === 2) {
            const action = await consumeSlayerActions(actor, ['especial'], { update: false });
            if (!action.ok && globalThis.game?.combat?.started) {
                globalThis.ui?.notifications?.warn?.(action.reason);
                return action;
            }
            if (action.ok && Object.keys(action.patch ?? {}).length > 0 && actor.update) {
                await actor.update(action.patch, { naCsbAutomation: true, naSpecialWeapon: true });
            }
        }

        state = {
            ...state,
            stage: targetStage,
            pacted: true,
            stageRoundsLeft: check.rounds,
            lastTickKey: `${combatId}:${globalThis.game?.combat?.round ?? 0}`,
            combat: {
                ...state.combat,
                combatId,
                dtUsed: state.combat.dtUsed || targetStage === 2,
                sdtUsed: state.combat.sdtUsed || targetStage === 3,
            },
        };
        await saveYamatoV3State(item, state);
        await globalThis.ChatMessage?.create?.({
            speaker: globalThis.ChatMessage.getSpeaker({ actor }),
            content: `<div class="na-csb-automation na-dual-soul-chat"><h3>${escapeHtml(item.name)} ${escapeHtml(YAMATO_V3_STAGE_NAMES[targetStage])}</h3><p>Capacidade <strong>${escapeHtml(state.capacity)}</strong> · Duração: <strong>${check.rounds} rodadas</strong> (0 PDR).</p></div>`,
        });
        return { ok: true, state };
    }

    if (abilityId === 'yamato.v3.ruptura') {
        const grau = Math.min(3, Math.max(1, Math.trunc(Number(extra.grau) || 1)));
        if (state.combat.combatId && state.combat.rupturaUsed) {
            const reason = 'Ruptura Temporária já foi tentada neste combate (1/combate).';
            globalThis.ui?.notifications?.warn?.(reason);
            return { ok: false, reason };
        }
        const roll = await rollD20Formula(
            `1d20 ${fdvBonusTerm(fdv)}`,
            `<strong>Yamato Ruptura Temporária (Grau ${grau} vs CD ${YAMATO_V3_CD})</strong>`,
            actor
        );
        const total = Number(roll?.total ?? 0);
        const success = total >= YAMATO_V3_CD;
        const cisaoGain = success ? 0 : grau === 3 ? 2 : 1;
        state = {
            ...state,
            cisao: state.cisao + cisaoGain,
            combat: { ...state.combat, rupturaUsed: true },
        };
        await saveYamatoV3State(item, state);
        await globalThis.ChatMessage?.create?.({
            speaker: globalThis.ChatMessage.getSpeaker({ actor }),
            content: `<div class="na-csb-automation na-dual-soul-chat"><h3>Ruptura Temporária Grau ${grau}</h3><p>Resultado: <strong>${total}</strong> vs CD <strong>${YAMATO_V3_CD}</strong> → <strong>${success ? 'SUCESSO' : `FALHA (+${cisaoGain} Cisão, sem Possessão automática)`}</strong>.</p></div>`,
        });
        return { ok: true, success, total, state };
    }

    if (abilityId === 'yamato.v3.disputa') {
        const alliesCount = Math.min(3, Math.max(0, Math.trunc(Number(extra.allies) || 0)));
        const allyBonus = alliesCount * 2;
        const penalty = yamatoCisaoPenalty(state.cisao);
        const kairenMod = yamatoKairenDisputeMod(rank);
        const bearerRoll = await rollD20Formula(
            `1d20 ${fdvBonusTerm(fdv + penalty + allyBonus)}`,
            `<strong>Disputa de Vontades ${escapeHtml(actor.name)}</strong>`,
            actor
        );
        const kairenRoll = await rollD20Formula(
            `1d20 ${fdvBonusTerm(kairenMod)}`,
            `<strong>Disputa de Vontades Kairen (Rank ${rank})</strong>`,
            actor
        );
        const bearerTotal = Number(bearerRoll?.total ?? 0);
        const kairenTotal = Number(kairenRoll?.total ?? 0);
        const winner = bearerTotal >= kairenTotal ? 'portador' : 'kairen';
        if (winner === 'kairen') {
            state = {
                ...state,
                possessionPhase: Math.min(3, state.possessionPhase + 1),
            };
            await saveYamatoV3State(item, state);
        }
        await globalThis.ChatMessage?.create?.({
            speaker: globalThis.ChatMessage.getSpeaker({ actor }),
            content: `<div class="na-csb-automation na-dual-soul-chat"><h3>Disputa de Vontades Kairen</h3><p>${escapeHtml(actor.name)}: <strong>${bearerTotal}</strong> (FDV ${fdv}, Cisão ${penalty}, Aliados +${allyBonus}) vs Kairen: <strong>${kairenTotal}</strong> (+${kairenMod})</p><p><strong>${winner === 'portador' ? 'Portador manteve controle (empate favorece o portador).' : `Kairen venceu Fase de Possessão: ${YAMATO_V3_POSSESSION_PHASES[state.possessionPhase].label}.`}</strong></p></div>`,
        });
        return { ok: true, winner, bearerTotal, kairenTotal, state };
    }

    // Habilidades da tabela YAMATO_V3_ABILITIES
    const list = evaluateYamatoAbilities(state, rank, turnKey);
    const entry = list.find((a) => a.id === abilityId);
    if (!entry) return { ok: false, reason: `Habilidade Yamato desconhecida: ${abilityId}` };
    if (!entry.unlocked || !entry.canActivate) {
        const reason = entry.lockReason || `${entry.name} não está disponível agora.`;
        globalThis.ui?.notifications?.warn?.(reason);
        return { ok: false, reason };
    }

    if (abilityId === 'postura_iai') {
        const nextIai = !state.iaiActive;
        state = { ...state, iaiActive: nextIai };
        await saveYamatoV3State(item, state);
        if (nextIai) {
            const pending = newPending(item, {
                source: 'yamato.v3.postura_iai',
                label: 'Postura Iai',
                advantage: true,
                criticalThreshold: 16,
            });
            await storePending(actor, pending);
        } else {
            await clearSpecialWeaponPending(actor);
        }
        globalThis.ui?.notifications?.info?.(
            nextIai
                ? 'Postura Iai ativada: próximo ataque físico com Vantagem e Crítico 16 Natural.'
                : 'Postura Iai encerrada.'
        );
        return { ok: true, state };
    }

    if (abilityId === 'kireme') {
        await globalThis.ChatMessage?.create?.({
            speaker: globalThis.ChatMessage.getSpeaker({ actor }),
            content: `<div class="na-csb-automation na-dual-soul-chat"><h3>Kireme Leitura da Costura</h3><p>${escapeHtml(actor.name)} pronuncia <em>“Kairen”</em> e lê as costuras observáveis da cena${targetName ? ` em <strong>${escapeHtml(targetName)}</strong>` : ''}.</p></div>`,
        });
        return { ok: true, state };
    }

    if (abilityId === 'linha_lida') {
        const label = String(targetName || 'Alvo marcado').trim();
        const limit = yamatoMaxLinhasLidas(state.stage);
        const existing = state.linhalidas.filter((v) => v !== label);
        const updated = [...existing, label].slice(-Math.max(1, limit));
        state = { ...state, linhalidas: updated };
        await saveYamatoV3State(item, state);
        return { ok: true, state };
    }

    if (abilityId === 'a_linha_esta_aqui') {
        state = { ...state, cisao: state.cisao + 1 };
        await saveYamatoV3State(item, state);
        await globalThis.ChatMessage?.create?.({
            speaker: globalThis.ChatMessage.getSpeaker({ actor }),
            content: `<div class="na-csb-automation na-dual-soul-chat"><h3>A Linha Está Aqui</h3><p>+1 Cisão (total: <strong>${state.cisao}</strong>). Refaça o teste de ataque completo contra Linha Lida.</p></div>`,
        });
        return { ok: true, state };
    }

    if (abilityId === 'shoshin_invocar') {
        state = {
            ...state,
            shoshinBlades: 3,
            combat: { ...state.combat, shoshinUsed: true },
        };
        await saveYamatoV3State(item, state);
        await globalThis.ChatMessage?.create?.({
            speaker: globalThis.ChatMessage.getSpeaker({ actor }),
            content: `<div class="na-csb-automation na-dual-soul-chat"><h3>Shoshin: Lâminas Convocadas</h3><p>3 lâminas espectrais orbitam ${escapeHtml(actor.name)} até o fim da Liberação.</p></div>`,
        });
        return { ok: true, state };
    }

    if (abilityId === 'guarda_zanshin') {
        state = { ...state, zanshinGuard: true };
        await saveYamatoV3State(item, state);
        return { ok: true, state };
    }

    if (abilityId === 'mushin') {
        const pending = newPending(item, {
            source: 'yamato.v3.mushin',
            label: 'Mushin: Corte de Espírito',
            hitBonus: 2,
            advantage: state.iaiActive,
            criticalThreshold: state.iaiActive ? 16 : undefined,
        });
        await storePending(actor, pending);
        return { ok: true, pending, state };
    }

    if (abilityId === 'reflexo_cisao') {
        const dice = yamatoRankDiceFormula(rank, 1);
        const pending = newPending(item, {
            source: 'yamato.v3.reflexo_cisao',
            label: 'Reflexo da Cisão',
            extraDamageDice: dice,
            advantage: state.iaiActive,
            criticalThreshold: state.iaiActive ? 16 : undefined,
        });
        state = {
            ...state,
            reflexoArmed: true,
            combat: { ...state.combat, reflexoUsed: true },
        };
        await storePending(actor, pending);
        await saveYamatoV3State(item, state);
        return { ok: true, pending, state };
    }

    if (abilityId === 'hakai_estrela_preparar') {
        state = {
            ...state,
            estrelaPrepared: true,
            combat: { ...state.combat, estrelaRuinaUsed: true },
        };
        await saveYamatoV3State(item, state);
        await globalThis.ChatMessage?.create?.({
            speaker: globalThis.ChatMessage.getSpeaker({ actor }),
            content: `<div class="na-csb-automation na-dual-soul-chat"><h3>Hakai: Estrela da Ruína (Preparada)</h3><p>Concentração mantida pronta para liberação como Ação Completa no próximo turno próprio.</p></div>`,
        });
        return { ok: true, state };
    }

    if (entry.kind === 'demon') {
        const attackTotal =
            entry.attackType === 'fixed10'
                ? 10 + fdv
                : Number(
                      (
                          await rollD20Formula(
                              `1d20 ${fdvBonusTerm(fdv)}`,
                              `<strong>${escapeHtml(entry.name)} Acerto</strong>`,
                              actor
                          )
                      )?.total ?? 0
                  );

        const rankDice =
            entry.attackType === 'fixed10'
                ? ''
                : yamatoRankDiceFormula(rank, entry.damageMultiplier ?? 1);
        const extraFlat = abilityId === 'hakai_orbe' ? 2 : 0;
        const dmgFormula = rankDice
            ? `${fdv}${extraFlat ? ` + ${extraFlat}` : ''} + ${rankDice}`
            : `${fdv}`;
        const dmgRollInstance =
            typeof globalThis.Roll?.create === 'function'
                ? globalThis.Roll.create(dmgFormula)
                : new globalThis.Roll(dmgFormula);
        const dmgRoll = await dmgRollInstance.evaluate();
        await dmgRoll.toMessage?.({
            flavor: `<strong>${escapeHtml(entry.name)} Dano (${escapeHtml(dmgFormula)} Cortante sobrenatural${entry.ignoresRd ? `, ignora ${entry.ignoresRd} RD` : ''})</strong>`,
            speaker: globalThis.ChatMessage?.getSpeaker?.({ actor }),
        });

        const nextCombat = { ...state.combat };
        if (entry.limitKey) nextCombat[entry.limitKey] = true;
        if (abilityId === 'hakai_estrela_liberar') nextCombat.estrelaTurnKey = turnKey;
        const nextBlades =
            abilityId === 'shoshin_disparar'
                ? Math.max(0, state.shoshinBlades - 1)
                : state.shoshinBlades;
        state = {
            ...state,
            shoshinBlades: nextBlades,
            estrelaPrepared: abilityId === 'hakai_estrela_liberar' ? false : state.estrelaPrepared,
            cisao: state.cisao + (entry.cisaoCost ?? 0),
            combat: nextCombat,
        };
        await saveYamatoV3State(item, state);
        return {
            ok: true,
            attackTotal,
            damageTotal: Number(dmgRoll?.total ?? 0),
            damageFormula: dmgFormula,
            state,
        };
    }

    if (entry.kind === 'physical') {
        const existingPending = specialWeaponPendingForAttack(actor, item);
        const profileIndex = entry.dimensional
            ? await yamatoDimensionalProfileIndex(item, actor)
            : -1;
        const useIai = state.iaiActive && entry.id !== 'zanshin';
        const hitBonus =
            (Number(existingPending?.hitBonus) || 0) +
            (Number(entry.hitBonus) || 0) +
            (entry.id === 'corte_julgamento' && state.justFrameWindow ? 1 : 0);

        const pending = newPending(item, {
            source: `yamato.v3.${entry.id}`,
            label: entry.name,
            hitBonus,
            advantage: useIai || existingPending?.advantage === true,
            criticalThreshold: useIai ? 16 : existingPending?.criticalThreshold,
            extraDamageDice: existingPending?.extraDamageDice ?? '',
            requiredWeaponProfileIndex: profileIndex >= 0 ? profileIndex : undefined,
            forceActionType: entry.actionType || 'ataque',
        });

        const nextCombat = { ...state.combat };
        if (entry.limitKey) nextCombat[entry.limitKey] = true;
        if (entry.id === 'corte_do_mundo') nextCombat.corteMundoTurnKey = turnKey;
        state = {
            ...state,
            iaiActive: entry.id === 'rapid_slash' ? false : state.iaiActive,
            cisao: state.cisao + (entry.cisaoCost ?? 0),
            combat: nextCombat,
        };
        await storePending(actor, pending);
        await saveYamatoV3State(item, state);
        const rollResult = await rollSpecialWeaponItem({ item, actor });
        return { ok: true, state, rollResult };
    }

    return { ok: false, reason: `Tipo de habilidade não suportado: ${entry.id}` };
}

function yamatoV3DialogHtml(item, actor, state, rank) {
    const evaluated = evaluateYamatoAbilities(state, rank, turnStampKey());
    const stageName = YAMATO_V3_STAGE_NAMES[state.stage] ?? YAMATO_V3_STAGE_NAMES[0];
    const capInfo = YAMATO_V3_CAPACITIES[normalizeCapacity(state.capacity)];
    const capOptions = Object.values(YAMATO_V3_CAPACITIES)
        .map(
            (cap) =>
                `<option value="${cap.key}"${cap.key === state.capacity ? ' selected' : ''}>${escapeHtml(cap.label)} · ${escapeHtml(cap.fragment)}</option>`
        )
        .join('');

    const abilityCards = evaluated
        .map((ability) => {
            const stateClass = ability.unlocked
                ? ability.canActivate
                    ? 'is-ready'
                    : 'is-spent'
                : 'is-locked';
            const badge = ability.stage === 0 ? 'Física' : `Estágio ${ability.stage}`;
            const rankBadge = ability.minRank ? `Rank ${ability.minRank}+` : 'Livre';
            const button =
                ability.kind === 'passive'
                    ? `<span class="na-yamato-passive-tag">Passiva automática</span>`
                    : `<button type="button" class="na-yamato-use-btn" data-na-yamato-use="${escapeHtml(ability.id)}"${ability.canActivate ? '' : ' disabled'}>${ability.id === 'postura_iai' && state.iaiActive ? 'Desativar Iai' : 'Usar'}</button>`;
            return `
                <div class="na-yamato-card ${stateClass}">
                    <div class="na-yamato-card-head">
                        <strong>${escapeHtml(ability.name)}</strong>
                        <span>${badge} · ${rankBadge}</span>
                    </div>
                    <p>${escapeHtml(ability.summary)}</p>
                    <div class="na-yamato-card-foot">
                        <small>${escapeHtml(ability.action)}${ability.lockReason ? ` ${escapeHtml(ability.lockReason)}` : ''}</small>
                        ${button}
                    </div>
                </div>
            `;
        })
        .join('');

    return `
        <div class="na-csb-automation na-dual-soul-panel na-yamato-console">
            <header class="na-blood-ritual-header">
                <div class="na-blood-ritual-title-group">
                    <span class="na-dual-soul-kicker">Kairen · Cânone v3.0 · Dano travado 7 + FDV + ${escapeHtml(yamatoRankDiceFormula(rank))}</span>
                    <h2>${escapeHtml(item.name)}</h2>
                </div>
                <p class="na-blood-ritual-subtitle">${escapeHtml(actor.name)} · Rank <strong>${escapeHtml(rank || 'D')}</strong> · <strong>${escapeHtml(stageName)}</strong>${state.stageRoundsLeft ? ` (${state.stageRoundsLeft} rod. restantes)` : ''}</p>
            </header>

            <div class="na-yamato-status-bar">
                <label class="na-yamato-cap-field">
                    <span>Capacidade</span>
                    <select data-na-yamato-capacity>${capOptions}</select>
                </label>
                <div class="na-yamato-stat"><span>Cisão</span><strong>${state.cisao}</strong></div>
                <div class="na-yamato-stat"><span>Possessão</span><strong>${escapeHtml(YAMATO_V3_POSSESSION_PHASES[state.possessionPhase].label)}</strong></div>
                <div class="na-yamato-stat"><span>Shoshin</span><strong>${state.shoshinBlades}/3</strong></div>
                <div class="na-yamato-stat"><span>Linhas Lidas</span><strong>${state.linhalidas.length}/${Math.max(1, state.stage >= 3 ? 3 : 1)}</strong></div>
            </div>

            <div class="na-yamato-stage-controls">
                <button type="button" class="na-yamato-stage-btn${state.stage === 1 ? ' is-active' : ''}" data-na-yamato-stage="1">Estágio I · Kairen</button>
                <button type="button" class="na-yamato-stage-btn${state.stage === 2 ? ' is-active' : ''}" data-na-yamato-stage="2">Estágio II · Devil Trigger (${capInfo.stage2Rounds} rod.)</button>
                <button type="button" class="na-yamato-stage-btn${state.stage === 3 ? ' is-active' : ''}" data-na-yamato-stage="3">Estágio III · Sin Devil Trigger (${capInfo.stage3Rounds} rod.)</button>
                <button type="button" class="na-yamato-stage-btn is-dispute" data-na-yamato-disputa>Disputa de Vontades</button>
                <button type="button" class="na-yamato-stage-btn is-ruptura" data-na-yamato-ruptura="1">Ruptura (CD 15)</button>
            </div>

            <div class="na-yamato-grid">${abilityCards}</div>
        </div>
    `;
}

export async function openYamatoV3Console(options = {}) {
    const item = await resolveSpecialItem(options);
    if (!item) return ui.notifications?.warn?.('Yamato não encontrada.');
    const actor = await resolveBearer(item, options);
    if (!actor) return ui.notifications?.warn?.('A Yamato precisa estar vinculada a um Actor.');

    const rank = slayerWeaponRank(actor.system?.props ?? {}) || 'D';
    let state = getYamatoV3State(item);
    let pendingAction = null;

    const result = await foundry.applications.api.DialogV2.wait({
        classes: ['na-dual-soul-dialog', 'na-yamato-window'],
        position: { width: 1040 },
        window: { title: `${item.name} Kairen v3.0` },
        content: yamatoV3DialogHtml(item, actor, state, rank),
        modal: true,
        rejectClose: false,
        render: (_event, dialog) => {
            const root = dialog?.element;
            if (!root) return;

            root.querySelector?.('[data-na-yamato-capacity]')?.addEventListener?.(
                'change',
                async (ev) => {
                    state = {
                        ...getYamatoV3State(item),
                        capacity: normalizeCapacity(ev.target.value),
                    };
                    await saveYamatoV3State(item, state);
                    globalThis.ui?.notifications?.info?.(
                        `Capacidade da Yamato ajustada para ${state.capacity}.`
                    );
                }
            );

            for (const btn of root.querySelectorAll?.('[data-na-yamato-stage]') ?? []) {
                btn.addEventListener?.('click', () => {
                    pendingAction = {
                        abilityId: 'yamato.v3.stage',
                        extra: { stage: Number(btn.dataset.naYamatoStage) },
                    };
                    dialog.close?.();
                });
            }

            root.querySelector?.('[data-na-yamato-disputa]')?.addEventListener?.('click', () => {
                pendingAction = { abilityId: 'yamato.v3.disputa', extra: { allies: 0 } };
                dialog.close?.();
            });

            root.querySelector?.('[data-na-yamato-ruptura]')?.addEventListener?.('click', () => {
                pendingAction = { abilityId: 'yamato.v3.ruptura', extra: { grau: 1 } };
                dialog.close?.();
            });

            for (const btn of root.querySelectorAll?.('[data-na-yamato-use]') ?? []) {
                btn.addEventListener?.('click', () => {
                    pendingAction = { abilityId: btn.dataset.naYamatoUse };
                    dialog.close?.();
                });
            }
        },
        buttons: [{ action: 'close', label: 'Fechar', default: true, callback: () => null }],
    });

    if (pendingAction) {
        return executeYamatoV3Ability({
            item,
            actor,
            abilityId: pendingAction.abilityId,
            extra: pendingAction.extra ?? {},
        });
    }
    return result;
}
