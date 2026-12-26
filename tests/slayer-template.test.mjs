import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

function unwrapSlayerTemplate(document) {
    if (document?.isCustomSystemExport === true) {
        const actor = document.actors?.[0];
        if (!actor?.data) throw new Error('Pacote CSB sem template Slayer em actors[0].');
        return {
            _id: actor.id,
            name: actor.name,
            type: actor.type,
            system: actor.data,
            flags: actor.flags ?? {},
        };
    }
    return document;
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const templatePath = path.join(repoRoot, 'src', 'templates', 'actors', 'slayer-template.json');
const csbPackagePath = path.join(repoRoot, 'src', 'imports', 'csb-import-slayer-template.json');

test('template Slayer canônico não contém o antigo botão provisório', () => {
    const actual = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
    assert.doesNotMatch(JSON.stringify(actual), /NAAttrLevel00001/);
});

test('template Slayer é um documento de ator válido com type _template', () => {
    const document = JSON.parse(fs.readFileSync(templatePath, 'utf8'));

    assert.equal(document.type, '_template');
    assert.equal(document.prototypeToken?.name, 'slayer_template');
    assert.match(document.prototypeToken?.texture?.src, /na-slayer-template_icon\.webp$/);
});

test('template Slayer tem sistema com body, display, header, hidden, attributeBar', () => {
    const document = JSON.parse(fs.readFileSync(templatePath, 'utf8'));

    assert.ok(document.system.body, 'system.body não encontrado');
    assert.ok(document.system.header, 'system.header não encontrado');
    assert.ok(document.system.hidden, 'system.hidden não encontrado');
    assert.ok(document.system.attributeBar, 'system.attributeBar não encontrado');
});

test('template Slayer possui os 7 atributos e snapshots 1 e 3', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const source = JSON.stringify(template);

    for (const attribute of ['vit', 'dex', 'for', 'car', 'fdv', 'int', 'sab']) {
        assert.match(source, new RegExp(`"${attribute}_nvl1"`));
        assert.match(source, new RegExp(`"${attribute}_nvl3"`));
    }
});

test('template Slayer não expõe o botão de snapshot Atributos', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const source = JSON.stringify(template.system.body);

    assert.doesNotMatch(source, /NAAttrLevel00001/);
    assert.match(source, /atr_vit_valor/);
});

test('template Slayer tem attributeBar com barras de PDV e PDR namespaced', () => {
    const document = JSON.parse(fs.readFileSync(templatePath, 'utf8'));

    assert.equal(document.system.attributeBar.pdv_slayer_barra?.value, '${pdv_slayer_atual_num}$');

    assert.equal(document.system.attributeBar.pdv_slayer_barra?.max, '${pdv_slayer_maximo_num}$');

    assert.equal(document.system.attributeBar.pdr_slayer_barra?.value, '${pdr_slayer_atual_num}$');

    assert.equal(document.system.attributeBar.pdr_slayer_barra?.max, '${pdr_slayer_maximo_num}$');
});

test('template Slayer oficial tem hidden com deslocamento e fôlego calculados', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const hidden = new Map(template.system.hidden.map((entry) => [entry.name, entry.value]));

    assert.ok(hidden.has('deslocamento_slayer'), 'deslocamento_slayer não encontrado');

    assert.ok(hidden.has('folego_slayer_maximo'), 'folego_slayer_maximo não encontrado');
});

test('template Slayer preserva as abas oficiais Combate e Config/Dados', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    let tabbedPanel = null;

    function walk(node) {
        if (!node || typeof node !== 'object') return;

        if (!tabbedPanel && node.type === 'tabbedPanel') {
            tabbedPanel = node;
        }

        Object.values(node).forEach(walk);
    }

    walk(template.system.body);

    assert.ok(tabbedPanel, 'tabbedPanel não encontrado');

    const tabKeys = tabbedPanel.contents.map((entry) => entry.key);

    assert.ok(tabKeys.includes('combat_slayer_tab'), 'Aba Combate não encontrada');

    assert.ok(tabKeys.includes('configs_tab'), 'Aba Config/Dados não encontrada');
});

