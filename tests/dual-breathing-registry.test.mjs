import assert from 'node:assert/strict';
import test from 'node:test';
import { MODULE_ID } from '../scripts/constants.mjs';
import { SETTINGS } from '../scripts/settings.mjs';
import {
    dualBreathingVariations,
    registerDualBreathingVariation,
} from '../scripts/slayer/dual-breathing-registry.mjs';

test('variações Homebrew de Duas Respirações são recusadas em Vanilla estrito', async () => {
    const warnings = [];
    let registry = {};
    globalThis.game = {
        user: { isGM: true },
        settings: {
            get: (_module, key) => (key === SETTINGS.dualBreathingVariations ? registry : undefined),
            async set(_module, _key, value) {
                registry = structuredClone(value);
            },
        },
    };
    globalThis.foundry = { utils: { randomID: () => '0000000000000001' } };
    globalThis.ui = { notifications: { warn: (msg) => warnings.push(msg), info: () => {} } };
    const actor = {
        uuid: 'Actor.slayer',
        system: {
            props: {
                nome_slayer: 'Caçador',
                nvl_num: 12,
                na_vanilla_class: 'classe_usuario_de_duas_resp',
                resp_slayer_display: 'resp_slayer_agua',
                resp_slayer_display_2: 'resp_slayer_pedra',
            },
        },
        flags: { [MODULE_ID]: {} },
        items: [],
    };
    const result = await registerDualBreathingVariation(actor, { kind: 'minor', name: 'Teste' });
    assert.equal(result.ok, false);
    assert.match(result.reason, /Homebrew/u);
    assert.deepEqual(dualBreathingVariations(actor), []);
    assert.deepEqual(registry, {});
});
