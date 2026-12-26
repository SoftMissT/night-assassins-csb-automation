import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async (name) =>
    JSON.parse(
        await readFile(new URL(`../src/templates/actors/${name}-template.json`, import.meta.url), 'utf8')
    );
const keys = (nodes) => nodes.flatMap((node) => [node.key, ...keys(node.contents ?? [])]);
const isSpacer = (node) => node.type === 'panel' && !node.key && (node.contents ?? []).length === 0;

function assertCombatLayout(combat, {
    resources, rolls, manage, fixed, weapons, pairs, columns, extraControls = [],
}) {
    assert.ok(!combat.some(isSpacer), 'sem painéis espaçadores vazios');
    for (const [index, resource] of resources.entries()) {
        const panel = combat[index];
        assert.equal(panel.flow, `grid-${columns}`, 'cada recurso ocupa uma linha própria');
        assert.ok(panel.contents.some((node) => node.key === resource), resource);
    }
    const attributes = combat.findIndex((node) => node.flow === 'grid-7');
    assert.ok(attributes > 1, 'atributos depois dos recursos');
    const combatAt = combat.findIndex((node) => node.key === rolls);
    assert.ok(combatAt > attributes, 'rolagens depois dos atributos');
    assert.equal(combat[combatAt].contents.length, 4, 'quatro rolagens de combate');
    const panel = combat[combatAt + 1];
    assert.equal(panel.key, manage);
    assert.equal(panel.flow, 'grid-2', 'gerenciadores em pares botão e resumo');
    assert.equal(panel.collapsible, false);
    assert.equal(panel.role, 0);
    assert.deepEqual(panel.contents.map((node) => node.key), [...pairs, ...extraControls]);
    for (const [index, macro] of ['NAActionManage01', 'NAStatusManage01', 'NAResistance0001'].entries()) {
        assert.ok(panel.contents[index * 2].rollMessage.includes(macro), macro);
        assert.match(panel.contents[index * 2 + 1].value, /resumo/);
    }
    assert.match(combat[combatAt + 2].value, /Bônus Fixos/i);
    const fixedPanel = combat[combatAt + 3];
    assert.equal(fixedPanel.collapsible, false);
    assert.equal(fixedPanel.role, 0);
    assert.ok(keys([fixedPanel]).includes(fixed));
    const weaponsAt = combat.findIndex((node) => node.key === weapons);
    assert.ok(weaponsAt > combatAt + 3, 'armas depois dos bônus fixos');
    const container = combat[weaponsAt];
    assert.equal(container.type, 'itemContainer');
    assert.match(container.itemFilterFormula, /item\.inventario_categoria \? equalText\(item\.inventario_categoria, 'arma'\)/);
    assert.ok(container.rowLayout.some((column) => column.rollMessage?.includes('rollWeaponItem')));
    assert.ok(container.rowLayout.some((column) => column.rollMessage?.includes('reloadWeaponItem')));
}

const oniPairs = [
    'acoes_oni_gerenciar', 'acoes_oni_display',
    'status_oni_gerenciar', 'status_oni_display',
    'resistencia_oni_gerenciar', 'status_oni_resistencias_display',
];