test('template Slayer preserva o dropdown que escolhe DEX ou FOR para Acerto', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    let acerto = null;

    function walk(node) {
        if (!node || typeof node !== 'object') return;

        if (node.key === 'acerto_label') {
            acerto = node;
        }

        Object.values(node).forEach(walk);
    }

    walk(template.system);

    assert.ok(acerto, 'Dropdown acerto_label não encontrado');
    assert.equal(acerto.type, 'select');
    assert.equal(acerto.label, 'Escolha como Acerta');
    assert.equal(acerto.defaultValue, 'acerto_label_escolha');

    assert.deepEqual(
        acerto.options.map(({ key, value }) => ({ key, value })),
        [
            {
                key: 'acerto_label_escolha',
                value: 'Escolha',
            },
            {
                key: 'acerto_label_dex',
                value: 'DEX',
            },
            {
                key: 'acerto_label_for',
                value: 'FOR',
            },
        ]
    );
});

test('dropdowns de Origem do Slayer listam as 7 origens oficiais nos dois ramos', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    function find(node, key, found = []) {
        if (Array.isArray(node)) return node.forEach((entry) => find(entry, key, found));
        if (!node || typeof node !== 'object') return found;
        if (node.key === key) found.push(node);
        Object.values(node).forEach((child) => find(child, key, found));
        return found;
    }

    const official = [
        'origem_aldeao',
        'origem_civilizado',
        'origem_criado_exterminador',
        'origem_isolado',
        'origem_descendente',
        'origem_tsuguko',
        'origem_mestre_uma_coisa',
    ];

    const homebrewDropdown = find(template.system, 'origem_dropdown');
    assert.equal(homebrewDropdown.length, 1);
    assert.deepEqual(
        homebrewDropdown[0].options.map(({ key }) => key),
        ['origem_escolha', ...official]
    );

    const vanillaDropdown = find(template.system, 'na_vanilla_origin');
    assert.equal(vanillaDropdown.length, 1);
    assert.deepEqual(vanillaDropdown[0].options.slice(1).map(({ key }) => key), official);
});

test('nível 14 oferece escolha exclusiva entre bônus de PDV e PDR nos hidden totals', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    let choice = null;

    function walk(node) {
        if (!node || typeof node !== 'object') return;

        if (node.key === 'nvl_14_bonus_choice') {
            choice = node;
        }

        Object.values(node).forEach(walk);
    }

    walk(template.system.body);

    assert.ok(choice, 'Dropdown nvl_14_bonus_choice não encontrado');

    assert.equal(choice.type, 'select');

    assert.equal(choice.visibilityFormula, "equalText(nvl_pj, 'nvl_14')");

    assert.deepEqual(
        choice.options.map(({ key, value }) => ({ key, value })),
        [
            {
                key: 'nenhum',
                value: 'Selecionar Bônus',
            },
            {
                key: 'pdv_vit3',
                value: 'PDV + VIT × 3',
            },
            {
                key: 'pdr_fdv2',
                value: 'PDR + FDV × 2',
            },
        ]
    );

    const hidden = new Map(template.system.hidden.map((entry) => [entry.name, entry.value]));

    assert.equal(
        hidden.get('pdv_slayer_total'),
        "${(pdv_slayer_total_conta+(equalText(nvl_14_bonus_choice, 'pdv_vit3') ? atr_vit_valor_config*3 : 0))-pdv_slayer_dano_ferida}$"
    );

    const pdr = hidden.get('pdr_slayer_total');
    assert.match(pdr, /equalText\(nvl_14_bonus_choice, 'pdr_fdv2'\) \? atr_fdv_valor_config\*2 : 0/);
    assert.match(pdr, /nvl_num >= 2 and equalText\(ref\('na_regras_classes', 0\) \? ref\('na_vanilla_class', ''\) : ref\('classe_escolhida', ''\), 'classe_usuario_de_duas_resp'\) and equalText\(ref\("resp_slayer_display_2", ""\), "resp_slayer_raposa"\)/);
});

test('template Slayer tem itens oficiais de perfil no header', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const headerKeys = [];

    function findKeys(node) {
        if (!node || typeof node !== 'object') return;

        if (node.key) {
            headerKeys.push(node.key);
        }

        Object.values(node).forEach(findKeys);
    }

    findKeys(template.system.header);

    assert.ok(headerKeys.includes('nvl_pj'), 'nvl_pj não encontrado no header');

    assert.ok(headerKeys.includes('idade'), 'idade não encontrada no header');

    for (const key of ['origem_dropdown', 'na_vanilla_origin', 'hab_escolhida', 'na_vanilla_ability',
        'classe_escolhida', 'na_vanilla_class', 'metal_escolhido', 'na_vanilla_metal']) {
        assert.ok(headerKeys.includes(key), `${key} pertence ao cabeçalho da ficha`);
    }

    assert.ok(
        headerKeys.includes('resp_slayer_display'),
        'resp_slayer_display não encontrado no header'
    );
});

