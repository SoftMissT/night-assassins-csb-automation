import test from 'node:test';
import assert from 'node:assert/strict';
import { registerSettings, SETTINGS } from '../scripts/settings.mjs';
import {
    buildVanillaSelectionPatch,
    effectiveRulesAbility,
    getRuleSelection,
    getRulesProfile,
    isHomebrewExtra,
    isRulesStatusSelectable,
    openRulesProfileManager,
    preserveVanillaSelectionsOnTemplateReload,
    ruleStatusCatalog,
    ruleVariant,
    sheetRuleFlags,
    vanillaClassFromHomebrew,
    vanillaClassRank,
    vanillaDerivedBonuses,
    vanillaRuleCatalog,
    vanillaRuleSelection,
} from '../scripts/rules-profile.mjs';

test('atualizar template CSB preserva as escolhas Vanilla gravadas abaixo dos defaults computados', () => {
    const fields = ['na_vanilla_origin', 'na_vanilla_ability'];
    const actor = {
        system: { hidden: fields.map(name => ({ name, value: '' })) },
        toObject: () => ({ system: { props: {
            na_vanilla_origin: 'origem_aldeao', na_vanilla_ability: 'hab_escolhida_audicao',
            na_vanilla_metal: 'metal_preto',
        } } }),
    };
    const changes = { system: { hidden: [], props: {
        na_vanilla_origin: '', na_vanilla_ability: '', na_vanilla_metal: 'metal_despertar',
    } } };
    preserveVanillaSelectionsOnTemplateReload(actor, changes);
    assert.deepEqual(changes.system.props, {
        na_vanilla_origin: 'origem_aldeao', na_vanilla_ability: 'hab_escolhida_audicao',
        na_vanilla_metal: 'metal_despertar',
    });
    const ordinary = { system: { props: { na_vanilla_origin: '' } } };
    preserveVanillaSelectionsOnTemplateReload(actor, ordinary);
    assert.equal(ordinary.system.props.na_vanilla_origin, '');
});

test('registra só o perfil legado oculto; o seletor Regras da Mesa saiu', () => {
    const previous = globalThis.game;
    const previousFoundry = globalThis.foundry;
    try {
        const registered = new Map();
        const menus = new Map();
        globalThis.foundry = { applications: { api: { ApplicationV2: class {} } } };
        globalThis.game = { settings: {
            register(_id, key, options) { registered.set(key, options); },
            registerMenu(_id, key, options) { menus.set(key, options); },
            get(_id, key) { return key === SETTINGS.rulesProfile ? 'vanilla' : undefined; },
        } };
        registerSettings();
        assert.equal(menus.size, 0);
        assert.equal(registered.has(SETTINGS.rulesSelection), false);
        const legacy = registered.get(SETTINGS.rulesProfile);
        assert.equal(legacy.scope, 'world');
        assert.equal(legacy.config, false);
        assert.equal(legacy.default, 'vanilla');
        assert.deepEqual(Object.keys(legacy.choices), ['vanilla', 'homebrew']);
        assert.equal(getRulesProfile(), 'vanilla');
        assert.equal(effectiveRulesAbility({ hab_escolhida: 'hab_escolhida_tato', na_vanilla_ability: 'hab_escolhida_audicao' }),
            'hab_escolhida_audicao');
        assert.equal(effectiveRulesAbility({ hab_escolhida: 'hab_escolhida_audicao' }), '');
    } finally { globalThis.game = previous; globalThis.foundry = previousFoundry; }
});

test('catálogo separa origens e classes e mantém a progressão das fontes oficiais', () => {
    assert.equal(Object.keys(vanillaRuleCatalog('origin')).length, 7);
    assert.equal(Object.keys(vanillaRuleCatalog('origin', 'oni')).length, 6);
    assert.equal(Object.keys(vanillaRuleCatalog('class', 'oni')).length, 3);
    const classes = vanillaRuleCatalog('class');
    assert.equal(Object.keys(classes).length, 5);
    assert.equal(classes.classe_kakushi.page, 11);
    assert.equal(classes.classe_companheiro_oni.source, 'supplement');
    assert.deepEqual(classes.classe_usuario_de_duas_resp.secondaryLevels, [2, 6, 10, 14]);
    assert.equal(vanillaRuleCatalog('origin').origem_aldeao.pdvBase, 12);
    assert.equal(vanillaClassRank('nvl_3'), null);
    assert.equal(vanillaClassRank('nvl_4'), 'C');
    assert.equal(vanillaClassRank('nvl_12'), 'SS');
    assert.equal(vanillaClassRank(3, 'oni'), 'C');
    assert.equal(vanillaClassRank(11, 'oni'), 'B');
    assert.equal(vanillaClassRank(12, 'oni'), 'A');
});

