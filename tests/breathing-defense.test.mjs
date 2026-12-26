import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveBreathingDefense } from '../scripts/breathing-defense.mjs';

test('Inabalável do Metal reduz somente parcelas resistidas', () => {
    const result = resolveBreathingDefense({
        amount: 15,
        components: [
            { label: 'Lâmina', types: ['cortante'], subtotal: 10 },
            { label: 'Fogo', types: ['fogo'], subtotal: 5 },
        ],
        props: {
            resp_metal_estado: JSON.stringify({
                unshakable: { turns: 2, resistances: ['cortante', 'perfurante'] },
            }),
        },
    });
    assert.equal(result.amount, 10);
    assert.deepEqual(
        result.components.map((entry) => entry.subtotal),
        [5, 5]
    );
});

test('Inabalável reduz Cortante e Perfurante', () => {
    const result = resolveBreathingDefense({
        amount: 9,
        damageTypes: ['perfurante'],
        props: {
            resp_metal_estado: JSON.stringify({
                unshakable: { turns: 2, resistances: ['cortante', 'perfurante'] },
            }),
        },
    });
    assert.equal(result.amount, 4);
    assert.equal(result.resisted, true);
});

test('supressão da Névoa ignora resistência sem ignorar anulação', () => {
    const resisted = {
        resp_metal_estado: JSON.stringify({ unshakable: { turns: 2, resistances: ['cortante'] } }),
    };
    assert.equal(
        resolveBreathingDefense({
            amount: 10,
            damageTypes: ['cortante'],
            props: resisted,
            suppressResistances: true,
        }).amount,
        10
    );
    const negated = { resp_metal_estado: JSON.stringify({ steelDefense: { negateAttack: true } }) };
    assert.equal(
        resolveBreathingDefense({ amount: 10, props: negated, suppressResistances: true }).amount,
        0
    );
});

test('Duro como Aço anula e consome a defesa', () => {
    const result = resolveBreathingDefense({
        amount: 40,
        props: {
            resp_metal_estado: JSON.stringify({ steelDefense: { negateAttack: true, uses: 1 } }),
        },
    });
    assert.equal(result.amount, 0);
    assert.equal(result.negated, true);
    assert.doesNotMatch(result.patches['system.props.resp_metal_estado'], /steelDefense/);
});

test('Calmaria (Água 11ª) anula completamente o ataque e consome o estado', () => {
    const result = resolveBreathingDefense({
        amount: 35,
        components: [{ label: 'Corte', types: ['cortante'], subtotal: 35 }],
        props: {
            resp_agua_estado: JSON.stringify({
                version: 1,
                calm: { negateNextAttack: true, source: 'agua_11' },
            }),
        },
    });
    assert.equal(result.amount, 0);
    assert.equal(result.negated, true);
    assert.deepEqual(
        result.components.map((entry) => entry.subtotal),
        [0]
    );
    assert.equal(JSON.parse(result.patches['system.props.resp_agua_estado']).calm, undefined);
    assert.equal(result.patches['system.props.resp_efeito_flag'], '');
});
