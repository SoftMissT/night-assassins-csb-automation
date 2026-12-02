import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { makeActor } from './fixtures/actor.mjs';
import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';

import {
    isSpecialWeaponAwakened,
    normalizeYamatoSide,
    openSpecialWeaponAbilities,
    rankAtLeast,
    yamatoOrochiBonusState,
} from '../scripts/special-weapon-service.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Habilidades cadastra e edita na arma especial do mundo e preserva o registro anterior', async (t) => {
    const previous = { game: globalThis.game, foundry: globalThis.foundry, ui: globalThis.ui, canvas: globalThis.canvas };
    t.after(() => Object.assign(globalThis, previous));
    const key = 'arma_especial_habilidades_json';
    const official = { nome: 'Original', efeito: 'Regra preexistente' };
    const props = { arma_categoria: 'especial', [key]: JSON.stringify({ original: official }) };
    const writes = [];
    const item = {
        name: 'Lâmina <do Norte>', isOwner: true, system: { props },
        async update(patch) {
            props[key] = patch[`system.props.${key}`];
            writes.push(patch);
        },
    };
    let fields = { nome0: ' Corte ', efeito0: ' +1 no teste <manual> ' };
    let config;
    globalThis.canvas = {};
    globalThis.game = { user: { isGM: false } };
    globalThis.ui = { notifications: { warn: message => assert.fail(message), info() {} } };
    globalThis.foundry = { utils: { randomID: () => 'registro' }, applications: { api: { DialogV2: { async wait(options) {
        config = options;
        const button = options.buttons.find(entry => entry.action === (fields ? 'salvar' : 'cancelar'));
        return button.callback(null, { form: { elements: Object.fromEntries(
            Object.entries(fields ?? {}).map(([name, value]) => [name, { value }]),
        ) } }) ?? button.action;
    } } } } };

    await openSpecialWeaponAbilities({ item });
    assert.match(config.content, /Original/);
    assert.deepEqual(JSON.parse(props[key]), { original: official, custom_registro: { nome: 'Corte', efeito: '+1 no teste <manual>', manual: true } });
    fields = { nome0: 'Corte II', efeito0: 'Nova regra', nome1: '', efeito1: '' };
    await openSpecialWeaponAbilities({ item });
    assert.match(config.content, /\+1 no teste &lt;manual&gt;/);
    assert.equal(JSON.parse(props[key]).custom_registro.nome, 'Corte II');
    fields = null;
    await openSpecialWeaponAbilities({ item });
    item.isOwner = false;
    await openSpecialWeaponAbilities({ item });
    assert.doesNotMatch(config.content, /Nova habilidade/);
    assert.match(config.content, /Corte II/);
    assert.equal(writes.length, 2);

    item.isOwner = true;
    props[key] = JSON.stringify([official]);
    fields = { nome0: 'Sopro', efeito0: 'Efeito manual' };
    await openSpecialWeaponAbilities({ item });
    assert.deepEqual(JSON.parse(props[key]), [official, { nome: 'Sopro', efeito: 'Efeito manual', manual: true }]);
});

