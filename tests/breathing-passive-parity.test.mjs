import assert from 'node:assert/strict';
import test from 'node:test';
import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
import { attemptDreamExchange, registerDreamPassiveEngine } from '../scripts/dream-passive-service.mjs';
import { breathingPdvInfo } from '../scripts/actor-resources.mjs';
import { resolveSheetAttribute } from '../scripts/sheet-attributes.mjs';
import { resolveSlayerDerivedBonuses } from '../scripts/derived-bonus-service.mjs';
import { rollTest } from '../scripts/roll-service.mjs';
import { buildRestPatch, restContract } from '../scripts/rest-service.mjs';

function character(npc = false) {
    const props = {
        ...(npc ? { npc_nome: 'NPC', npc_nivel: 8, npc_pdv_base: 30, npc_pdv_dano: 35, npc_sab_base: 6 } :
            { nome_slayer: 'Slayer', nvl_num: 8, pdv_slayer_total_conta: 30, pdv_slayer_dano_tomado: 35, atr_sab_valor_config: 6 }),
        resp_slayer_display: 'resp_slayer_sonhos',
    };
    return { uuid: 'Actor.passive', isOwner: true, system: { props }, async update(patch) {
        for (const [path, value] of Object.entries(patch)) props[path.replace('system.props.', '')] = value;
    } };
}

test('hook de dano no NPC oferece a Troca uma vez mesmo com atualizações simultâneas', async () => {
    setupFoundryMocks();
    game.user = { id: 'gm', isGM: true };
    game.users = [{ id: 'gm', isGM: true, active: true }];
    let handler;
    globalThis.Hooks = { on(name, callback) { assert.equal(name, 'updateActor'); handler = callback; } };
    let confirmations = 0;
    foundry.applications.api.DialogV2.confirm = async () => { confirmations++; return true; };
    registerDreamPassiveEngine();
    const actor = character(true);
    handler(actor, { 'system.props.npc_pdv_dano': 35 }, {});
    handler(actor, { system: { props: { npc_pdv_dano: 35 } } }, {});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(confirmations, 1);
    assert.equal(breathingPdvInfo(actor.system.props).pdvCurrent, 1);
});

test('Olhos Escarlate aplica acerto, máximo e percepção visual pelo diálogo normal da ficha', async () => {
    setupFoundryMocks();
    const actor = character(true);
    actor.system.props.resp_slayer_display = 'resp_slayer_raposa';
    actor.system.props.nvl_respiracao = 1;
    actor.system.props.npc_int_base = 4;
    assert.equal(resolveSlayerDerivedBonuses(actor.system.props).channels.acerto.total, -1);
    assert.equal(resolveSlayerDerivedBonuses(actor.system.props).channels.pdrMaximo.total, 1);
    const formulas = [];
    globalThis.Roll = { create(formula) { formulas.push(formula); return { async evaluate() { return { total: 15, async toMessage() {} }; } }; } };
    foundry.applications.api.DialogV2.wait = async ({ buttons, content }) => {
        assert.ok(content.includes('na-rm-visual-perception'));
        return buttons.find(button => button.action === 'normal').callback(null, { form: { elements: {
            'na-rm-secattr': { value: 0, selectedOptions: [] }, 'na-rm-rollmode': { value: 'publicroll' },
            'na-rm-bonus': { value: '' }, 'na-rm-cd': { value: '15' }, 'na-rm-visual-perception': { checked: true },
        } } });
    };
    await rollTest({ actor, test: 'TESTE DE INTELIGÊNCIA', attr: 'INT' });
    assert.match(formulas[0], /1d20 \+ 4 \+ 2/);
});

