import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
setupFoundryMocks();

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { processActorStatusTiming } from '../scripts/status-engine.mjs';
import {
    applyOniDamage,
    applySlayerDamageAuto,
    calculateApprovedDamage,
    DAMAGE_RELAY_KEY,
    DAMAGE_TYPES,
    requestDamageApproval,
    WOUND_DAMAGE_KEY,
} from '../scripts/damage-relay.mjs';

describe('damage-relay', () => {
    it('acumula somente pdv_oni_dano_tomado quando o usuário pode atualizar', async () => {
        game.user.isGM = false;
        const actor = {
            name: 'Oni',
            uuid: 'Actor.oni',
            isOwner: true,
            system: { props: { pdv_oni_dano_tomado: 7 } },
            update: async (patch, options) => {
                assert.deepStrictEqual(patch, { 'system.props.pdv_oni_dano_tomado': 12 });
                assert.strictEqual(options.naCsbAutomation, true);
            },
        };

        const result = await applyOniDamage(actor, 5);
        assert.strictEqual(DAMAGE_RELAY_KEY, 'pdv_oni_dano_tomado');
        assert.strictEqual(result.total, 12);
    });

    it('rejeita dano zero ou negativo', async () => {
        await assert.rejects(() => applyOniDamage({ isOwner: true }, 0), /dano inválido/i);
    });

    it('separa Ferida do dano comum e acumula a perda de PDV máximo', async () => {
        game.user.isGM = false;
        const actor = {
            name: 'Oni',
            uuid: 'Actor.oni',
            isOwner: true,
            system: { props: { pdv_oni_dano_tomado: 7, pdv_oni_dano_ferida: 2 } },
            update: async (patch) =>
                assert.deepStrictEqual(patch, {
                    'system.props.pdv_oni_dano_tomado': 12,
                    'system.props.pdv_oni_dano_ferida': 6,
                }),
        };

        const result = await applyOniDamage(actor, 9, {
            damageTypes: ['cortante', 'ferida'],
            components: [
                { label: 'Corte', types: ['cortante'], subtotal: 5 },
                { label: 'Marca', types: ['ferida'], subtotal: 4 },
            ],
        });
        assert.strictEqual(WOUND_DAMAGE_KEY, 'pdv_oni_dano_ferida');
        assert.strictEqual(result.normalDamage, 5);
        assert.strictEqual(result.woundDamage, 4);
        assert.strictEqual(result.total, 12);
        assert.strictEqual(result.woundTotal, 6);
    });

    it('NPC do Vento acumula apenas o Corte recebido após resistência e soma Ferida na chave nativa', async () => {
        game.user.isGM = true;
        foundry.applications.api.DialogV2.wait = async config =>
            config.buttons.find(button => button.action === 'approve').callback(null, null, {
                element: {
                    querySelector: () => ({ value: 'resisted' }),
                    querySelectorAll: () => ['cortante', 'fogo', 'ferida'].map(value => ({ value })),
                },
            });
        const props = { npc_nome: 'NPC', npc_pdv_dano: 7, resp_slayer_display: 'resp_slayer_vento' };
        const patches = [];
        const actor = { name: 'NPC', isOwner: true, system: { props }, items: [],
            update: async patch => patches.push(patch) };
        const result = await applyOniDamage(actor, 80, {
            requireApproval: true, damageTypes: ['cortante', 'fogo', 'ferida'], components: [
                { types: ['cortante'], subtotal: 60 }, { types: ['fogo'], subtotal: 10 },
                { types: ['ferida'], subtotal: 10 },
            ],
        });
        assert.equal(result.appliedDamage, 40);
        assert.equal(result.normalDamage, 35);
        assert.equal(result.woundDamage, 5);
        assert.equal(patches[0]['system.props.npc_pdv_dano'], 47);
        assert.equal(patches[0]['system.props.pdv_slayer_dano_tomado'], undefined);
        assert.deepEqual(JSON.parse(patches[0]['system.props.resp_vento_estado']).battleDamage,
            { cutPierce: 30, bleedInfection: 0 });
    });

    it('tipos removidos pelo GM não geram cicatrizes no NPC', async () => {
        game.user.isGM = true;
        foundry.applications.api.DialogV2.wait = async config =>
            config.buttons.find(button => button.action === 'approve').callback(null, null, {
                element: {
                    querySelector: () => ({ value: 'normal' }),
                    querySelectorAll: () => [{ value: 'fogo' }],
                },
            });
        const updates = {};
        const actor = { name: 'NPC', isOwner: true,
            system: { props: { npc_nome: 'NPC', resp_slayer_display: 'resp_slayer_vento' } },
            update: async patch => Object.assign(updates, patch) };
        await applyOniDamage(actor, 60, { requireApproval: true, damageTypes: ['cortante'],
            components: [{ types: ['cortante'], subtotal: 60 }] });
        assert.equal(updates['system.props.npc_pdv_dano'], 60);
        assert.equal(updates['system.props.resp_vento_estado'], undefined);
    });

    it('Slayer do Vento contabiliza dano tipado proporcional ao aplicado e inclui Vulnerável', async () => {
        game.user.isGM = false;
        const patches = [];
        const actor = { name: 'Slayer', isOwner: true, items: [], system: { props: {
            nome_slayer: 'Slayer', resp_slayer_display: 'resp_slayer_vento',
            status_slayer_dados: JSON.stringify({ active: ['vulneravel'] }),
        } }, update: async patch => patches.push(patch) };
        await applySlayerDamageAuto(actor, 40, { components: [
            { types: ['cortante'], subtotal: 60 }, { types: ['fogo'], subtotal: 20 },
        ] });
        assert.equal(patches[0]['system.props.pdv_slayer_dano_tomado'], 80);
        assert.equal(JSON.parse(patches[0]['system.props.resp_vento_estado']).battleDamage.cutPierce, 60);
    });

    it('Sangramento periódico alimenta Sangue Especial em Slayer e NPC', async () => {
        const previousRoll = Roll.create;
        const previousCreate = ChatMessage.create;
        ChatMessage.create = async () => {};
        Roll.create = () => ({ evaluate: async () => ({ total: 25, toMessage: async () => {} }) });
        try {
            for (const npc of [false, true]) {
                const props = { ...(npc ? { npc_nome: 'NPC' } : { nome_slayer: 'Slayer' }),
                    resp_slayer_display: 'resp_slayer_vento', status_slayer_dados: JSON.stringify({
                        active: ['sangramento'], effects: {
                            sangramento: { damageFormula: '25', remainingTurns: 1, tick: 'start' },
                        },
                    }) };
                const actor = { name: 'Vento', system: { props }, async update(patch) {
                    for (const [path, value] of Object.entries(patch)) props[path.replace('system.props.', '')] = value;
                } };
                await processActorStatusTiming(actor, 'start');
                assert.equal(JSON.parse(props.resp_vento_estado).battleDamage.bleedInfection, 25);
                assert.equal(props[npc ? 'npc_pdv_dano' : 'pdv_slayer_dano_tomado'], 25);
            }
        } finally {
            Roll.create = previousRoll;
            ChatMessage.create = previousCreate;
        }
    });

    it('mostra ao GM crítico, resistência e todos os tipos de dano', async () => {
        let dialogConfig;
        foundry.applications = {
            api: {
                DialogV2: {
                    wait: async (config) => {
                        dialogConfig = config;
                        return true;
                    },
                },
            },
        };

        const approved = await requestDamageApproval(
            { name: 'Oni Lua' },
            { name: 'Tanjiro' },
            24,
            8,
            {
                attackName: 'Hinokami',
                critical: true,
                rolledTotal: 24,
                damageTypes: ['fogo', 'cortante'],
                components: [
                    { label: 'Lâmina', types: ['cortante'], subtotal: 14 },
                    { label: 'Chama', types: ['fogo'], subtotal: 10 },
                ],
            }
        );
        assert.strictEqual(approved, true);
        assert.match(dialogConfig.content, /Tanjiro/);
        assert.match(dialogConfig.content, /Oni Lua/);
        assert.match(dialogConfig.content, /Hinokami/);
        assert.match(dialogConfig.content, /Crítico · base 24/);
        assert.match(dialogConfig.content, /Lâmina/);
        assert.match(dialogConfig.content, /Chama/);
        assert.match(dialogConfig.content, /Resistente · metade/);
        assert.strictEqual(
            (dialogConfig.content.match(/name="damageType"/g) ?? []).length,
            DAMAGE_TYPES.length
        );
        assert.deepStrictEqual(
            dialogConfig.buttons.map(({ action }) => action),
            ['deny', 'approve']
        );
    });

    it('aplica resistência depois do dano crítico já calculado', () => {
        assert.strictEqual(calculateApprovedDamage(42, false), 42);
        assert.strictEqual(calculateApprovedDamage(42, true), 21);
        assert.strictEqual(calculateApprovedDamage(41, true), 20);
    });

    it('bloqueia a resistência no modal quando a técnica a ignora', async () => {
        let dialogConfig;
        foundry.applications = {
            api: {
                DialogV2: {
                    wait: async (config) => {
                        dialogConfig = config;
                        return true;
                    },
                },
            },
        };
        await requestDamageApproval({ name: 'Oni Lua' }, { name: 'Caçador' }, 12, 0, {
            attackName: 'Martelo do Julgamento',
            damageTypes: ['concussao'],
            ignoreResistance: true,
        });
        assert.match(dialogConfig.content, /Ignorada pela técnica/);
        assert.doesNotMatch(dialogConfig.content, /name="damageResistance"/);
    });

    it('aplica automaticamente dano e Ferida no Slayer quando há ownership', async () => {
        game.user.isGM = false;
        const patches = [];
        const actor = {
            id: 'slayer',
            name: 'Slayer',
            uuid: 'Actor.slayer',
            isOwner: true,
            system: { props: { pdv_slayer_dano_tomado: 2, pdv_slayer_dano_ferida: 1 } },
            update: async (patch) => patches.push(patch),
        };
        const result = await applySlayerDamageAuto(actor, 7, {
            components: [
                { label: 'Corte', types: ['cortante'], subtotal: 5 },
                { label: 'Marca', types: ['ferida'], subtotal: 2 },
            ],
        });
        assert.equal(result.normalDamage, 5);
        assert.equal(result.woundDamage, 2);
        assert.equal(patches[0]['system.props.pdv_slayer_dano_tomado'], 7);
        assert.equal(patches[0]['system.props.pdv_slayer_dano_ferida'], 3);
    });

    it('aplica patamares oficiais de Brasas no Oni (5 Exaustão, 10 dano, 50 Atordoamento) e preserva heat 7', async () => {
        game.user.isGM = true;
        const patches = [];
        let flameFlag = { slayer: { heat: 4, thresholds: [] } };
        const actor = {
            id: 'oni',
            name: 'Oni',
            uuid: 'Actor.oni-flame',
            documentName: 'Actor',
            isOwner: false,
            system: {
                props: { pdv_oni_dano_tomado: 0, status_oni_dados: '', status_oni_exaustao: 0 },
            },
            getFlag: () => flameFlag,
            setFlag: async (_module, _key, value) => { flameFlag = value; },
            update: async (patch) => {
                patches.push(patch);
                for (const [key, value] of Object.entries(patch))
                    actor.system.props[key.replace('system.props.', '')] = value;
            },
        };
        const result5 = await applyOniDamage(actor, 7, {
            damageTypes: ['fogo'],
            flame: { sourceId: 'slayer', heat: 1 },
        });
        assert.equal(result5.appliedDamage, 7);
        assert.equal(result5.flame.heat, 5);
        assert.deepEqual(result5.flame.thresholds, [5]);
        assert.equal(result5.flame.thresholdDamage, 0);
        assert.equal(actor.system.props.status_oni_exaustao, 1);

        // Universo Flamejante envia heat: 7 (não pode ser truncado para 5)
        const result12 = await applyOniDamage(actor, 4, {
            damageTypes: ['cortante'],
            flame: { sourceId: 'slayer', heat: 7 },
        });
        assert.equal(result12.flame.heat, 12);
        assert.deepEqual(result12.flame.thresholds, [10]);
        assert.equal(result12.flame.thresholdDamage, 5);
        assert.equal(actor.system.props.pdv_oni_dano_tomado, 16);

        // Patamar 50 aplica Atordoamento por 2 turnos (livro base p. 41)
        flameFlag = { slayer: { heat: 49, thresholds: [5, 10, 20, 30, 40] } };
        const result50 = await applyOniDamage(actor, 3, {
            damageTypes: ['fogo'],
            flame: { sourceId: 'slayer', heat: 1 },
        });
        assert.equal(result50.flame.heat, 50);
        assert.deepEqual(result50.flame.thresholds, [50]);
        const status = JSON.parse(actor.system.props.status_oni_dados);
        assert.ok(status.active.includes('atordoamento'));
        assert.equal(status.effects.atordoamento.remainingTurns, 2);
    });


});
