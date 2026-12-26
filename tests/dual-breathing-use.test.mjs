import assert from 'node:assert/strict';
import test from 'node:test';
import { useBreathForm } from '../scripts/breath-service.mjs';
import { mitigateBreathingPassiveDamage } from '../scripts/breathing-defense.mjs';
import { listChainableBreathForms } from '../scripts/attack-follow-up.mjs';
import { MODULE_ID } from '../scripts/constants.mjs';
import { SETTINGS } from '../scripts/settings.mjs';
import { approveDualBreathingComposite, registerDualBreathingVariation } from '../scripts/slayer/dual-breathing-registry.mjs';
import { openDualBreathingPosture, useDualBreathingComposite } from '../scripts/slayer/dual-breathing-posture.mjs';
import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';

const dualClass = 'classe_usuario_de_duas_resp';

function setup({ profile = 'homebrew', breath = 'Pedra', formId = 'pedra_05', props = {} } = {}) {
    setupFoundryMocks();
    foundry.utils = {
        deepClone: structuredClone,
        getProperty: (object, key) => key.split('.').reduce((value, part) => value?.[part], object),
    };
    game.settings = { get: (_module, key) => key === SETTINGS.rulesSelection
        ? JSON.stringify({ classes: profile })
        : undefined };
    game.combat = { id: 'combat', started: true, round: 1, turn: 0, combatant: { id: 'combatant' } };
    const warnings = [];
    ui.notifications.warn = reason => { warnings.push(reason); };
    ChatMessage.create = async () => {};
    const patches = [];
    const actor = {
        uuid: 'Actor.dual',
        id: 'dual',
        isOwner: true,
        flags: { [MODULE_ID]: {} },
        system: { props: {
            nome_slayer: 'Duas Respirações',
            nvl_num: 2,
            nvl_respiracao_num: 4,
            resp_slayer_display: 'resp_slayer_agua',
            resp_slayer_display_2: `resp_slayer_${breath.toLowerCase()}`,
            classe_escolhida: dualClass,
            na_vanilla_class: dualClass,
            slayer_class_duas_resp_compatibility: 'incompatible',
            pdr_slayer_total: 20,
            pdv_slayer_total: 20,
            ...props,
        } },
        async update(patch) {
            patches.push(patch);
            for (const [key, value] of Object.entries(patch)) {
                const parts = key.split('.');
                const property = parts.pop();
                parts.reduce((object, part) => object[part], this)[property] = value;
            }
        },
    };
    const item = {
        uuid: 'Actor.dual.Item.form',
        actor,
        name: 'Forma',
        system: { props: {
            forma_id: formId,
            respiracao_nome: breath,
            tipo_manobra: 'livre',
            tem_nvl1: 1,
            tem_nvl2: 1,
            nvl1_custo: 3,
            nvl2_custo: 5,
        } },
    };
    actor.items = [item];
    game.combat.combatant.actor = actor;
    fromUuid = async uuid => uuid === item.uuid ? item : null;
    const dialogs = [];
    foundry.applications.api.DialogV2.wait = async config => {
        dialogs.push(config);
        return { level: 1, damage: null };
    };
    return { actor, item, patches, warnings, dialogs, use: () => useBreathForm({ itemUuid: item.uuid }) };
}

test('Forma da rota legada usa a sinergia Vanilla Água–Neve e não marca limite Homebrew', async () => {
    const { actor, patches, use } = setup({
        profile: 'vanilla', breath: 'Neve', formId: 'custom_neve',
        props: { slayer_class_duas_resp_compatibility: '' },
    });
    assert.equal((await use()).ok, true);
    assert.equal((await use()).ok, true);
    assert.equal(patches.length, 2);
    assert.equal(patches[0]['system.props.pdr_slayer_gasto_valor'], 4);
    assert.equal(patches[1]['system.props.pdr_slayer_gasto_valor'], 8);
    assert.equal(actor.flags[MODULE_ID].dualBreathingTurn, undefined);
});

test('Sinergia Vanilla de Água e Neve cobra a opção uma vez e soma INT ao mesmo dano', async () => {
    for (const useSynergy of [false, true]) {
        const { actor, use } = setup({
            profile: 'vanilla', breath: 'Água', formId: 'agua_01',
            props: { resp_slayer_display_2: 'resp_slayer_neve', int_display: 4 },
        });
        foundry.applications.api.DialogV2.confirm = async ({ window }) => {
            assert.equal(window.title, 'Sinergia Água e Neve');
            return useSynergy;
        };
        assert.equal((await use()).ok, true);
        assert.equal(actor.system.props.pdr_slayer_gasto_valor, useSynergy ? 2 : 1);
        assert.equal(JSON.parse(actor.system.props.resp_agua_estado).pendingDamage.formula,
            useSynergy ? '(1d6) + (4)' : '1d6');
    }
});

test('Sinergia Vanilla de Pedra e Metal cobra a opção e reduz VIT uma vez por ataque durante Metalizado', async () => {
    const { actor, use } = setup({
        profile: 'vanilla', breath: 'Metal', formId: 'metal_01',
        props: { resp_slayer_display: 'resp_slayer_pedra', vit_display: 4 },
    });
    foundry.applications.api.DialogV2.confirm = async ({ window }) => {
        assert.equal(window.title, 'Sinergia Pedra e Metal');
        return true;
    };
    assert.equal((await use()).ok, true);
    const props = actor.system.props;
    assert.equal(props.pdr_slayer_gasto_valor, 4);
    const components = [{ types: ['cortante'], subtotal: 2 }, { types: ['concussao'], subtotal: 6 }];
    assert.deepEqual(
        mitigateBreathingPassiveDamage(props, 8, 0, { isAttack: true, components }),
        { normalDamage: 4, woundDamage: 0, concussionDamage: 4 },
    );
    assert.equal(mitigateBreathingPassiveDamage(props, 8, 0, { isAttack: false }).normalDamage, 8);
    const state = JSON.parse(props.resp_metal_estado);
    state.metalized.turns = 0;
    props.resp_metal_estado = JSON.stringify(state);
    assert.equal(mitigateBreathingPassiveDamage(props, 8, 0, { isAttack: true }).normalDamage, 8);
});

test('cancelar Acerto na rota canônica preserva recursos e o uso da Secundária', async () => {
    const { patches, use } = setup({ formId: 'pedra_02' });
    foundry.applications.api.DialogV2.wait = async config => config.content.includes('na-breath-level')
        ? { level: 1, damage: null }
        : null;
    assert.deepEqual(await use(), { ok: false, reason: 'Acerto cancelado.' });
    assert.equal(patches.length, 0);
});