test('metais e habilidades base exigem o contexto da rolagem', () => {
    const props = {
        na_vanilla_metal: 'metal_alvorada', na_vanilla_ability: 'hab_escolhida_audicao',
        metal_escolhido: 'metal_dourada', hab_escolhida: 'hab_escolhida_visao',
    };
    assert.deepEqual(vanillaDerivedBonuses(props), []);
    assert.deepEqual(vanillaDerivedBonuses(props, { isAttack: true }), []);
    assert.deepEqual(vanillaDerivedBonuses(props, { isAttack: true, isTechnique: true, dealsDamage: true })
        .map(({ channel, value }) => [channel, value]), [['acerto', 1]]);
    assert.deepEqual(vanillaDerivedBonuses(props, { testAttribute: 'CAR' }).map(({ channel, value }) => [channel, value]), [['teste', 1]]);
    assert.deepEqual(vanillaDerivedBonuses({ ...props, na_vanilla_metal: 'metal_serenidade' },
        { isTechnique: true, actionType: 'reacao', channel: 'bloqueio' })
        .map(({ channel, value }) => [channel, value]), [['bloqueio', 2]]);
    assert.deepEqual(vanillaDerivedBonuses({ na_vanilla_ability: 'hab_escolhida_tato' }, { channel: 'esquiva' }), []);
    assert.equal(vanillaDerivedBonuses({ na_vanilla_ability: 'hab_escolhida_tato' },
        { channel: 'esquiva', surpriseDefense: true })[0].value, 1);
});

test('Marechi usa nível do NPC e Metal Preto aplica o bônus; a seleção exige Descendente', () => {
    const props = { npc_nivel: 5, na_vanilla_ability: 'hab_escolhida_marechi', na_vanilla_metal: 'metal_preto' };
    assert.equal(vanillaRuleSelection(props, 'metal')?.key, 'metal_preto');
    assert.equal(vanillaDerivedBonuses(props).reduce((sum, { value }) => sum + value, 0), 6);
    props.na_vanilla_origin = 'origem_descendente';
    assert.equal(vanillaDerivedBonuses(props).reduce((sum, { value }) => sum + value, 0), 6);
    const defended = vanillaDerivedBonuses(props, { defenseAgainstAttack: true });
    assert.equal(defended.reduce((sum, { value }) => sum + value, 0), 7);
    assert.equal(buildVanillaSelectionPatch({ metal: 'metal_preto', origin: 'origem_isolado' }).ok, false);
    assert.equal(buildVanillaSelectionPatch({ metal: 'metal_preto', origin: 'origem_descendente' }).ok, true);
    assert.equal(buildVanillaSelectionPatch({ metal: 'metal_dourada' }).ok, false);
    assert.equal(buildVanillaSelectionPatch({ origin: 'origem_aldeao' }, 'oni').ok, false);
});

test('vanilla limita novos status e mantém os ativos anteriores removíveis', () => {
    const vanilla = ruleStatusCatalog({ active: ['distraido'] }).map(entry => entry.key);
    assert.ok(vanilla.includes('sangramento'));
    assert.ok(vanilla.includes('distraido'));
    assert.ok(!vanilla.includes('desorientado'));
    assert.equal(isRulesStatusSelectable('distraido'), false);
    assert.equal(isRulesStatusSelectable('sangramento'), true);
});

test('regras estritas: variante sempre vanilla, extras nunca ligam e seleção é completa', () => {
    const previous = globalThis.game;
    try {
        globalThis.game = { settings: { get: () => JSON.stringify({ metal: 'homebrew', raposa: true }) } };
        assert.equal(ruleVariant('metal'), 'vanilla');
        assert.equal(ruleVariant('habilidades'), 'vanilla');
        assert.equal(ruleVariant('propriedades'), null);
        assert.equal(ruleVariant('nitoryu'), 'vanilla');
        assert.equal(ruleVariant('desconhecido'), null);
        for (const key of ['raposa', 'sonhos', 'sojutsu', 'olhos_escarlate', 'veus', 'corrente'])
            assert.equal(isHomebrewExtra(key), false, key);
        const selection = getRuleSelection();
        assert.equal(selection.metal, 'vanilla');
        assert.equal(selection.classes, 'vanilla');
        assert.equal(selection.propriedades.nitoryu, 'vanilla');
        assert.equal(selection.propriedades.sojutsu, false);
        assert.equal(getRuleSelection('sojutsu'), false);
        assert.equal(getRuleSelection('metal'), 'vanilla');
        assert.equal(getRuleSelection('inexistente'), undefined);
        assert.equal(getRulesProfile(), 'vanilla');
        const flags = sheetRuleFlags();
        assert.equal(flags.na_regras_metal, 1);
        assert.equal(flags.na_regras_propriedades_nitoryu, 1);
        assert.equal(flags.na_rules_vanilla, 1);
    } finally { globalThis.game = previous; }
});