test('Habilidade com dano abre o diálogo canônico com a fórmula, o tipo e a ação salvos', async (t) => {
    const globals = ['game', 'foundry', 'ui', 'canvas', 'Roll', 'ChatMessage', 'fromUuid'];
    const previous = Object.fromEntries(globals.map(key => [key, globalThis[key]]));
    t.after(() => Object.assign(globalThis, previous));
    setupFoundryMocks();

    const warnings = [];
    const actorUpdates = [];
    const actor = makeActor({ props: { nome_slayer: 'Caçador' }, update: async patch => actorUpdates.push(patch) });
    actor.documentName = 'Actor';
    const key = 'arma_especial_habilidades_json';
    const item = {
        name: 'Lâmina', isOwner: true, parent: actor, system: { props: { arma_categoria: 'especial' } },
        async update(patch) { this.system.props[key] = patch[`system.props.${key}`]; },
    };
    foundry.utils = { randomID: () => 'registro' };
    ui.notifications.warn = message => warnings.push(message);
    const saveFields = { nome0: 'Corte', efeito0: 'Lâmina de energia', dado0: '2d6', fixo0: '3', atributo0: 'fdv', tipo0: 'cortante', acao0: 'especial' };
    foundry.applications.api.DialogV2.wait = async config => {
        assert.match(config.content, /name="dado0"/u);
        return config.buttons.find(entry => entry.action === 'salvar').callback(null, { form: {
            elements: Object.fromEntries(Object.entries(saveFields).map(([name, value]) => [name, { value }])),
        } });
    };
    await openSpecialWeaponAbilities({ item });
    const data = JSON.parse(item.system.props[key]);
    assert.deepEqual(data.custom_registro.dano, {
        dado: '2d6', fixo: 3, attrs: ['fdv'], tiposDano: ['cortante'], tipoAcao: 'especial',
    });

    let damageDialogs = 0;
    const pressUse = async (config, { losePermission = false, unsaved = false } = {}) => {
        assert.match(config.content, /data-na-ability-damage="0"/u);
        let selectDamage;
        const button = { dataset: { naAbilityDamage: '0' }, addEventListener: (_type, callback) => { selectDamage = callback; } };
        const form = { addEventListener() {}, elements: { nome0: { value: 'Corte' } } };
        let closed = false;
        const dialog = {
            close() { closed = true; },
            element: { querySelector: () => form, querySelectorAll: () => [button] },
        };
        config.render(null, dialog);
        if (losePermission) actor.isOwner = false;
        if (unsaved) form.elements.nome0.value = 'Corte alterado';
        selectDamage();
        assert.equal(closed, !unsaved);
        return undefined;
    };
    const expectDamageDialog = config => {
        damageDialogs++;
        assert.equal(config.window.title, 'Rolar Dano: Night Assassins');
        assert.match(config.content, /value="2d6"/u);
        assert.match(config.content, /class="na-fixo-inp"[^>]*value="3"/u);
        assert.match(config.content, /class="na-attr-chk"[^>]*value="fdv"[^>]*checked/u);
        assert.match(config.content, /class="na-dano-chk"[^>]*value="cortante"[^>]*checked/u);
        assert.match(config.content, /value="especial" selected/u);
    };
    foundry.applications.api.DialogV2.wait = async config => {
        if (config.window.title === 'Habilidades da Arma Especial') return pressUse(config);
        expectDamageDialog(config);
        return { cancelled: true };
    };
    await openSpecialWeaponAbilities({ item });
    assert.equal(damageDialogs, 1);
    assert.deepEqual(actorUpdates, []);

    foundry.applications.api.DialogV2.wait = config => pressUse(config, { unsaved: true });
    await openSpecialWeaponAbilities({ item });
    assert.match(warnings.at(-1), /Salve as alterações/u);
    assert.equal(damageDialogs, 1);

    foundry.applications.api.DialogV2.wait = config => pressUse(config, { losePermission: true });
    await openSpecialWeaponAbilities({ item });
    assert.match(warnings.at(-1), /portador/u);
    assert.deepEqual(actorUpdates, []);

    actor.isOwner = true;
    game.user.isGM = true;
    const targetUpdates = [];
    const target = makeActor({ id: 'oni', props: { nome_oni: 'Oni' }, update: async patch => targetUpdates.push(patch) });
    game.user.targets = new Set([{ actor: target }]);
    const formulas = [];
    Roll.create = formula => {
        formulas.push(formula);
        return { evaluate: async () => ({ total: 10, dice: [] }) };
    };
    ChatMessage.create = async data => data;
    foundry.applications.api.DialogV2.wait = async config => {
        if (config.window.title === 'Habilidades da Arma Especial') return pressUse(config);
        if (config.window.title === 'Dano ou Cura?') return 'dano';
        if (config.window.title === 'Autorizar dano no inimigo') return {
            approved: true, normalDamage: 10, woundDamage: 0, appliedDamage: 10, damageTypes: ['cortante'],
        };
        expectDamageDialog(config);
        return { nome: 'Corte', entradas: [{ dado: '2d6', fixo: 3, selAttrs: ['fdv'], selTiposDano: ['cortante'], tipoAcao: 'especial' }] };
    };
    await openSpecialWeaponAbilities({ item });
    assert.deepEqual(formulas, ['2d6 + 3 + 1']);
    assert.equal(JSON.parse(actorUpdates.at(-1)['system.props.acoes_slayer_dados']).turn.especial, 1);
    assert.equal(targetUpdates.at(-1)['system.props.pdv_oni_dano_tomado'], 10);
});

test('Yamato normaliza lado ativo', () => {
    assert.equal(normalizeYamatoSide('Forseti'), 'forseti');
    assert.equal(normalizeYamatoSide('Yamata no Orochi'), 'orochi');
    assert.equal(normalizeYamatoSide('definido pelo Teste 1 da Cerimônia'), '');
});

test('Yamato só usa habilidades do despertar fora do estado selado', () => {
    assert.equal(isSpecialWeaponAwakened({ arma_especial_estado_atual: 'Selada' }), false);
    assert.equal(isSpecialWeaponAwakened({ arma_especial_estado_atual: 'Selado' }), false);
    assert.equal(
        isSpecialWeaponAwakened({ arma_especial_estado_atual: 'Primeiro Despertar' }),
        true
    );
    assert.equal(
        isSpecialWeaponAwakened({ arma_especial_estado_atual: 'Despertar Verdadeiro' }),
        true
    );
});

