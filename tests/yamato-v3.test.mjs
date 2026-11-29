import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
setupFoundryMocks();

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { MODULE_ID } from '../scripts/constants.mjs';
import {
    YAMATO_V3_CD,
    YAMATO_V3_FLAG,
    evaluateYamatoAbilities,
    isYamatoWeapon,
    parseYamatoV3State,
    tickYamatoStageOnRound,
    yamatoCisaoPenalty,
    yamatoKairenDisputeMod,
    yamatoRankDiceFormula,
    yamatoStageActivationCheck,
} from '../scripts/yamato-v3-core.mjs';
import {
    executeYamatoV3Ability,
    getYamatoV3State,
    isSpecialWeaponAwakened,
    normalizeYamatoSide,
    openSpecialWeaponAbilities,
    rankAtLeast,
    specialWeaponPendingForAttack,
    yamatoOrochiBonusState,
} from '../scripts/special-weapon-service.mjs';

const GLOBALS = ['game', 'ui', 'foundry', 'ChatMessage', 'Roll', 'canvas'];
const SAVED = Object.fromEntries(
    GLOBALS.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
);

afterEach(() => {
    for (const key of GLOBALS) {
        if (SAVED[key]) Object.defineProperty(globalThis, key, SAVED[key]);
        else delete globalThis[key];
    }
});

function makeYamatoFixture({ rank = 'B', level, fdv = 4, stage = 0, capacity = 'C-II', combatId = 'cmb-1', round = 1 } = {}) {
    const resolvedLevel = level ?? ({ D: 2, C: 4, B: 6, A: 8, S: 11, SS: 12 }[rank] ?? 6);
    const updates = [];
    const chats = [];
    const warns = [];
    const actor = {
        id: 'hwan',
        uuid: 'Actor.hwan',
        name: 'Hwan Enko',
        documentName: 'Actor',
        isOwner: true,
        flags: {},
        getFlag(mod, key) {
            return this.flags?.[mod]?.[key];
        },
        async setFlag(mod, key, value) {
            this.flags[mod] ??= {};
            this.flags[mod][key] = value;
        },
        async unsetFlag(mod, key) {
            if (this.flags?.[mod]) delete this.flags[mod][key];
        },
        system: {
            template: 'naslayertpl00001',
            props: {
                nvl_pj: resolvedLevel,
                fdv_display: fdv,
                for_display: 4,
                dex_display: 4,
            },
        },
        async update(patch, opts) {
            updates.push({ target: 'actor', patch, opts });
            for (const [k, v] of Object.entries(patch)) {
                if (k.startsWith('flags.')) {
                    const [, mod, flagKey] = k.split('.');
                    this.flags[mod] ??= {};
                    this.flags[mod][flagKey] = v;
                } else if (k.startsWith('system.props.')) {
                    this.system.props[k.slice(13)] = v;
                }
            }
        },
    };
    const item = {
        id: 'yamato-1',
        uuid: 'Actor.hwan.Item.yamato1',
        name: "Yamato The Rift-Walker's Legacy",
        documentName: 'Item',
        parent: actor,
        flags: { [MODULE_ID]: { [YAMATO_V3_FLAG]: parseYamatoV3State({ stage, capacity, pacted: stage >= 1 }) } },
        getFlag(mod, key) {
            return this.flags?.[mod]?.[key];
        },
        async setFlag(mod, key, value) {
            this.flags[mod] ??= {};
            this.flags[mod][key] = value;
        },
        system: {
            template: 'NASpecialWeaponTpl00001',
            props: {
                arma_categoria: 'especial',
                arma_nome: "Yamato The Rift-Walker's Legacy",
                arma_perfis_ataque: [
                    { nome: 'Corte Físico', dano_fixo: 7 },
                    { nome: 'Corte Dimensional', dano_fixo: 7 },
                ],
            },
        },
        async update(patch, opts) {
            updates.push({ target: 'item', patch, opts });
            for (const [k, v] of Object.entries(patch)) {
                if (k.startsWith('system.props.')) this.system.props[k.slice(13)] = v;
            }
        },
    };
    actor.items = [item];

    globalThis.game = {
        user: { id: 'gm', isGM: true },
        combat: { id: combatId, round, turn: 0, started: true },
        settings: { get: () => 'publicroll' },
        packs: new Map(),
        dice3d: null,
    };
    globalThis.ui = {
        notifications: {
            warn: (m) => warns.push(m),
            info: () => {},
            error: () => {},
        },
    };
    globalThis.ChatMessage = {
        getSpeaker: () => ({}),
        create: async (data) => {
            chats.push(data);
            return { id: `msg-${chats.length}` };
        },
    };
    let nextRollTotal = 16;
    globalThis.Roll = class {
        constructor(formula) {
            this.formula = formula;
            this.total = nextRollTotal;
        }
        async evaluate() {
            return this;
        }
        async toMessage(data) {
            chats.push(data);
            return { id: 'roll-1' };
        }
    };
    return {
        actor,
        item,
        updates,
        chats,
        warns,
        setNextRoll(n) {
            nextRollTotal = n;
        },
    };
}