test('template Slayer tem pelo menos 35 botões com macros estáveis', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const buttons = [];

    function walk(node) {
        if (!node || typeof node !== 'object') return;

        if (node.type === 'label' && node.rollMessage) {
            buttons.push(node);
        }

        Object.values(node).forEach(walk);
    }

    walk(template.system);

    assert.ok(buttons.length >= 35, `Esperados ao menos 35 botões; encontrados ${buttons.length}.`);

    for (const button of buttons) {
        assert.doesNotMatch(button.rollMessage, /return await/);

        assert.match(button.rollMessage, /return '';}%$/);

        assert.match(button.rollMessage, /actorUuid:entity\.uuid/);

        assert.match(
            button.rollMessage,
            /fromUuid\('Compendium\.night-assassins-csb-automation\.|api\?\./
        );
    }
});

test('template Slayer não expõe RESETAR FICHA nem chama resetSheet', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const serialized = JSON.stringify(template.system);

    assert.doesNotMatch(serialized, /na_slayer_reset_ficha|RESETAR FICHA|resetSheet/);
});

test('template Slayer tem itemContainer para armas e Formas', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const containers = new Map();

    function walk(node) {
        if (!node || typeof node !== 'object') return;

        if (node.type === 'itemContainer') {
            containers.set(node.key, node);
        }

        Object.values(node).forEach(walk);
    }

    walk(template.system.body);

    assert.ok(containers.has('inventario_slayer_armas'), 'inventario_slayer_armas não encontrado');

    assert.ok(
        containers.has('skills_slayer_respiracoes'),
        'skills_slayer_respiracoes não encontrado'
    );

    /*
     * Armas normais e especiais compartilham o mesmo ItemContainer.
     *
     * Não usamos mais templateFilter com NAWeaponTpl00001 porque:
     * - existem dois templates de arma;
     * - o CSB pode remapear IDs no World;
     * - inventario_categoria é o contrato semântico estável.
     */
    assert.deepEqual(containers.get('inventario_slayer_armas').templateFilter, []);

    assert.equal(
        containers.get('inventario_slayer_armas').itemFilterFormula,
        "item.inventario_categoria ? equalText(item.inventario_categoria, 'arma') : 0"
    );

    /*
     * Formas de Respiração continuam usando o template específico.
     */
    assert.deepEqual(containers.get('skills_slayer_respiracoes').templateFilter, [
        'NABreathTpl00001',
    ]);

    assert.equal(
        containers.get('skills_slayer_respiracoes').itemFilterFormula,
        "item.inventario_categoria ? equalText(item.inventario_categoria, 'respiracao') : 0"
    );
});

test('pacote CSB import segue o contrato de importação', () => {
    const document = JSON.parse(fs.readFileSync(csbPackagePath, 'utf8'));

    assert.equal(document.isCustomSystemExport, true);
    assert.equal(document.actors.length, 1);
    assert.equal(document.actors[0].id, 'NASlayerTpl00001');
    assert.deepEqual(document.items, []);
});

test('pacote CSB import contém template Slayer válido', () => {
    const document = JSON.parse(fs.readFileSync(csbPackagePath, 'utf8'));

    const actor = document.actors[0];

    assert.equal(actor.type, '_template');

    assert.ok(actor.data, 'actor.data não encontrado (formato CSB inválido)');

    assert.ok(actor.data.body, 'actor.data.body não encontrado');

    assert.ok(actor.data.header, 'actor.data.header não encontrado');

    assert.ok(actor.data.hidden, 'actor.data.hidden não encontrado');

    assert.ok(actor.data.attributeBar, 'actor.data.attributeBar não encontrado');
});