test('tabela mecânica de Oito Gargantas segue as Marcas do Demônio', () => {
    assert.deepEqual(yamatoOrochiBonusState(0), { marks: 0, bonus: 1, wound: 0 });
    assert.deepEqual(yamatoOrochiBonusState(2), { marks: 2, bonus: 2, wound: 1 });
    assert.deepEqual(yamatoOrochiBonusState(4), { marks: 4, bonus: 3, wound: 1 });
    assert.deepEqual(yamatoOrochiBonusState(6), { marks: 6, bonus: 4, wound: 2 });
    assert.deepEqual(yamatoOrochiBonusState(7), { marks: 7, bonus: 5, wound: 2 });
});

test('Corte do Julgamento é liberado a partir do Rank B', () => {
    assert.equal(rankAtLeast('C', 'B'), false);
    assert.equal(rankAtLeast('B', 'B'), true);
    assert.equal(rankAtLeast('SS', 'B'), true);
});

test('fonte da Yamato separa contador de Marcas da tabela de regras', () => {
    const source = JSON.parse(
        fs.readFileSync(
            path.join(
                repoRoot,
                'data',
                'catalog-source',
                'weapons',
                'especiais',
                'yamato-weapon.json'
            ),
            'utf8'
        )
    );
    const props = source.system.props;
    assert.equal(props.arma_marcas_demonio, 0);
    assert.equal(typeof props.arma_marcas_demonio_tabela, 'object');
    assert.equal(props.arma_marcas_demonio_tabela['7+'].includes('Desvantagem'), true);
});

test('template especial expõe ataque runtime e painel de habilidades', () => {
    const template = JSON.parse(
        fs.readFileSync(
            path.join(repoRoot, 'src', 'templates', 'items', 'special-slayer-weapon-template.json'),
            'utf8'
        )
    );
    const serialized = JSON.stringify(template);
    assert.match(serialized, /rollSpecialWeaponItem/);
    assert.match(serialized, /openSpecialWeaponAbilities/);
    assert.match(serialized, /arma_especial_habilidades_ui/);
    assert.match(serialized, /arma_marcas_demonio_tabela_json/);
});

test('builder publica contratos runtime especiais', () => {
    const source = fs.readFileSync(
        path.join(repoRoot, 'tools', 'build-weapon-sources.mjs'),
        'utf8'
    );
    for (const key of [
        'arma_especial_habilidades_json',
        'arma_especial_rank_effects_json',
        'arma_especial_integracao_json',
        'dupla_alma_vinculo_json',
        'dupla_alma_cerimonia_json',
        'arma_marcas_demonio_tabela_json',
        'arma_especial_despertar_runtime_json',
    ]) {
        assert.match(source, new RegExp(key));
    }
});

test('hit-service aceita bônus/ação/perfil forçados pelo runtime especial', () => {
    const source = fs.readFileSync(path.join(repoRoot, 'scripts', 'hit-service.mjs'), 'utf8');
    assert.match(source, /options\.bonus/);
    assert.match(source, /options\.forceActionType/);
    assert.match(source, /options\.requiredWeaponProfileIndex/);
});

test('damage-service injeta e consome pending de arma especial', () => {
    const source = fs.readFileSync(path.join(repoRoot, 'scripts', 'damage-service.mjs'), 'utf8');
    assert.match(source, /specialWeaponPendingForAttack/);
    assert.match(source, /applySpecialWeaponHitEffects/);
    assert.match(source, /clearSpecialWeaponPending/);
    assert.match(source, /specialWeaponItem/);
    assert.match(source, /availableModes\.length > 1 && !specialWeaponItem/);
});


test('main registra e expõe o runtime especial', () => {
    const source = fs.readFileSync(path.join(repoRoot, 'scripts', 'main.mjs'), 'utf8');
    assert.match(source, /registerSpecialWeaponRuntime/);
    assert.match(source, /openSpecialWeaponAbilities/);
    assert.match(source, /rollSpecialWeaponItem/);
    assert.match(source, /useSpecialWeaponAbility/);
});

test('damage-service delega ataque com pending para o runtime especial', () => {
    const source = fs.readFileSync(path.join(repoRoot, 'scripts', 'damage-service.mjs'), 'utf8');
    assert.match(source, /const specialPending = specialWeaponPendingForAttack\(actor, item\)/);
    assert.match(source, /rollSpecialWeaponItem/);
});