test('Percepção visual soma bônus fixos e Olhos Escarlate sem duplicar Raposa (Vanilla)', async () => {
    for (const [name, checked, expectedBonus, offersVisual] of [
        ['TESTE DE INTELIGÊNCIA', true, 7, true],
        ['TESTE DE INTELIGÊNCIA', false, 1, true],
        ['Percepção visual', true, 7, false],
        ['Percepção auditiva', true, 6, false],
    ]) {
        setupFoundryMocks();
        const actor = character(true);
        Object.assign(actor.system.props, { resp_slayer_display: 'resp_slayer_raposa', npc_int_base: 4,
            hab_escolhida: 'hab_escolhida_visao', metal_escolhido: 'metal_branca',
            npc_bonus_percepcao_visual: 4, npc_bonus_percepcao_auditiva: 5, npc_bonus_teste: 1 });
        let formula;
        let flavor;
        globalThis.Roll = { create(value) { formula = value; return { async evaluate() {
            return { total: 15, async toMessage(message) { flavor = message.flavor; } };
        } }; } };
        foundry.applications.api.DialogV2.wait = async ({ buttons, content, render }) => {
            assert.equal(content.includes('name="na-rm-visual-perception"'), offersVisual);
            const elements = {
                'na-rm-secattr': { value: 0, selectedOptions: [], addEventListener() {} },
                'na-rm-rollmode': { value: 'publicroll' },
                'na-rm-bonus': { value: '', addEventListener() {} }, 'na-rm-cd': { value: '15' },
            };
            if (offersVisual) {
                let update;
                const display = {};
                const automatic = {};
                elements['na-rm-visual-perception'] = { checked: false,
                    addEventListener(type, callback) { assert.equal(type, 'change'); update = callback; } };
                render(null, { element: { querySelector(selector) {
                    if (selector === '#na-rm-formula') return display;
                    if (selector === '#na-rm-auto-bonuses') return automatic;
                    if (selector === '[name="na-rm-visual-perception"]') return elements['na-rm-visual-perception'];
                    return elements[selector.slice(1)];
                } } });
                elements['na-rm-visual-perception'].checked = true;
                update();
                assert.equal(display.textContent, '1d20 + 4 + 7');
                assert.match(automatic.innerHTML, /Olhos Escarlate \+2/);
                elements['na-rm-visual-perception'].checked = false;
                update();
                assert.equal(display.textContent, '1d20 + 4 + 1');
                assert.doesNotMatch(automatic.innerHTML, /Olhos Escarlate/);
                elements['na-rm-visual-perception'].checked = checked;
            }
            return buttons.find(button => button.action === 'normal').callback(null, { form: { elements } });
        };
        await rollTest({ actor, test: name, attr: 'INT' });
        assert.equal(formula, `1d20 + 4 + ${expectedBonus}`);
        assert.equal((flavor.match(/Olhos Escarlate \+2/g) ?? []).length, expectedBonus === 7 ? 1 : 0);
    }
});

test('Descanso do NPC usa recursos nativos e consolida Sangue Especial uma vez', () => {
    const props = { npc_nome: 'NPC', npc_pdv_base: 30, npc_pdv_dano: 10, npc_pdr_base: 20,
        npc_pdr_gasto_valor: 8, resp_vento_estado: JSON.stringify({ scars: 0, vitBonus: 0,
            battleDamage: { cutPierce: 60, bleedInfection: 25 } }) };
    assert.equal(restContract(props).kind, 'npc');
    const result = buildRestPatch(props, { tier: 'deep', record: {} });
    assert.equal(result.patch['system.props.npc_pdv_dano'], 0);
    assert.equal(result.patch['system.props.npc_pdr_gasto_valor'], 0);
    assert.equal(result.patch['system.props.pdv_slayer_dano_tomado'], undefined);
    const wind = JSON.parse(result.patch['system.props.resp_vento_estado']);
    assert.equal(wind.scars, 2);
    assert.equal(wind.vitBonus, 1);
});

test('Livro base p. 58: Troca Equivalente cobra 1, 2 e 3 de SAB permanente, 1×/dia, sem Exaustão', async () => {
    const { planVanillaDreamExchange, dreamExchangeMode } = await import('../scripts/dream-passive-service.mjs');
    assert.deepEqual(planVanillaDreamExchange({ uses: 0, sab: 5 }), { ok: true, cost: 1 });
    assert.deepEqual(planVanillaDreamExchange({ uses: 1, sab: 5 }), { ok: true, cost: 2 });
    assert.deepEqual(planVanillaDreamExchange({ uses: 2, sab: 3 }), { ok: true, cost: 3 });
    assert.equal(planVanillaDreamExchange({ uses: 3, sab: 9 }).ok, false, 'não há quarta ativação');
    assert.equal(planVanillaDreamExchange({ uses: 0, usedToday: true, sab: 9 }).ok, false, 'uma vez por dia');
    assert.equal(planVanillaDreamExchange({ uses: 1, sab: 1 }).ok, false, 'SAB não pode ficar negativa');
    assert.equal(planVanillaDreamExchange({ uses: 2, sab: 2 }).cost, 3);
    assert.equal(dreamExchangeMode(), 'vanilla', 'Vanilla estrito sempre usa a Troca Equivalente oficial');
});
