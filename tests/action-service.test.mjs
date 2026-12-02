import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
setupFoundryMocks();
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeActor } from './fixtures/actor.mjs';
import {
    actionMaximums,
    consumeOniActions,
    consumeSlayerActions,
    parseActionState,
    recoverSlayerFolego,
    registerActionEngine,
    resetOniActions,
    resetSlayerActions,
    slayerFolegoMaximum,
    slayerFolegoPatch,
    slayerMovementMeters,
} from '../scripts/action-service.mjs';
import { TIPOS_ACAO } from '../scripts/constants.mjs';
describe('action-service', () => {
    const makeSlayer = (props = {}) =>
        makeActor({
            props: {
                nome_slayer: 'Teste',
                pdv_slayer_total_valor: 20,
                ...props,
            },
        });
    const makeOni = (props = {}) =>
        makeActor({
            props: {
                nome_oni: 'Teste',
                acoes_oni_dados: '',
                ...props,
            },
        });
    it('extrai o estado JSON original mesmo quando está envolvido por markup', () => {
        assert.deepEqual(
            parseActionState('<{"turn":{"ataque":1},"round":{"reacao":1}}>'),
            {
                version: 1,
                turn: { movimento: 0, ataque: 1, especial: 0 },
                round: { unica: 0, reacao: 1 },
            }
        );
    });
    it('cataloga todos os tipos de ação oficiais', () => {
        assert.deepEqual(
            TIPOS_ACAO.map(({ key }) => key),
            [
                'movimento',
                'ataque',
                'especial',
                'unica',
                'completa',
                'reacao',
                'defesa',
                'livre',
                'epica',
                'lendaria',
                'covil',
                'vilao',
            ]
        );
    });
    it('consome Ataque e impede um segundo uso no mesmo turno', async () => {
        const actor = makeSlayer();
        actor.update = async (patch) => {
            actor.system.props.acoes_slayer_dados = patch['system.props.acoes_slayer_dados'];
        };
        assert.equal((await consumeSlayerActions(actor, 'ataque')).ok, true);
        const second = await consumeSlayerActions(actor, 'ataque');
        assert.equal(second.ok, false);
        assert.match(second.reason, /Ataque indisponível/);
    });
    it('Ação Completa consome Movimento e Ataque atomicamente', async () => {
        const actor = makeSlayer();
        let writes = 0;
        actor.update = async (patch) => {
            writes += 1;
            actor.system.props.acoes_slayer_dados = patch['system.props.acoes_slayer_dados'];
        };
        const result = await consumeSlayerActions(actor, 'completa');
        assert.equal(result.ok, true);
        assert.deepEqual(result.state.turn, {
            movimento: 1,
            ataque: 1,
            especial: 0,
        });
        assert.equal(writes, 1);
    });
    it('Oni consome e restaura ações usando exclusivamente as chaves Oni', async () => {
        const actor = makeOni();
        actor.update = async (patch) => {
            if (patch['system.props.acoes_oni_dados'] !== undefined) {
                actor.system.props.acoes_oni_dados = patch['system.props.acoes_oni_dados'];
                actor.system.props.acoes_oni_resumo = patch['system.props.acoes_oni_resumo'];
            }
        };
        const consumed = await consumeOniActions(actor, 'completa');
        assert.equal(consumed.ok, true);
        assert.deepEqual(consumed.state.turn, {
            movimento: 1,
            ataque: 1,
            especial: 0,
        });
        assert.equal(actor.system.props.acoes_slayer_dados, undefined);
        await resetOniActions(actor, 'turn');
        assert.deepEqual(parseActionState(actor.system.props.acoes_oni_dados).turn, {
            movimento: 0,
            ataque: 0,
            especial: 0,
        });
    });
    it('Oni Minion consome e restaura ações pelo contrato Oni (actorKind oni_minion)', async () => {
        const actor = makeActor({
            props: {
                oni_minion_nome: 'Lacaio',
            },
        });
        actor.update = async (patch) => {
            if (patch['system.props.acoes_oni_dados'] !== undefined) {
                actor.system.props.acoes_oni_dados = patch['system.props.acoes_oni_dados'];
                actor.system.props.acoes_oni_resumo = patch['system.props.acoes_oni_resumo'];
            }
        };
        const consumed = await consumeOniActions(actor, 'ataque');
        assert.equal(consumed.ok, true);
        assert.equal(consumed.state.turn.ataque, 1);
        assert.equal(actor.system.props.acoes_slayer_dados, undefined);
        await resetOniActions(actor, 'turn');
        assert.deepEqual(parseActionState(actor.system.props.acoes_oni_dados).turn, {
            movimento: 0,
            ataque: 0,
            especial: 0,
        });
    });
    it('atualiza a ficha ao consumir e restaurar ações', async () => {
        let renders = 0;
        const actor = makeSlayer();
        actor.sheet = { render: () => { renders += 1; } };
        actor.update = async (patch) => {
            if (patch['system.props.acoes_slayer_dados'] !== undefined)
                actor.system.props.acoes_slayer_dados = patch['system.props.acoes_slayer_dados'];
        };
        await consumeSlayerActions(actor, 'ataque');
        await resetSlayerActions(actor, 'turn');
        assert.equal(renders, 2, 'uma renderização por gravação de ações');
    });
    it('Ação Única mantém teto 1 e bônus amplia as demais', () => {
        assert.deepEqual(
            actionMaximums({
                acoes_slayer_unica_bonus: 9,
                acoes_slayer_ataque_bonus: 2,
                acoes_slayer_reacao_bonus: -1,
            }),
            {
                movimento: 1,
                ataque: 3,
                especial: 1,
                unica: 1,
                reacao: 0,
            }
        );
    });
    it('reset por turno preserva os usos da rodada', async () => {
        const actor = makeSlayer({
            acoes_slayer_dados: JSON.stringify({
                version: 1,
                turn: {
                    movimento: 1,
                    ataque: 1,
                    especial: 1,
                },
                round: {
                    unica: 1,
                    reacao: 1,
                },
            }),
        });
        actor.update = async (patch) => {
            actor.system.props.acoes_slayer_dados = patch['system.props.acoes_slayer_dados'];
        };
        await resetSlayerActions(actor, 'turn');
        const state = parseActionState(actor.system.props.acoes_slayer_dados);
        assert.deepEqual(state.turn, {
            movimento: 0,
            ataque: 0,
            especial: 0,
        });
        assert.deepEqual(state.round, {
            unica: 1,
            reacao: 1,
        });
    });
    it('status de restrição impede Movimento e Ação Completa', async () => {
        const actor = makeSlayer({
            status_slayer_dados: JSON.stringify({
                version: 2,
                active: ['restricao_movimentos'],
                exhaustion: 0,
                effects: {},
            }),
        });
        assert.equal((await consumeSlayerActions(actor, 'movimento')).ok, false);
        assert.equal((await consumeSlayerActions(actor, 'completa')).ok, false);
    });
    it('calcula deslocamento por DEX e modificadores de status', () => {
        assert.equal(
            slayerMovementMeters({
                dex_display: 4,
            }),
            11
        );
        assert.equal(
            slayerMovementMeters({
                dex_display: 4,
                status_slayer_dados: JSON.stringify({
                    version: 2,
                    active: ['fratura'],
                    exhaustion: 0,
                    effects: {},
                }),
            }),
            5.5
        );
    });
    it('Avalanche Negativa (Neve): penalidade extra de deslocamento reduz o total sem alterar o deslocamento base', () => {
        assert.equal(
            slayerMovementMeters(
                {
                    dex_display: 4,
                },
                {
                    extraPenaltyMeters: 3,
                }
            ),
            8
        );
        assert.equal(
            slayerMovementMeters(
                {
                    dex_display: 4,
                },
                {
                    extraPenaltyMeters: 0,
                }
            ),
            11
        );
        // Nunca fica negativo mesmo com penalidade maior que o deslocamento total.
        assert.equal(
            slayerMovementMeters(
                {
                    dex_display: 4,
                },
                {
                    extraPenaltyMeters: 99,
                }
            ),
            0
        );
    });
    it('calcula Fôlego máximo como 2 + FDV final', () => {
        assert.equal(
            slayerFolegoMaximum({
                fdv_display: 4,
            }),
            6
        );
        assert.equal(
            slayerFolegoMaximum({
                fdv_display: '<span>7</span>',
            }),
            9
        );
    });
    it('enche Fôlego no combate e recupera 1 no início do turno', () => {
        assert.deepEqual(
            slayerFolegoPatch(
                {
                    fdv_display: 4,
                    folego_slayer_atual: 2,
                },
                {
                    full: true,
                }
            ),
            {
                'system.props.folego_slayer_atual': 6,
            }
        );
        assert.deepEqual(
            slayerFolegoPatch({
                fdv_display: 4,
                folego_slayer_atual: 5,
            }),
            {
                'system.props.folego_slayer_atual': 6,
            }
        );
        assert.deepEqual(
            slayerFolegoPatch({
                fdv_display: 4,
                folego_slayer_atual: 6,
            }),
            {
                'system.props.folego_slayer_atual': 6,
            }
        );
    });
    it('recupera Fôlego persistente sem ultrapassar o máximo', async () => {
        const actor = makeSlayer({
            fdv_display: 4,
            folego_slayer_atual: 4,
        });
        actor.update = async (patch) => {
            actor.system.props.folego_slayer_atual = patch['system.props.folego_slayer_atual'];
        };
        assert.deepEqual(await recoverSlayerFolego(actor), {
            changed: true,
            current: 5,
            maximum: 6,
        });
        await recoverSlayerFolego(actor, 10);
        assert.equal(actor.system.props.folego_slayer_atual, 6);
        assert.equal((await recoverSlayerFolego(actor)).changed, false);
    });
    it('restaura o NPC do combatente que entra e só recarrega Reação ao mudar a rodada', async () => {
        let turnChange;
        globalThis.Hooks = {
            on: (name, callback) => {
                if (name === 'combatTurnChange') turnChange = callback;
            },
        };
        game.user = {
            id: 'gm',
            isGM: true,
        };
        game.users = [
            {
                id: 'gm',
                isGM: true,
                active: true,
            },
        ];
        const spent = {
            turn: { movimento: 1, ataque: 1, especial: 1 },
            round: { unica: 1, reacao: 1 },
        };
        const npc = makeActor({
            uuid: 'Scene.scene.Token.npc.Actor.actor_001',
            props: {
                npc_nome: 'NPC',
                fdv_display: 4,
                folego_slayer_atual: 2,
                acoes_slayer_dados: JSON.stringify(spent),
            },
        });
        const other = makeSlayer({ acoes_slayer_dados: JSON.stringify(spent) });
        for (const actor of [npc, other]) {
            actor.update = async (patch) => {
                for (const [key, value] of Object.entries(patch))
                    actor.system.props[key.replace('system.props.', '')] = value;
            };
        }
        const active = { id: 'npc-turn', actor: npc };
        const previous = { id: 'slayer-turn', actor: other };
        const combatants = [previous, active];
        combatants.get = (id) => combatants.find((entry) => entry.id === id);
        const combat = {
            id: 'combat-1',
            started: true,
            combatant: previous,
            combatants,
        };
        registerActionEngine();
        const activeState = { round: 1, turn: 1, combatantId: active.id };
        await turnChange(combat, { round: 1 }, activeState);
        const stateOf = (actor) => parseActionState(actor.system.props.acoes_slayer_dados);
        assert.equal(npc.system.props.folego_slayer_atual, 3);
        assert.deepEqual(stateOf(npc).turn, {
            movimento: 0,
            ataque: 0,
            especial: 0,
        });
        assert.deepEqual(stateOf(npc).round, spent.round);
        assert.deepEqual(stateOf(other).turn, spent.turn);

        await turnChange(combat, activeState, { round: 2, turn: 0, combatantId: previous.id });
        assert.deepEqual(stateOf(npc).round, { unica: 0, reacao: 0 });
        assert.deepEqual(stateOf(other).round, { unica: 0, reacao: 0 });
        assert.equal(npc.system.props.folego_slayer_atual, 3);
    });
    it('restaura o turno quando o tracker grava o combate sem combatTurnChange', async () => {
        let updateCombat;
        globalThis.Hooks = {
            on: (name, callback) => {
                if (name === 'updateCombat') updateCombat = callback;
            },
        };
        game.user = { id: 'gm', isGM: true };
        game.users = [{ id: 'gm', isGM: true, active: true }];
        const spent = {
            turn: { movimento: 1, ataque: 1, especial: 1 },
            round: { unica: 1, reacao: 1 },
        };
        const npc = makeActor({
            props: {
                npc_nome: 'NPC',
                fdv_display: 4,
                folego_slayer_atual: 2,
                acoes_slayer_dados: JSON.stringify(spent),
            },
        });
        npc.update = async (patch) => {
            for (const [key, value] of Object.entries(patch))
                npc.system.props[key.replace('system.props.', '')] = value;
        };
        const active = { id: 'npc-turn', actor: npc };
        const combatants = [active];
        combatants.get = (id) => combatants.find((entry) => entry.id === id);
        const previous = { round: 1, turn: 0, combatantId: active.id };
        const current = { round: 1, turn: 1, combatantId: active.id };
        const combat = { id: 'combat-2', started: true, combatants, previous, current };
        registerActionEngine();
        await updateCombat(combat);
        const stateOf = () => parseActionState(npc.system.props.acoes_slayer_dados);
        assert.deepEqual(stateOf().turn, { movimento: 0, ataque: 0, especial: 0 });
        assert.equal(npc.system.props.folego_slayer_atual, 3);

        npc.system.props.acoes_slayer_dados = JSON.stringify(spent);
        await updateCombat({ ...combat, previous: { ...current }, current: { ...current } });
        assert.deepEqual(stateOf().turn, spent.turn, 'sem mudança de turno, nada é devolvido');
    });
});