test('classe Homebrew migra para a escolha Vanilla quando as chaves coincidem', () => {
    assert.equal(vanillaClassFromHomebrew({ classe_escolhida: 'classe_mb' }), 'classe_mb');
    assert.equal(
        vanillaClassFromHomebrew({ classe_escolhida: 'classe_mb', na_vanilla_class: 'classe_kakushi' }),
        ''
    );
    assert.equal(vanillaClassFromHomebrew({ classe_escolhida: 'classe_mb' }, 'oni'), '');
    assert.equal(vanillaClassFromHomebrew({ classe_escolhida: 'classe_inexistente' }), '');
});

test('Salvar na ficha grava somente as escolhas vanilla e fechar não grava', async () => {
    const previous = { game: globalThis.game, foundry: globalThis.foundry };
    const saved = [];
    const actor = {
        isOwner: true,
        system: { props: { npc_nome: 'NPC', metal_escolhido: 'metal_rosa', hab_escolhida: 'hab_escolhida_tsuyoi' } },
        async update(patch) { saved.push(patch); },
    };
    try {
        globalThis.game = { user: { isGM: false }, settings: { get: () => 'vanilla' } };
        let action = 'close';
        globalThis.foundry = { applications: { api: { DialogV2: { async wait(config) {
            assert.match(config.content, /Metal da Alvorada/);
            assert.match(config.content, /Kakushi/);
            return config.buttons.find(button => button.action === action).callback(null, { form: { elements: {
                metal: { value: 'metal_despertar' }, ability: { value: 'hab_escolhida_audicao' },
                origin: { value: 'origem_aldeao' }, class: { value: 'classe_kakushi' },
            } } });
        } } } } };
        await openRulesProfileManager({ actor });
        assert.deepEqual(saved, []);
        action = 'save';
        await openRulesProfileManager({ actor });
        assert.deepEqual(saved, [{
            'system.props.na_vanilla_metal': 'metal_despertar',
            'system.props.na_vanilla_ability': 'hab_escolhida_audicao',
            'system.props.na_vanilla_origin': 'origem_aldeao',
            'system.props.na_vanilla_class': 'classe_kakushi',
        }]);
    } finally { Object.assign(globalThis, previous); }
});

test('escolhas Oni não oferecem habilidade e formação inválida não grava', async () => {
    const previous = { game: globalThis.game, foundry: globalThis.foundry, ui: globalThis.ui };
    const updates = [];
    const actor = {
        name: 'Oni de QA', isOwner: true,
        system: { props: { nome_oni: 'Oni', oni_especializacao_id: 'oni_especializacao_titan' } },
        async update(patch) { updates.push(patch); },
    };
    try {
        globalThis.game = { user: { isGM: true } };
        globalThis.ui = { notifications: { info() {}, warn: assert.fail } };
        globalThis.foundry = { applications: { api: { DialogV2: { async wait(config) {
            assert.match(config.content, /Titan/);
            assert.match(config.content, /Mestre da Recuperação/);
            assert.doesNotMatch(config.content, /name="ability"/u);
            return config.buttons.find(button => button.action === 'save')
                .callback(null, { form: { elements: {
                    metal: { value: '' }, origin: { value: '' },
                    class: { value: 'oni_especializacao_titan' },
                } } });
        } } } } };
        const result = await openRulesProfileManager({ actor });
        assert.equal(result.ok, true);
        assert.deepEqual(updates, [{
            'system.props.na_vanilla_metal': '',
            'system.props.na_vanilla_origin': '',
            'system.props.na_vanilla_class': 'oni_especializacao_titan',
        }]);
    } finally { Object.assign(globalThis, previous); }
});

test('perfil Vanilla rejeita Metal Preto sem Descendente sem atualizar a ficha', async () => {
    const previous = { game: globalThis.game, foundry: globalThis.foundry, ui: globalThis.ui };
    const updates = [];
    const warnings = [];
    const actor = {
        name: 'Slayer de QA', isOwner: true,
        system: { template: 'naslayertpl00001', props: { nvl_pj: 'nvl_3' } },
        async update(patch) { updates.push(patch); },
    };
    try {
        globalThis.game = { user: { isGM: true } };
        globalThis.ui = { notifications: { info() {}, warn: value => warnings.push(value) } };
        globalThis.foundry = { applications: { api: { DialogV2: { async wait(config) {
            return config.buttons.find(button => button.action === 'save')
                .callback(null, { form: { elements: {
                    metal: { value: 'metal_preto' }, origin: { value: 'origem_aldeao' },
                    ability: { value: '' }, class: { value: '' },
                } } });
        } } } } };
        await openRulesProfileManager({ actor });
        assert.deepEqual(updates, []);
        assert.match(warnings[0], /Metal Preto/u);
    } finally { Object.assign(globalThis, previous); }
});
