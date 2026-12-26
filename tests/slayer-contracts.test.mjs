import test from 'node:test';
import assert from 'node:assert/strict';
import {
    allSlayerOriginKeys,
    originUnlocksAtLevel,
    validateOriginContract,
} from '../scripts/slayer/origin-contracts.mjs';
import {
    allSlayerClassKeys,
    classLevel,
    classRankAtLevel,
    classUnlocksAtLevel,
    masterBattleLevelElevenPlan,
    validateClassContract,
} from '../scripts/slayer/class-contracts.mjs';

test('as 7 Origens oficiais possuem PDV/PDR válidos', () => {
    const keys = allSlayerOriginKeys();
    assert.equal(keys.length, 7);
    for (const key of keys) assert.equal(validateOriginContract(key).valid, true, key);
});

test('origens oficiais não geram habilidades mecânicas automáticas de nível 6', () => {
    assert.deepEqual(originUnlocksAtLevel('origem_aldeao', 6), []);
});

test('as cinco Classes oficiais possuem contratos válidos', () => {
    const keys = allSlayerClassKeys();
    assert.equal(keys.length, 5);
    for (const key of keys) {
        const result = validateClassContract(key);
        assert.equal(result.valid, true, key);
        assert.deepEqual(
            result.ranks,
            key === 'classe_usuario_de_duas_resp' ? [] : ['C', 'B', 'A', 'S', 'SS'],
            key
        );
    }
});

test('rank de Classe segue 4/6/8/11/12', () => {
    assert.equal(classRankAtLevel(3), null);
    assert.equal(classRankAtLevel(4), 'C');
    assert.equal(classRankAtLevel(6), 'B');
    assert.equal(classRankAtLevel(8), 'A');
    assert.equal(classRankAtLevel(11), 'S');
    assert.equal(classRankAtLevel(12), 'SS');
    assert.equal(classUnlocksAtLevel('classe_mb', 11).at(-1).pdvMaximumFormula, '2d6');
});

test('nível da classe usa npc_nivel quando a ficha é NPC', () => {
    assert.equal(classLevel({ npc_nivel: 8 }), 8);
    assert.equal(classLevel({ nvl_num: 11, npc_nivel: 8 }), 11);
    assert.equal(classLevel({ npc_nivel: 'nvl_8' }), 'nvl_8');
    assert.equal(classLevel({ npc_nome: 'NPC', nvl_num: 0, npc_nivel: 8 }), 8);
    assert.equal(classRankAtLevel(classLevel({ npc_nivel: 8 })), 'A');
});

test('Mestre de Batalha nível 11 planeja Corpo de Guerra uma única vez (sem Aparar Homebrew)', () => {
    const first = masterBattleLevelElevenPlan({ nvl_num: 11, na_vanilla_class: 'classe_mb' });
    assert.equal(first.eligible, true);
    assert.deepEqual(first.permanentPdv, {
        formula: '2d6',
        once: true,
        stateKey: 'slayer_class_mb_corpo_guerra_applied',
    });
    assert.equal(first.parry, undefined);

    const repeated = masterBattleLevelElevenPlan({
        nvl_num: 11,
        na_vanilla_class: 'classe_mb',
        slayer_class_mb_corpo_guerra_applied: 1,
    });
    assert.equal(repeated.permanentPdv, null);
});

test('Mestre de Batalha nível 11 não ativa para outra classe ou nível anterior', () => {
    assert.equal(
        masterBattleLevelElevenPlan({ nvl_num: 10, na_vanilla_class: 'classe_mb' }).eligible,
        false
    );
    assert.equal(
        masterBattleLevelElevenPlan({ nvl_num: 11, na_vanilla_class: 'classe_kakushi' }).eligible,
        false
    );
});