test('Slayer agrupa escolhas por variante sem misturar origem, habilidade, classe e metal', () => {
    const source = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8'))).system;
    const imported = JSON.parse(fs.readFileSync(csbPackagePath, 'utf8')).actors[0].data;
    for (const system of [source, imported]) {
        const tabs = system.body.contents.find(node => node.type === 'tabbedPanel').contents;
        const sections = tabs.find(node => node.key === 'habilidades_slayer_tab').contents;
        const panel = sections.find(node => node.type === 'panel' && node.title?.includes('ORIGEM HABILIDADES'));
        assert.equal(panel?.visibilityFormula,
            "not ref('na_regras_origens', 0) and not equalText(ref('origem_dropdown', 'origem_escolha'), 'origem_escolha')");
        const homebrew = system.header.contents.find(node => node.key === 'slayer_homebrew_choices');
        assert.equal(sections.some(node => node.key === 'slayer_homebrew_choices'), false, 'escolhas fora da aba Habilidades');
        assert.equal(sections.some(node => node.key === 'slayer_vanilla_choices'), false, 'sem modal de escolhas na ficha');
        assert.equal(homebrew.title, '');
        assert.equal(homebrew.visibilityFormula, '');
        assert.equal(homebrew.collapsible, false);
        assert.equal(homebrew.flow, 'grid-2');
        assert.deepEqual(homebrew.contents.map(({ key }) => key), [
            'origem_dropdown', 'na_vanilla_origin', 'hab_escolhida', 'na_vanilla_ability',
            'classe_escolhida', 'na_vanilla_class', 'metal_escolhido', 'na_vanilla_metal',
        ]);
        for (const [homebrewKey, vanillaKey, group] of [
            ['origem_dropdown', 'na_vanilla_origin', 'origens'], ['hab_escolhida', 'na_vanilla_ability', 'habilidades'],
            ['classe_escolhida', 'na_vanilla_class', 'classes'], ['metal_escolhido', 'na_vanilla_metal', 'metal'],
        ]) {
            const condition = `ref('na_regras_${group}', 0)`;
            const home = homebrew.contents.find(({ key }) => key === homebrewKey);
            const vani = homebrew.contents.find(({ key }) => key === vanillaKey);
            assert.ok(home.visibilityFormula.startsWith(`not ${condition}`));
            assert.equal(vani.visibilityFormula, condition);
            assert.equal(vani.type, 'select');
            assert.equal(vani.role, 0);
        }
    }
});

test('as fichas persistem as escolhas e flags de variantes em campos invisíveis do CSB', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));
    const imported = JSON.parse(fs.readFileSync(csbPackagePath, 'utf8')).actors[0].data;
    const others = ['npc', 'oni'].map(name => JSON.parse(fs.readFileSync(new URL(
        `../src/templates/actors/${name}-template.json`, import.meta.url
    ), 'utf8')).system);
    const ruleFields = [
        'na_rules_vanilla', 'na_regras_metal', 'na_regras_habilidades', 'na_regras_origens',
        'na_regras_status', 'na_regras_classes', 'na_regras_acoes', 'na_regras_dano',
        'na_regras_vida_morte', 'na_regras_respiracao', 'na_regras_progressao',
        'na_regras_propriedades_nitoryu', 'na_regras_propriedades_ryoto',
        'na_regras_propriedades_morote', 'na_regras_propriedades_acuidade',
        'na_regras_propriedades_concussao', 'na_regras_propriedades_manejavel',
        'na_regras_propriedades_municiada', 'na_regras_propriedades_precisao',
    ];
    // Slayer e NPC: as escolhas Vanilla (na_vanilla_*) são selects visíveis no cabeçalho, não
    // armazenamento oculto. No Oni, Origem e Classe também são visíveis; Metal e Habilidade seguem ocultos.

    assert.equal(template.system.hidden.length, 67 - ruleFields.length);
    for (const [system, expected] of [
        [template.system, ruleFields], [imported, ruleFields],
        [others[0], ruleFields], [others[1], [...ruleFields, 'na_vanilla_metal', 'na_vanilla_ability']],
    ]) {
        const names = system.hidden.map(({ name }) => name);
        const storage = system.header.contents.find(node => node.key === 'na_rule_selection_storage');
        assert.equal(new Set(names).size, names.length, 'hidden precisa manter names únicos');
        assert.equal(storage?.visibilityFormula, 'false');
        assert.deepEqual(storage.contents.map(node => node.key).sort(), [...expected].sort());
        for (const field of storage.contents) {
            assert.ok(!names.includes(field.key), `${field.key} não pode ser sobrescrito por uma fórmula`);
            assert.equal(field.type, field.key.startsWith('na_vanilla_') ? 'textField' : 'numberField');
            assert.equal(field.visibilityFormula, 'false');
        }
    }
});

