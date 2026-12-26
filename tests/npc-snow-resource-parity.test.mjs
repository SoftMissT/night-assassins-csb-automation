import assert from 'node:assert/strict';
import test from 'node:test';
import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
import { rollHit } from '../scripts/hit-service.mjs';
import { getStatusCapabilities } from '../scripts/status-effects.mjs';

test('Abaixo de Zero e Congelar Homebrew permanecem inativos no NPC em Vanilla estrito', async () => {
    setupFoundryMocks();
    game.user.isGM = true;
    ChatMessage.create = async (data) => data;
    Roll.create = () => ({
        evaluate: async () => ({
            total: 12,
            dice: [{ results: [{ result: 10, active: true }] }],
            toMessage: async () => ({ id: 'roll' }),
        }),
    });
    const target = {
        id: 'target',
        uuid: 'Actor.target',
        name: 'target',
        isOwner: true,
        items: [],
        system: {
            props: { npc_nome: 'target', npc_nivel: 8, npc_pdv_base: 30, npc_pdr_base: 15, npc_dex_base: 3 },
        },
        getFlag: () => undefined,
        setFlag: async () => {},
        update: async () => {},
    };
    const actor = {
        id: 'snow',
        uuid: 'Actor.snow',
        name: 'snow',
        isOwner: true,
        items: [],
        system: {
            props: {
                npc_nome: 'snow',
                npc_nivel: 8,
                npc_pdv_base: 30,
                npc_pdv_dano: 10,
                npc_pdv_curado: 3,
                npc_pdr_base: 15,
                npc_pdr_gasto_valor: 5,
                npc_dex_base: 3,
                acerto_label: 'acerto_label_dex',
                resp_neve_estado: JSON.stringify({
                    nextHit: { source: 'neve_01' },
                    pendingDamage: { freezeOnHit: 1 },
                    freezeByTarget: { [target.uuid]: 4 },
                    belowZero: { freezeRecovery: true },
                }),
            },
        },
        getFlag: () => undefined,
        setFlag: async () => {},
        update: async () => {},
    };
    globalThis.fromUuid = async (uuid) => (uuid === actor.uuid ? actor : target);
    game.user.targets = new Set([{ actor: target }]);
    foundry.applications.api.DialogV2.wait = async (config) => {
        if (config.window.title === 'Acerto')
            return { mode: 'normal', rollMode: 'publicroll', bonusRaw: '', cdVal: 0, rollCount: 1, actionType: 'ataque' };
        return { hit: true, continue: false };
    };
    const result = await rollHit({ actor, autoDamage: false });
    assert.equal(result.hits, 1);
    assert.equal(actor.system.props.npc_pdv_curado, 3);
    assert.equal(actor.system.props.npc_pdr_gasto_valor, 5);
    assert.equal(getStatusCapabilities(target.system.props).movementAllowed, true);
});