describe('Layout das fichas de ator', () => {
    it('Slayer: recursos, rolagens, gerenciadores, bônus e armas em ordem de uso', async () => {
        const tabs = (await read('slayer')).system.body.contents[0].contents;
        assert.deepEqual(
            tabs.map((tab) => tab.key),
            ['combat_slayer_tab', 'pericias_slayer_tab', 'habilidades_slayer_tab', 'configs_tab']
        );
        const combat = tabs[0].contents;
        assertCombatLayout(combat, {
            resources: ['pdv_slayer_atual_valor_display', 'pdr_slayer_atual_valor_display'],
            columns: 5,
            rolls: 'combat_slayer_panel',
            manage: 'acoes_slayer_panel',
            fixed: 'bonus_acerto_slayer',
            weapons: 'inventario_slayer_armas',
            pairs: [
                'acoes_slayer_gerenciar', 'acoes_slayer_display',
                'status_slayer_gerenciar', 'status_slayer_display',
                'resistencia_slayer_gerenciar', 'status_slayer_resistencias_display',
            ],
        });
        assert.ok(keys([combat.find((node) => node.flow === 'grid-7')]).includes('bonus_atr_vit_valor_temp'), 'temporários na linha dos atributos');
        const order = combat.map((node) => node.key).filter(Boolean);
        assert.deepEqual(order, [
            'combat_slayer_panel',
            'acoes_slayer_panel',
            'inventario_slayer_armas',
            'inventario_slayer_itens',
            'skills_slayer_respiracoes',
            'vida_morte_slayer_panel',
        ]);
        const lifeDeath = combat.find((node) => node.key === 'vida_morte_slayer_panel').contents.map((node) => node.key);
        assert.deepEqual(lifeDeath, [
            'vida_morte_slayer_gerenciar', 'vida_morte_slayer_estado_display',
            'vida_morte_slayer_marcas_titulo', 'vida_morte_slayer_marcas_display',
            'vida_morte_slayer_quedas_titulo', 'vida_morte_slayer_quedas_display',
        ], 'Vida e Morte em pares comando → estado, como Ações e Status');
        const config = tabs.find((tab) => tab.key === 'configs_tab');
        const skills = tabs.find((tab) => tab.key === 'habilidades_slayer_tab');
        assert.ok(!keys(config.contents).includes('slayer_rules_vanilla'), 'Regras da Mesa só nas configurações do módulo');
        for (const key of ['bonus_derivados_slayer_auditar']) {
            assert.ok(!keys(combat).includes(key));
            assert.equal(config.contents[0].contents.find((node) => node.key === key)?.role, 4);
        }
        assert.ok(keys(skills.contents).includes('armas_proficientes'));
        const flameDisplay = combat.flatMap((node) => node.contents ?? [])
            .find((node) => node.key === 'resp_chamas_display');
        assert.ok(flameDisplay, 'acúmulos (inclui o Fogo Fátuo) visíveis na aba de combate');
        assert.equal(flameDisplay.role, 0, 'acúmulos visíveis para jogadores');
        assert.match(flameDisplay.value, /ref\('resp_acumulos_resumo', 'Nenhum acúmulo ativo'\)/);
        assert.equal(tabs[1].contents[1].contents.length, 18, 'as 18 perícias ficam na aba própria');
    });

    it('Oni: recursos no topo, Kekkijutsu depois do combate', async () => {
        const combat = (await read('oni')).system.body.contents[0].contents[0].contents;
        assertCombatLayout(combat, {
            resources: ['pdv_oni_atual_valor_display', 'pdk_oni_atual_valor_display'],
            columns: 5,
            rolls: 'combat_oni_table',
            manage: 'acoes_oni_panel',
            fixed: 'bonus_acerto_oni',
            weapons: 'inventario_oni_armas',
            pairs: oniPairs,
        });
        const order = combat.map((node) => node.key).filter(Boolean);
        assert.ok(order.indexOf('inventario_oni_kekkijutsus') > order.indexOf('inventario_oni_armas'));
        const forms = combat.find((node) => node.key === 'skills_oni_respiracoes_profanadas');
        assert.match(forms.visibilityFormula, /not ref\('na_regras_origens', 0\)/);
        assert.match(forms.visibilityFormula, /origem_oni_exterminador_corrompido/);
        assert.equal(forms.showCreate, false);
        assert.ok(forms.rowLayout.some((column) => column.rollMessage?.includes('NARespFormUse001')));
    });

    it('Oni Minion: gerenciador de ações visível e dados na aba GM', async () => {
        const body = (await read('oni-minion')).system.body.contents;
        assert.equal(body[0].key, 'oni_minion_title');
        assertCombatLayout(body.slice(1), {
            resources: ['pdv_npc_atual_valor_display', 'pdr_slayer_atual_valor_display'],
            columns: 4,
            rolls: 'oni_minion_combat',
            manage: 'acoes_oni_panel',
            fixed: 'oni_minion_bonus_acerto',
            weapons: 'inventario_oni_minion_armas',
            pairs: oniPairs,
        });
        const tab = body.find((node) => node.type === 'tabbedPanel').contents[0];
        assert.equal(tab.role, 4);
        const tabKeys = keys(tab.contents);
        for (const key of ['acoes_oni_dados', 'acoes_oni_resumo', 'acoes_oni_ataque_bonus',
            'acoes_oni_movimento_bonus', 'acoes_oni_especial_bonus', 'acoes_oni_reacao_bonus',
            'status_oni_dados', 'status_oni_resumo', 'status_oni_exaustao',
            'status_oni_resistencias_dados', 'status_oni_resistencias_resumo'])
            assert.ok(tabKeys.includes(key), `${key} na aba GM`);
    });

    it('NPC: recursos no topo e combate antes das armas', async () => {
        const body = (await read('npc')).system.body.contents;
        assert.ok(!body.some(isSpacer));
        const ficha = body[0].contents[0].contents;
        assertCombatLayout(ficha, {
            resources: ['pdv_npc_atual_valor_display', 'pdr_slayer_atual_valor_display'],
            columns: 4,
            rolls: 'npc_combat',
            manage: 'npc_acoes_panel',
            fixed: 'npc_bonus_acerto',
            weapons: 'inventario_npc_armas',
            extraControls: ['acerto_label'],
            pairs: [
                'npc_acoes_gerenciar', 'npc_acoes_display',
                'npc_status_gerenciar', 'npc_status_display',
                'npc_resistencia_gerenciar', 'npc_status_resistencias_display',
            ],
        });
        const config = body[0].contents.find(node => node.key === 'npc_config_tab').contents;
        assert.ok(!keys(config).includes('npc_rules_vanilla'), 'Regras da Mesa só nas configurações do módulo');
        for (const key of ['npc_dados_combate', 'acoes_slayer_ataque_bonus',
            'status_slayer_resistencias_dados', 'status_slayer_resistencias_resumo']) {
            assert.ok(!keys(ficha).includes(key));
            assert.ok(keys(config).includes(key));
        }
    });

    it('Slayer e NPC exibem o inventário de itens gerais', async () => {
        for (const name of ['slayer', 'npc']) {
            const containers = [];
            const visit = (node) => {
                if (!node || typeof node !== 'object') return;
                if (Array.isArray(node)) return node.forEach(visit);
                if (node.type === 'itemContainer') containers.push(node);
                Object.values(node).forEach(visit);
            };
            visit((await read(name)).system);
            const generic = containers.find((node) =>
                String(node.itemFilterFormula ?? '').includes("'item'")
            );
            assert.ok(generic, `${name} sem inventário de itens gerais`);
            assert.equal(generic.nameLabel, 'Item');
            assert.deepEqual(
                generic.rowLayout.map((row) => row.key),
                ['item_efeito', 'item_quantidade', 'item_espacos']
            );
        }
    });
});

it('Slayer: Fôlego some quando Respirações está em Vanilla (regra só do Homebrew)', async () => {
    const template = await read('slayer');
    const gated = [];
    (function walk(node) {
        if (!node || typeof node !== 'object') return;
        if (node.type && (node.key === 'folego_slayer_atual' || /FÔLEGO: \$\{folego_slayer_maximo\}\$/.test(String(node.value ?? ''))))
            gated.push(node.visibilityFormula);
        Object.values(node).forEach(walk);
    })(template);
    assert.equal(gated.length, 2);
    for (const formula of gated) assert.match(formula, /not ref\('na_regras_respiracao', 0\)/);
});