test('classe Vanilla não exibe cartões de descrição Homebrew preservados na ficha', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));
    const hidden = new Map(template.system.hidden.map(({ name, value }) => [name, value]));
    const imported = JSON.parse(fs.readFileSync(csbPackagePath, 'utf8')).actors[0].data;
    const importedHidden = new Map(imported.hidden.map(({ name, value }) => [name, value]));

    assert.match(hidden.get('classe_min_nvl'), /^\$\{not ref\('na_regras_classes',0\)\?switchCase/u);
    assert.match(hidden.get('classe_min_nvl'), /:999\}\$$/u);
    assert.match(hidden.get('classe_min_nvl'), /switchCase\(classe_escolhida/u);
    assert.equal(importedHidden.get('classe_min_nvl'), hidden.get('classe_min_nvl'));
});

test('template Slayer tem hidden com atributos display', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const hiddenNames = template.system.hidden.map((entry) => entry.name);

    for (const attr of [
        'vit_display',
        'dex_display',
        'for_display',
        'car_display',
        'fdv_display',
        'int_display',
        'sab_display',
    ]) {
        assert.ok(hiddenNames.includes(attr), `${attr} não encontrado em hidden`);
    }
});

test('template Slayer tem hidden oficiais com PDV/PDR calculados', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const hiddenNames = template.system.hidden.map((entry) => entry.name);

    assert.ok(
        hiddenNames.includes('pdv_slayer_total_conta'),
        'pdv_slayer_total_conta não encontrado'
    );

    assert.ok(hiddenNames.includes('pdv_slayer_atual'), 'pdv_slayer_atual não encontrado');

    assert.ok(
        hiddenNames.includes('pdr_slayer_total_conta'),
        'pdr_slayer_total_conta não encontrado'
    );

    assert.ok(hiddenNames.includes('pdr_slayer_atual'), 'pdr_slayer_atual não encontrado');
});

test('template Slayer tem hidden com rank e nível', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const hiddenNames = template.system.hidden.map((entry) => entry.name);

    assert.ok(hiddenNames.includes('rank_atual'), 'rank_atual não encontrado');

    assert.ok(hiddenNames.includes('nvl_num'), 'nvl_num não encontrado');

    assert.ok(hiddenNames.includes('nvl_respiracao_num'), 'nvl_respiracao_num não encontrado');
});

test('template Slayer tem hidden com bônus de origem', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const hiddenNames = template.system.hidden.map((entry) => entry.name);

    assert.ok(
        hiddenNames.includes('origem_slayer_pdv_val'),
        'origem_slayer_pdv_val não encontrado'
    );

    assert.ok(
        hiddenNames.includes('origem_slayer_pdr_val'),
        'origem_slayer_pdr_val não encontrado'
    );
});

test('template Slayer tem hidden com bônus de metal', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const hiddenNames = template.system.hidden.map((entry) => entry.name);

    assert.ok(hiddenNames.includes('metal_acerto_bonus'), 'metal_acerto_bonus não encontrado');

    assert.ok(hiddenNames.includes('metal_esquiva_bonus'), 'metal_esquiva_bonus não encontrado');

    assert.ok(hiddenNames.includes('metal_dano_bonus'), 'metal_dano_bonus não encontrado');

    assert.ok(hiddenNames.includes('metal_bloqueio_bonus'), 'metal_bloqueio_bonus não encontrado');

    const hidden = name => template.system.hidden.find(entry => entry.name === name);
    for (const metal of ['metal_entardecer', 'metal_preto']) {
        assert.match(
            hidden('metal_bloqueio_bonus').value,
            new RegExp(`na_vanilla_metal.*${metal}`),
            `Bônus de Bloqueio Vanilla do ${metal} precisa aparecer na ficha`
        );
    }
    assert.match(
        hidden('metal_slayer_pdr_bonus').value,
        /na_vanilla_metal.*metal_preto.*\? 1 : 0/,
        'Metal Preto Vanilla precisa somar +1 PDR máximo'
    );
});

