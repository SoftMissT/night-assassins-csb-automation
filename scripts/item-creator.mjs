import { MODULE_ID } from './constants.mjs';

const WEAPON_PACK_ID = `${MODULE_ID}.night-assassins-armas-slayer`;
const TEMPLATE_ID = 'NAWeaponTpl00001';
const GENERIC_TEMPLATE_ID = 'NAGenericItem001';

export const GENERIC_ITEM_ICON = `modules/${MODULE_ID}/assets/icons/items/na-Generic_Item_icon.svg`;

function escapeHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function sourceDocument(document) {
    if (!document) return null;
    if (typeof document.toObject === 'function') return document.toObject();
    return structuredClone(document);
}

export function catalogItemChoices(documents = []) {
    return documents
        .filter((document) => document?.type === 'equippableItem' && document.system?.props?.arma_nome)
        .map((document) => ({
            id: String(document._id ?? document.id ?? document.name),
            name: String(document.name ?? document.system.props.arma_nome),
            category: String(document.system.props.arma_categoria ?? 'basica'),
        }))
        .sort((left, right) => left.name.localeCompare(right.name, 'pt-BR'));
}

export function catalogItemData(document, templateId = '') {
    const source = sourceDocument(document);
    if (!source?.system?.props?.arma_nome) return null;
    const { _id, _key, folder, sort, sorting, _stats, ...data } = source;
    return {
        ...data,
        system: { ...data.system, template: templateId || data.system.template || TEMPLATE_ID },
        flags: {
            ...(data.flags ?? {}),
            [MODULE_ID]: { ...(data.flags?.[MODULE_ID] ?? {}), createdFromCatalog: true },
        },
    };
}

export async function createCatalogItem(actor, document, { templateId = TEMPLATE_ID } = {}) {
    if (!actor?.createEmbeddedDocuments)
        return { ok: false, reason: 'Actor inválido.' };
    if (!actor.isOwner && !globalThis.game?.user?.isGM)
        return { ok: false, reason: 'Você não pode criar Item nesta ficha.' };
    const data = catalogItemData(document, templateId);
    if (!data) return { ok: false, reason: 'Item do catálogo inválido.' };
    const created = await actor.createEmbeddedDocuments('Item', [data], {
        naCsbAutomation: true,
        naCatalogItem: true,
    });
    return { ok: true, item: created?.[0] ?? null };
}

async function resolveActor(actorUuid) {
    const document = actorUuid ? await globalThis.fromUuid?.(actorUuid) : null;
    const controlledActor = globalThis.canvas?.ready
        ? globalThis.canvas.tokens?.controlled?.[0]?.actor
        : null;
    return document?.actor ?? document ?? controlledActor ?? globalThis.game?.user?.character ?? null;
}

const isTemplate = (item, templateKey) =>
    item?.type === '_equippableItemTemplate' &&
    (item.id === templateKey || item.system?.uniqueId === templateKey);

export async function resolveTemplateId(actor, pack, templateKey = TEMPLATE_ID) {
    const owned = [...(actor?.items ?? [])].find((item) => isTemplate(item, templateKey));
    if (owned) return owned.id;
    const world =
        globalThis.game?.items?.get?.(templateKey) ??
        globalThis.game?.items?.find?.((item) => isTemplate(item, templateKey));
    if (world) return world.id;
    if (!globalThis.game?.user?.isGM || !pack) return '';
    const imported = await globalThis.game.items.importFromCompendium(pack, templateKey, {}, { keepId: true });
    return imported?.id ?? '';
}

