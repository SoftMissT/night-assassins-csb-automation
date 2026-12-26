import test from 'node:test';
import assert from 'node:assert/strict';
import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
import { flameEmberFormula, flameFormById, flameWeaponTier, vanillaEmberThresholdDamage } from '../scripts/flame-breathing-data.mjs';
import { FLAME_HEAT_FLAG, FLAME_EMBER_TURN_FLAG, buildFlameBreathingPlan, flameStatePatch,
    parseFlameBreathingState, processFlameEmbers } from '../scripts/flame-breathing-service.mjs';
import { registerBreathingEngine } from '../scripts/breath-service.mjs';
import { rollDamage } from '../scripts/damage-service.mjs';

function npc(props = {}, flags = {}) {
    const actor = { id: 'npc', uuid: 'Actor.npc', name: 'NPC', isOwner: true, documentName: 'Actor',
        system: { props: { npc_nome: 'NPC', npc_pdv_base: 200, npc_pdv_dano: 0, ...props } }, items: [],
        getFlag(_scope, key) { return flags[key]; }, async setFlag(_scope, key, value) { flags[key] = value; },
        async unsetFlag(_scope, key) { delete flags[key]; }, async update(patch) {
            for (const [path, value] of Object.entries(patch)) actor.system.props[path.slice('system.props.'.length)] = value;
        } };
    return actor;
}

function setup() {
    setupFoundryMocks();
    game.user = { id: 'gm', isGM: true, targets: new Set() };
    game.users = [{ id: 'gm', isGM: true, active: true }];
    ChatMessage.create = async value => value;
    Roll.create = () => ({ async evaluate() { return { total: 12, async toMessage() {} }; } });
}

test('Livro base p. 41: tabela de Fogo Fátuo Vanilla substitui o patamar anterior', () => {
    for (const [heat, hit, weaponDamage, techniqueDie, multiplier, selfDamage] of [
        [4, 0, 0, '', 1, 0], [5, 1, 1, '', 1, 0], [10, 1, 2, '', 1, 0], [20, 2, 2, '', 1, 0],
        [30, 2, 2, '1d6', 1, 0], [40, 2, 3, '1d6', 1, 0], [50, 3, 3, '1d6', 1, 0],
        [60, 3, 3, '', 1.5, 2],
    ]) {
        const tier = flameWeaponTier(heat, 'vanilla');
        assert.deepEqual(
            [tier.hit, tier.weaponDamage, tier.techniqueDie, tier.multiplier, tier.selfDamage],
            [hit, weaponDamage, techniqueDie, multiplier, selfDamage],
            `Fogo Fátuo ${heat}`
        );
    }
    assert.equal(flameWeaponTier(22, 'vanilla').hit, 2, '22 pontos: +2 no acerto, não +3 da tabela Homebrew');
    assert.equal(flameWeaponTier(22).hit, 3, 'Homebrew segue intacto');
});

test('Livro base p. 41: Brasas não causam dano por turno; 10 e 30 pontos dão 5 de dano único', () => {
    assert.equal(flameEmberFormula(60, 'vanilla'), '');
    assert.equal(flameEmberFormula(60), '30d10', 'Homebrew segue intacto');
    assert.equal(vanillaEmberThresholdDamage([5]), 0);
    assert.equal(vanillaEmberThresholdDamage([5, 10]), 5);
    assert.equal(vanillaEmberThresholdDamage([20, 30]), 5);
    assert.equal(vanillaEmberThresholdDamage([5, 10, 20, 30, 40, 50]), 10);
});

test('60 Fogo Fátuo causa2Concussão noNPC no início do turno e fimcombate limpa todos os estados', async () => {
    setup();
    const callbacks = new Map();
    globalThis.Hooks = { on(name, callback) { callbacks.set(name, [...(callbacks.get(name) ?? []), callback]); } };
    const flags = { [FLAME_HEAT_FLAG]: { enemy: { heat: 60 } }, flameEmberTurn: 'prior',
        flameInterception: { interceptorUuid: 'Actor.other' }, flameBlockPenalty: { turns: 2 } };
    const actor = npc({ resp_chamas_estado: JSON.stringify({ weaponHeat: 60, pendingEffects: [{ id: 'queued' }] }) }, flags);
    let complete;
    const finished = new Promise(resolve => { complete = resolve; });
    const setFlag = actor.setFlag;
    actor.setFlag = async (...args) => { await setFlag(...args); if (args[1] === 'flameSelfTurn') complete(); };
    registerBreathingEngine();
    const combat = { id: 'c', round: 2, turn: 0, combatant: { actor }, combatants: [{ actor }] };
    for (const callback of callbacks.get('updateCombat')) callback(combat, { round: 2 });
    for (const callback of callbacks.get('updateCombat')) callback(combat, { turn: 0 });
    await finished;
    assert.equal(actor.system.props.npc_pdv_dano, 2);
    assert.equal(actor.system.props.pdv_slayer_dano_tomado, undefined);
    for (const callback of callbacks.get('combatEnd')) await callback(combat);
    assert.equal(parseFlameBreathingState(actor.system.props.resp_chamas_estado).weaponHeat, 0);
    assert.equal(parseFlameBreathingState(actor.system.props.resp_chamas_estado).pendingEffects, undefined);
    for (const flag of [FLAME_HEAT_FLAG, FLAME_EMBER_TURN_FLAG, 'flameSelfTurn', 'flameInterception', 'flameBlockPenalty'])
        assert.equal(actor.getFlag(null, flag), undefined);
});

test('Fogo Fátuo 60 em Vanilla soma +50% no Ataque Padrão preservando tipos e não vaza para arma fria', async () => {
    setup();
    ui.notifications.warn = message => { throw new Error(message); };
    ui.notifications.error = message => { throw new Error(message); };
    ChatMessage.create = async value => value;
    const actor = npc({ resp_slayer_display: 'resp_slayer_chamas',
        resp_chamas_estado: JSON.stringify({ weaponHeat: 60, synchronizedWeapon: { id: 'hot' }, weaponHeatById: { hot: 60 } }) });
    const target = npc();
    target.uuid = 'Actor.target';
    target.id = 'target';
    game.user.targets = new Set([{ actor: target }]);
    foundry.applications.api.DialogV2.wait = async config => {
        if (config.window.title === 'Autorizar dano no inimigo')
            return config.buttons.find(button => button.action === 'approve').callback(null, null, {
                element: { querySelector: () => ({ value: 'normal' }), querySelectorAll: () => [{ value: 'cortante' }] },
            });
        return { pdrGasto: 0, entradas: [{ dado: '1d8', tipoAcao: 'ataque', selTiposDano: ['cortante'] }] };
    };
    let result = await rollDamage({ actor, skipActionConsumption: true, weaponItem: { id: 'hot' } });
    assert.equal(result.finalDamage, 36, '12 de arma +12 do bônus fixo simulados, ×1.5');
    result = await rollDamage({ actor, skipActionConsumption: true, weaponItem: { id: 'cold' } });
    assert.equal(result.finalDamage, 12);
});