test('classe Vanilla exibe o efeito do livro na ficha', () => {
    const text = JSON.stringify(
        unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')))
    );
    assert.match(text, />CLASSE<\/span>/);
    assert.doesNotMatch(text, /CLASSE VANILLA/);
    assert.match(text, /'nvl_6'\)\s*\?\s*'Tsuchinoto'/);
    assert.doesNotMatch(text, /Suchinoto/);
    for (const key of [
        'slayer_classe_vanilla_mb',
        'slayer_classe_vanilla_veneno',
        'slayer_classe_vanilla_kakushi',
        'slayer_classe_vanilla_companheiro',
        'slayer_classe_vanilla_duas_resp',
    ]) {
        assert.ok(text.includes(key), `${key} ausente`);
    }
    assert.match(text, /Injeção de Adrenalina/);
    assert.match(text, /secundária desbloqueia nos níveis 2, 6, 10 e 14/);
});

test('template Slayer declara as keys persistentes oficiais de Marca', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const componentKeys = new Set();

    function walk(node) {
        if (!node || typeof node !== 'object') return;

        if (typeof node.type === 'string' && typeof node.key === 'string' && node.key) {
            componentKeys.add(node.key);
        }

        Object.values(node).forEach(walk);
    }

    walk(template.system);

    for (const key of ['marca_dano_dados', 'marca_dano_faces', 'marca_dano_necrotico_dados']) {
        assert.ok(componentKeys.has(key), `${key} deve existir como componente persistente`);
    }
});

test('template Slayer tem hidden com bônus de habilidade', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    const hiddenNames = template.system.hidden.map((entry) => entry.name);

    assert.ok(
        hiddenNames.includes('hab_slayer_pdr_por_nivel'),
        'hab_slayer_pdr_por_nivel não encontrado'
    );

    assert.ok(hiddenNames.includes('hab_acerto_bonus'), 'hab_acerto_bonus não encontrado');

    assert.ok(hiddenNames.includes('hab_bloqueio_bonus'), 'hab_bloqueio_bonus não encontrado');

    assert.ok(hiddenNames.includes('hab_esquiva_bonus'), 'hab_esquiva_bonus não encontrado');
});

test('template Slayer tem body com contents', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    assert.ok(Array.isArray(template.system.body.contents), 'body.contents não é array');

    assert.ok(template.system.body.contents.length > 0, 'body.contents está vazio');
});

test('template Slayer tem header com contents', () => {
    const template = unwrapSlayerTemplate(JSON.parse(fs.readFileSync(templatePath, 'utf8')));

    assert.ok(Array.isArray(template.system.header.contents), 'header.contents não é array');

    assert.ok(template.system.header.contents.length > 0, 'header.contents está vazio');
});

test('Oni escolhe Origem e Classe Vanilla no cabeçalho, sem botão Regras da Mesa na ficha', () => {
    const oni = JSON.parse(fs.readFileSync(new URL('../src/templates/actors/oni-template.json', import.meta.url), 'utf8')).system;
    const all = [];
    (function walk(node) {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) return node.forEach(walk);
        all.push(node);
        Object.values(node).forEach(walk);
    })(oni);
    assert.equal(all.some(node => node.key === 'oni_rules_vanilla'), false, 'Regras da Mesa só nas configurações do módulo');
    assert.equal(all.some(node => String(node.rollMessage ?? '').includes('openRulesTableManager')), false);
    const panel = oni.header.contents.find(node => node.key === 'oni_escolhas_vanilla');
    assert.deepEqual(panel.contents.map(({ key }) => key), ['na_vanilla_origin', 'na_vanilla_class']);
    assert.deepEqual(panel.contents.map(({ visibilityFormula }) => visibilityFormula),
        ["ref('na_regras_origens', 0)", "ref('na_regras_classes', 0)"]);
    const vanilla = JSON.parse(fs.readFileSync(new URL('../catalogs/rules-vanilla.json', import.meta.url), 'utf8'));
    assert.deepEqual(panel.contents[0].options.slice(1).map(({ key }) => key), Object.keys(vanilla.oniOrigin));
    assert.deepEqual(panel.contents[1].options.slice(1).map(({ key }) => key), Object.keys(vanilla.oniClass));
    assert.equal(oni.hidden.some(({ name }) => ['na_vanilla_origin', 'na_vanilla_class'].includes(name)), false);
});