/** Item genérico: dados normalizados para o template NA Item Genérico. */
export function genericItemData(values = {}, templateId = GENERIC_TEMPLATE_ID) {
    const name = String(values.name ?? '').trim();
    if (!name) return null;
    const quantity = Math.max(0, Math.trunc(Number(values.quantity) || 0));
    const spaces = Math.max(0, Math.trunc(Number(values.spaces) || 0));
    return {
        name,
        type: 'equippableItem',
        img: GENERIC_ITEM_ICON,
        system: {
            template: templateId,
            props: {
                inventario_categoria: 'item',
                item_nome: name,
                item_raridade: String(values.rarity ?? '').trim(),
                item_preco: String(values.price ?? '').trim(),
                item_quantidade: quantity,
                item_espacos: spaces,
                item_efeito: String(values.effect ?? '').trim(),
                item_historia: String(values.history ?? '').trim(),
            },
        },
        flags: {
            [MODULE_ID]: { createdByMacro: true },
        },
    };
}

export async function createGenericItem(actor, values, { templateId = GENERIC_TEMPLATE_ID } = {}) {
    if (!actor?.createEmbeddedDocuments) return { ok: false, reason: 'Actor inválido.' };
    if (!actor.isOwner && !globalThis.game?.user?.isGM)
        return { ok: false, reason: 'Você não pode criar Item nesta ficha.' };
    const data = genericItemData(values, templateId);
    if (!data) return { ok: false, reason: 'Informe o nome do Item.' };
    const created = await actor.createEmbeddedDocuments('Item', [data], {
        naCsbAutomation: true,
        naGenericItem: true,
    });
    const item = created?.[0] ?? null;
    if (item?.templateSystem?.reloadTemplate) {
        try {
            await item.templateSystem.reloadTemplate(templateId);
        } catch {
            // O Item já existe; a ficha abre com os campos padrão do template.
        }
    }
    item?.sheet?.render?.({ force: true });
    return { ok: true, item };
}

async function chooseItemRecipient() {
    const candidates = [...(globalThis.game?.actors ?? [])].filter(
        (actor) => actor.isOwner && actor.type === 'character'
    );
    if (candidates.length === 0) {
        globalThis.ui?.notifications?.warn?.('Nenhuma ficha disponível para receber o Item.');
        return null;
    }
    const options = candidates
        .map((actor) => `<option value="${escapeHtml(actor.id)}">${escapeHtml(actor.name)}</option>`)
        .join('');
    const id = await foundry.applications.api.DialogV2.wait({
        classes: ['na-form-creator-window'],
        window: { title: 'Criar Item' },
        position: { width: 600 },
        content: `<div class="na-form-creator na-item-creator"><label>Ficha de destino <select name="recipient" required>
            <option value="">Selecione uma ficha</option>${options}</select></label></div>`,
        rejectClose: false,
        buttons: [
            { action: 'cancelar', label: 'Cancelar', type: 'button', callback: () => false },
            {
                action: 'continuar',
                label: 'Continuar',
                default: true,
                callback: (_event, button) => button.form.elements.recipient.value || null,
            },
        ],
    });
    return id ? (globalThis.game.actors.get(id) ?? null) : null;
}