test('desbloqueio progressivo por Estágio × Rank × Capacidade segue o Cânone v3.0', () => {
    const selada = evaluateYamatoAbilities({ stage: 0, capacity: 'C-0' }, 'D');
    assert.equal(selada.find((a) => a.id === 'postura_iai').unlocked, true);
    assert.equal(selada.find((a) => a.id === 'kireme').unlocked, false);
    assert.equal(selada.find((a) => a.id === 'corte_julgamento').unlocked, false);

    const pactoD = evaluateYamatoAbilities({ stage: 1, capacity: 'C-I' }, 'D');
    assert.equal(pactoD.find((a) => a.id === 'kireme').unlocked, true);
    assert.equal(pactoD.find((a) => a.id === 'desmantelar').unlocked, true);
    assert.equal(pactoD.find((a) => a.id === 'corte_julgamento').unlocked, false);

    const dtRankB = evaluateYamatoAbilities({ stage: 2, capacity: 'C-II' }, 'B');
    assert.equal(dtRankB.find((a) => a.id === 'corte_julgamento').unlocked, true);
    assert.equal(dtRankB.find((a) => a.id === 'shoshin_invocar').unlocked, true);
    assert.equal(dtRankB.find((a) => a.id === 'fudoshin').unlocked, false);
    assert.equal(dtRankB.find((a) => a.id === 'corte_do_mundo').unlocked, false);

    const sdtRankS = evaluateYamatoAbilities({ stage: 3, capacity: 'C-III' }, 'S');
    assert.equal(sdtRankS.find((a) => a.id === 'corte_do_mundo').unlocked, true);
    assert.equal(sdtRankS.find((a) => a.id === 'hakai_extincao').unlocked, true);
    assert.equal(sdtRankS.find((a) => a.id === 'hakai_estrela_preparar').unlocked, false);

    const sdtRankSS = evaluateYamatoAbilities({ stage: 3, capacity: 'C-IV' }, 'SS');
    assert.equal(sdtRankSS.find((a) => a.id === 'fudoshin').unlocked, true);
    assert.equal(sdtRankSS.find((a) => a.id === 'hakai_estrela_preparar').unlocked, true);
});

test('Hakai: Extinção usa 3×dado (balanceamento 2026-11-28) e Capacidade controla duração sem Alma', () => {
    assert.equal(yamatoRankDiceFormula('S', 3), '6d6');
    assert.equal(yamatoRankDiceFormula('SS', 3), '6d8');
    assert.equal(yamatoRankDiceFormula('A', 1), '1d12');

    assert.equal(yamatoStageActivationCheck({ pacted: true, capacity: 'C-I' }, 2, 'D', 'c1').rounds, 2);
    assert.equal(yamatoStageActivationCheck({ pacted: true, capacity: 'C-II' }, 2, 'D', 'c1').rounds, 3);
    assert.equal(yamatoStageActivationCheck({ pacted: true, capacity: 'C-III' }, 2, 'S', 'c1').rounds, 4);
    assert.equal(yamatoStageActivationCheck({ pacted: true, capacity: 'C-IV' }, 2, 'SS', 'c1').rounds, 5);
    assert.equal(yamatoStageActivationCheck({ pacted: true, capacity: 'C-III' }, 3, 'S', 'c1').rounds, 2);
    assert.equal(yamatoStageActivationCheck({ pacted: true, capacity: 'C-IV' }, 3, 'SS', 'c1').rounds, 3);
    assert.equal(yamatoStageActivationCheck({ pacted: true, capacity: 'C-II' }, 3, 'SS', 'c1').ok, false);

    const after1 = tickYamatoStageOnRound({ stage: 2, pacted: true, stageRoundsLeft: 2, combat: { combatId: 'c1' } }, 'c1', 2);
    assert.equal(after1.expired, false);
    assert.equal(after1.state.stageRoundsLeft, 1);

    const after2 = tickYamatoStageOnRound(after1.state, 'c1', 3);
    assert.equal(after2.expired, true);
    assert.equal(after2.state.stage, 1);
});

