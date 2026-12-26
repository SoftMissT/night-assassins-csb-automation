import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { npcResourceMaximums, resolveSlayerDerivedBonuses } from '../scripts/derived-bonus-service.mjs';
import { resolveSheetAttribute } from '../scripts/sheet-attributes.mjs';
import { applyInitialMark, upgradeMarkAtLevelSix } from '../scripts/ability-service.mjs';
import { SETTINGS } from '../scripts/settings.mjs';
import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
import vanillaRules from '../catalogs/rules-vanilla.json' with { type: 'json' };

const npc = JSON.parse(fs.readFileSync(new URL('../src/templates/actors/npc-template.json', import.meta.url)));
const slayer = JSON.parse(fs.readFileSync(new URL('../src/templates/actors/slayer-template.json', import.meta.url)));
function fields(root) {
    const result = new Map();
    const visit = (node) => {
        if (!node || typeof node !== 'object') return;
        if (node.key && node.type) result.set(node.key, node);
        for (const value of Object.values(node)) {
            if (Array.isArray(value)) value.forEach(visit);
            else if (value && typeof value === 'object') visit(value);
        }
    };
    visit(root);
    return result;
}

test('NPC oferece Origem, Habilidade Especial e Metal lado a lado no cabeçalho', () => {
    const header = fields(npc.system.header);
    const combat = fields(npc.system.body.contents[0].contents[0]);
    const source = fields(slayer.system);
    const choices = header.get('npc_escolhas_habilidade_metal');
    assert.equal(choices?.flow, 'grid-3');
    // Escolhas do personagem direto na ficha: Homebrew e Vanilla, cada uma visível na variante ativa.
    assert.deepEqual(choices.contents.map((field) => field.key),
        ['origem_dropdown', 'na_vanilla_origin', 'hab_escolhida', 'na_vanilla_ability', 'metal_escolhido', 'na_vanilla_metal', 'na_vanilla_class']);
    for (const [key, visibility] of [
        ['origem_dropdown', "not ref('na_regras_origens', 0)"],
        ['hab_escolhida', "not ref('na_regras_habilidades', 0)"],
        ['metal_escolhido', "not ref('na_regras_metal', 0)"],
    ]) {
        assert.equal(combat.has(key), false);
        assert.deepEqual(header.get(key).options, source.get(key).options);
        assert.equal(header.get(key).label, source.get(key).label);
        assert.equal(header.get(key).defaultValue, source.get(key).defaultValue);
        assert.equal(header.get(key).visibilityFormula, visibility);
        assert.equal(header.get(key).role, 0);
    }
});

test('atributos combinam Marca temp e Respiração ignorando Tsuyoi Homebrew em Vanilla', () => {
    const props = { npc_nivel: 7, npc_for_base: 4, npc_sab_base: 5, hab_escolhida: 'hab_escolhida_tsuyoi', for_marca_temp: 2, for_resp_bonus_temp_slayer: 1, resp_metal_for_temp: 2, resp_sonhos_sab_perda: 3 };
    assert.equal(resolveSheetAttribute({ system: { props } }, 'FOR'), 9);
    assert.equal(resolveSheetAttribute({ system: { props } }, 'SAB'), 5);
    assert.equal(resolveSheetAttribute({ system: { props: { ...props, sab_display: '5' } } }, 'SAB'), 5);
});

test('Slayer e NPC deixam digitar as Cicatrizes do Vento', () => {
    for (const [name, template] of [['slayer', slayer], ['npc', npc]]) {
        const field = fields(template.system).get('resp_vento_cicatrizes');
        assert.ok(field, `${name}: campo de Cicatrizes ausente`);
        assert.equal(field.type, 'numberField', name);
        assert.match(field.visibilityFormula, /resp_slayer_vento/, name);
        const edit = fields(template.system).get('resp_vento_cicatrizes_editar');
        assert.equal(edit?.type, 'label', `${name}: botão de edição ausente`);
        assert.equal(edit?.style, 'button', `${name}: botão de edição não é acionável`);
        assert.match(edit?.rollMessage ?? '', /openWindScarsDialog/, `${name}: botão não chama o diálogo`);
    }
});

test('NPC e Slayer mostram as escolhas Vanilla de Metal e Habilidade na ficha', () => {
    for (const [template, prefix, tabKey] of [
        [npc, 'npc', 'npc_habilidades_tab'],
        [slayer, 'slayer', 'habilidades_slayer_tab'],
    ]) {
        const tabs = template.system.body.contents[0].contents;
        const abilities = fields(tabs.find((tab) => tab.key === tabKey));
        for (const [panelKey, slot, rule, catalog, cardPrefix] of [
            [`${prefix}_metais_vanilla`, 'na_vanilla_metal', 'na_regras_metal', vanillaRules.metal, `${prefix}_vanilla_metal_`],
            [`${prefix}_habilidades_vanilla`, 'na_vanilla_ability', 'na_regras_habilidades', vanillaRules.ability, `${prefix}_vanilla_ability_`],
        ]) {
            const panel = abilities.get(panelKey);
            assert.ok(panel, panelKey);
            assert.match(panel.visibilityFormula, new RegExp(`ref\\('${rule}', 0\\)`));
            assert.match(panel.visibilityFormula, new RegExp(`equalText\\(ref\\('${slot}'`));
            assert.equal(panel.contents.length, 1 + Object.keys(catalog).length);
            for (const [key, entry] of Object.entries(catalog)) {
                const card = panel.contents.find((node) => node.key === `${cardPrefix}${key}`);
                assert.ok(card, `${cardPrefix}${key}`);
                assert.ok(card.value.includes(entry.label));
                assert.ok(card.value.includes(entry.effect));
                assert.equal(card.visibilityFormula, `equalText(ref('${slot}', ''), '${key}')`);
            }
        }
    }
    const npcAbilities = fields(
        npc.system.body.contents[0].contents.find((tab) => tab.key === 'npc_habilidades_tab')
    );
    // Sem modal de escolhas na ficha (pedido do operador, 2026-11-22).
    assert.equal(npcAbilities.has('npc_vanilla_choices'), false);
});