export async function openGenericItemCreator({ actorUuid } = {}) {
    if (!globalThis.game?.user?.isGM)
        return globalThis.ui?.notifications?.warn?.('O criador de Item é exclusivo do GM.');
    let actor = await resolveActor(actorUuid);
    if (!actor) {
        actor = await chooseItemRecipient();
        if (!actor) return null;
    }
    if (!actor.isOwner || typeof actor.createEmbeddedDocuments !== 'function')
        return globalThis.ui?.notifications?.warn?.('Selecione uma ficha que você possa editar.');
    const pack = globalThis.game?.packs?.get?.(WEAPON_PACK_ID);
    if (!pack)
        return globalThis.ui?.notifications?.error?.('Compêndio canônico de itens não encontrado.');
    const result = await foundry.applications.api.DialogV2.wait({
        classes: ['na-form-creator-window'],
        window: { title: `Criar Item — ${actor.name ?? 'Ficha'}`, resizable: true },
        position: { width: 820 },
        content: `<div class="na-form-creator na-item-creator"><div class="na-form-grid">
            <label>Nome <input name="nome" required maxlength="70" autofocus></label>
            <label>Raridade <input name="raridade" maxlength="20"></label>
            <div class="na-form-classification">
                <label>Preço <input name="preco" maxlength="60"></label>
                <label>Quantidade <input name="quantidade" type="number" min="0" max="999" value="1"></label>
                <label>Espaço <input name="espacos" type="number" min="0" max="999" value="0"></label>
            </div>
            <label>Efeito <textarea name="efeito" rows="6"></textarea></label>
            <label>História <textarea name="historia" rows="6"></textarea></label>
        </div></div>`,
        rejectClose: false,
        buttons: [
            {
                action: 'criar',
                label: 'Criar Item',
                default: true,
                callback: (_event, button) => ({
                    name: button.form.elements.nome.value,
                    rarity: button.form.elements.raridade.value,
                    price: button.form.elements.preco.value,
                    quantity: button.form.elements.quantidade.value,
                    spaces: button.form.elements.espacos.value,
                    effect: button.form.elements.efeito.value,
                    history: button.form.elements.historia.value,
                }),
            },
            { action: 'cancelar', label: 'Cancelar', type: 'button', callback: () => false },
        ],
    });
    if (!result) return null;
    const templateId = await resolveTemplateId(actor, pack, GENERIC_TEMPLATE_ID);
    if (!templateId)
        return globalThis.ui?.notifications?.warn?.('Template NA Item Genérico ausente neste mundo.');
    const created = await createGenericItem(actor, result, { templateId });
    if (created.ok)
        globalThis.ui?.notifications?.info?.(`${created.item?.name ?? 'Item'} adicionado a ${actor.name}.`);
    else globalThis.ui?.notifications?.warn?.(created.reason);
    return created;
}

export async function openItemCreator({ actorUuid } = {}) {
    if (!globalThis.game?.user?.isGM) return globalThis.ui?.notifications?.warn?.('O criador de Item é exclusivo do GM.');
    const actor = await resolveActor(actorUuid);
    if (!actor) return globalThis.ui?.notifications?.warn?.('Selecione uma ficha para receber o Item.');
    const pack = globalThis.game?.packs?.get?.(WEAPON_PACK_ID);
    if (!pack) return globalThis.ui?.notifications?.error?.('Compêndio canônico de armas não encontrado.');
    const documents = await pack.getDocuments();
    const choices = catalogItemChoices(documents);
    if (choices.length === 0) return globalThis.ui?.notifications?.warn?.('Nenhum Item canônico disponível.');
    const options = choices
        .map((choice) => `<option value="${escapeHtml(choice.id)}">${escapeHtml(choice.name)} · ${escapeHtml(choice.category)}</option>`)
        .join('');
    const chosen = await foundry.applications.api.DialogV2.wait({
        classes: ['na-form-creator-window'],
        window: { title: `Adicionar Item — ${actor.name ?? 'Ficha'}` },
        position: { width: 660 },
        content: `<div class="na-form-creator"><label>Item canônico <select name="catalogItem">${options}</select></label></div>`,
        modal: true,
        rejectClose: false,
        buttons: [
            { action: 'add', label: 'Adicionar ao Actor', callback: (_event, button) => button.form.elements.catalogItem.value },
            { action: 'cancel', label: 'Cancelar', type: 'button', callback: () => false },
        ],
    });
    if (!chosen) return null;
    const document = documents.find((entry) => String(entry._id ?? entry.id) === String(chosen));
    const sourceTemplate = String(document?.system?.template ?? TEMPLATE_ID);
    const templateId = await resolveTemplateId(actor, pack, sourceTemplate);
    if (!templateId) return globalThis.ui?.notifications?.warn?.('Template de arma ausente neste mundo.');
    const result = await createCatalogItem(actor, document, { templateId });
    if (result.ok) globalThis.ui?.notifications?.info?.(`${document.name} adicionado a ${actor.name}.`);
    else globalThis.ui?.notifications?.warn?.(result.reason);
    return result;
}