test('Postura Iai arma Vantagem + Crítico 16 e Desmantelar / Hakai Extinção rolam FDV e incrementam Cisão', async () => {
    const f = makeYamatoFixture({ rank: 'SS', stage: 3, capacity: 'C-IV', fdv: 5 });

    const iai = await executeYamatoV3Ability({ item: f.item, actor: f.actor, abilityId: 'postura_iai' });
    assert.equal(iai.ok, true);
    assert.equal(getYamatoV3State(f.item).iaiActive, true);
    const pending = specialWeaponPendingForAttack(f.actor, f.item);
    assert.equal(pending.advantage, true);
    assert.equal(pending.criticalThreshold, 16);

    const ext = await executeYamatoV3Ability({ item: f.item, actor: f.actor, abilityId: 'hakai_extincao' });
    assert.equal(ext.ok, true);
    assert.equal(ext.damageFormula, '5 + 6d8');
    assert.equal(getYamatoV3State(f.item).cisao, 1);
});

test('Ruptura Temporária (CD 15 fixa) nunca causa Possessão automática e Disputa favorece empate ao portador', async () => {
    const f = makeYamatoFixture({ rank: 'SS', stage: 2, capacity: 'C-IV', fdv: 4 });
    assert.equal(YAMATO_V3_CD, 15);
    assert.equal(yamatoKairenDisputeMod('D'), 3);
    assert.equal(yamatoKairenDisputeMod('S'), 4);
    assert.equal(yamatoKairenDisputeMod('SS'), 5);
    assert.equal(yamatoCisaoPenalty(3), -1);
    assert.equal(yamatoCisaoPenalty(4), -2);

    f.setNextRoll(12);
    const failRuptura = await executeYamatoV3Ability({ item: f.item, actor: f.actor, abilityId: 'yamato.v3.ruptura', extra: { grau: 1 } });
    assert.equal(failRuptura.ok, true);
    assert.equal(failRuptura.success, false);
    assert.equal(failRuptura.state.cisao, 1);
    assert.equal(failRuptura.state.possessionPhase, 0);

    // Empate favorece o portador (15 vs 15)
    f.setNextRoll(15);
    const dispute = await executeYamatoV3Ability({ item: f.item, actor: f.actor, abilityId: 'yamato.v3.disputa', extra: { allies: 0 } });
    assert.equal(dispute.ok, true);
    assert.equal(dispute.winner, 'portador');
});

test('openSpecialWeaponAbilities abre o console Yamato v3.0 e exports legados permanecem intactos', async () => {
    const f = makeYamatoFixture({ rank: 'B', stage: 1, capacity: 'C-I' });
    let capturedHtml = '';
    globalThis.foundry = {
        applications: {
            api: {
                DialogV2: {
                    wait: async (cfg) => {
                        capturedHtml = cfg.content;
                        return null;
                    },
                },
            },
        },
    };
    await openSpecialWeaponAbilities({ item: f.item, actor: f.actor });
    assert.match(capturedHtml, /na-yamato-console/);
    assert.match(capturedHtml, /7 \+ FDV \+ 1d10/);

    assert.equal(isYamatoWeapon(f.item), true);
    assert.equal(normalizeYamatoSide('Forseti'), 'forseti');
    assert.equal(isSpecialWeaponAwakened({ arma_especial_estado_atual: 'Primeiro Despertar' }), true);
    assert.equal(rankAtLeast('B', 'B'), true);
    assert.equal(yamatoOrochiBonusState(5).bonus, 4);
});

test('catálogo special-weapons.json publica Yamato v3.0 Kairen com template NASpecialWeaponTpl00001', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const catalog = JSON.parse(fs.readFileSync(path.join(root, 'catalogs', 'special-weapons.json'), 'utf8'));
    const yamato = catalog.documents.find((doc) => doc._id === 'b6e0c83df19a4d72');
    assert.ok(yamato, 'Yamato deve existir no catálogo special-weapons.json');
    assert.equal(yamato.system.template, 'NASpecialWeaponTpl00001');
    assert.equal(yamato.system.props.arma_nome, "Yamato The Rift-Walker's Legacy");
    assert.match(JSON.stringify(yamato), /Kairen/);
    assert.match(JSON.stringify(yamato), /Hakai: Extinção/);
    assert.match(JSON.stringify(yamato), /3×dado|3xdado/);
});

test('weaponProfilesForActor soma FDV (atributos_dano) travado em 7 + FDV + 2d8 no Rank SS', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const { weaponProfilesForActor } = await import('../scripts/weapon-service.mjs');
    const { weaponProfileEntries } = await import('../scripts/damage-service.mjs');
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const catalog = JSON.parse(fs.readFileSync(path.join(root, 'catalogs', 'special-weapons.json'), 'utf8'));
    const yamato = catalog.documents.find((doc) => doc._id === 'b6e0c83df19a4d72');
    const profiles = weaponProfilesForActor(yamato.system.props, { nvl_pj: 'nvl_12' });
    assert.ok(profiles.length >= 1);
    const entries = weaponProfileEntries(profiles[0], { for: 1, dex: 3, fdv: 4 });
    assert.equal(entries[0].dado, '2d8');
    assert.equal(entries[0].fixo, 11);
});
