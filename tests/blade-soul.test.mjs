import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
setupFoundryMocks();

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { MODULE_ID } from '../scripts/constants.mjs';
import { SETTINGS } from '../scripts/settings.mjs';
import {
    BLADE_SOUL_BAPTISMS,
    BLADE_SOUL_COLORS,
    BLADE_SOUL_FLAG,
    BLADE_SOUL_PROP_KEY,
    BLADE_SOUL_SOCKET_TYPE,
    bladeSoulBreathingPdrDiscount,
    bladeSoulCinematicMarkup,
    bladeSoulColorFromMetalKey,
    bladeSoulColorToMetalKey,
    bladeSoulDerivedBonuses,
    bladeSoulSummary,
    bladeSoulSummaryLine,
    normalizeBladeSoulCinematicPayload,
} from '../scripts/blade-soul-core.mjs';
import {
    openBladeSoulManager,
    playBladeSoulCinematic,
    registerBladeSoulRuntime,
} from '../scripts/blade-soul-service.mjs';
import { runCanonicalBreathingForm } from '../scripts/breathing-pipeline.mjs';
import { resolveSlayerDerivedBonuses } from '../scripts/derived-bonus-service.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GLOBALS = ['game', 'ui', 'foundry', 'ChatMessage', 'canvas', 'fromUuid'];
const SAVED = Object.fromEntries(
    GLOBALS.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
);

afterEach(() => {
    for (const key of GLOBALS) {
        if (SAVED[key]) Object.defineProperty(globalThis, key, SAVED[key]);
        else delete globalThis[key];
    }
});

function createSocketMock() {
    const emitted = [];
    const handlers = new Map();
    return {
        emitted,
        on(channel, fn) {
            if (!handlers.has(channel)) handlers.set(channel, []);
            handlers.get(channel).push(fn);
        },
        emit(channel, payload) {
            emitted.push({ channel, payload });
        },
        dispatch(channel, payload) {
            for (const fn of handlers.get(channel) ?? []) fn(payload);
        },
        listenerCount(channel) {
            return (handlers.get(channel) ?? []).length;
        },
    };
}

function makeHwanActor(bladeSoul = {}) {
    const json = JSON.stringify(bladeSoul);
    const updates = [];
    const actor = {
        id: 'hwan-1',
        uuid: 'Actor.hwan1',
        name: 'Hwan Enko <Asmodeus>',
        documentName: 'Actor',
        system: {
            template: 'naslayertpl00001',
            props: {
                [BLADE_SOUL_PROP_KEY]: json,
                pdr_slayer_gasto_valor: 0,
            },
        },
        items: [],
        flags: { [MODULE_ID]: { [BLADE_SOUL_FLAG]: bladeSoul } },
        getFlag(mod, key) {
            return this.flags?.[mod]?.[key];
        },
        async setFlag(mod, key, val) {
            this.flags[mod] ??= {};
            this.flags[mod][key] = val;
        },
        async update(patch, options) {
            updates.push({ patch, options });
            for (const [k, v] of Object.entries(patch)) {
                if (k.startsWith('system.props.')) this.system.props[k.slice(13)] = v;
            }
        },
    };
    return { actor, updates };
}

test('assets MP4 de Batismo de Forja e Primeiro Toque Cinza existem e têm cabeçalho ftyp válido', async () => {
    for (const file of ['batismo-de-forja.mp4', 'primeiro-toque-cinza.mp4']) {
        const buffer = await readFile(path.join(ROOT, 'assets', 'media', file));
        assert.ok(buffer.length > 100_000, `${file} precisa ter conteúdo real`);
        assert.equal(buffer.subarray(4, 8).toString('ascii'), 'ftyp', `${file} deve ser MP4 válido`);
    }
});

test('catálogo canônico tem exatamente 12 Cores (1..12) e 6 Batismos (1..6)', () => {
    assert.equal(BLADE_SOUL_COLORS.length, 12);
    assert.equal(BLADE_SOUL_COLORS[0].key, 'cinza');
    assert.equal(BLADE_SOUL_COLORS[0].pdrDiscount, 1);
    assert.equal(BLADE_SOUL_BAPTISMS.length, 6);
    assert.equal(BLADE_SOUL_BAPTISMS[4].startingMarks, 1);
    assert.equal(BLADE_SOUL_BAPTISMS[5].pdrMaxBonus, 5);
});

test('Cor Cinza e Identidade acumulam (-2 PDR) no Homebrew e ficam 0 em Vanilla', () => {
    const dualidadeCinza = bladeSoulSummary({ color: 'cinza', marks: 0, mist: 0 });
    assert.equal(dualidadeCinza.stage.key, 'dualidade');
    assert.equal(dualidadeCinza.colorPdrDiscount, 1);
    assert.equal(dualidadeCinza.identityPdrDiscount, 0);
    assert.equal(dualidadeCinza.totalPdrDiscount, 1);
    assert.equal(dualidadeCinza.pdrMaxBonus, 0);

    const simbioseMestreCinza = bladeSoulSummary({ color: 'cinza', baptism: 'mestre', marks: 8, mist: 0 });
    assert.equal(simbioseMestreCinza.stage.key, 'simbiose');
    assert.equal(simbioseMestreCinza.pdrMaxBonus, 15);

    const identidadeCinza = bladeSoulSummary({ color: 'cinza', marks: 25, mist: 5 });
    assert.equal(identidadeCinza.stage.key, 'identidade');
    assert.equal(identidadeCinza.mistImmune, true);
    assert.equal(identidadeCinza.effectiveMist, 0);
    assert.equal(identidadeCinza.totalPdrDiscount, 2);
    assert.equal(identidadeCinza.pdrMaxBonus, 30);

    const nevoaAltaOutraCor = bladeSoulSummary({ color: 'azul', marks: 25, mist: 5 });
    assert.equal(nevoaAltaOutraCor.silenced, true);
    assert.equal(nevoaAltaOutraCor.attackPenalty, -2);
    assert.equal(nevoaAltaOutraCor.totalPdrDiscount, 0);
    assert.equal(nevoaAltaOutraCor.pdrMaxBonus, 0);

    const { actor } = makeHwanActor({ color: 'cinza', marks: 25, mist: 0 });
    assert.equal(bladeSoulBreathingPdrDiscount(actor, { metalVariant: 'homebrew' }), 2);
    assert.equal(bladeSoulBreathingPdrDiscount(actor, { metalVariant: 'vanilla' }), 0);

    const homebrewSources = bladeSoulDerivedBonuses(actor.system.props, { metalVariant: 'homebrew' });
    assert.equal(homebrewSources.length, 1);
    assert.equal(homebrewSources[0].channel, 'pdrMaximo');
    assert.equal(homebrewSources[0].value, 30);
    assert.deepEqual(bladeSoulDerivedBonuses(actor.system.props, { metalVariant: 'vanilla' }), []);
});

test('resolveSlayerDerivedBonuses inclui Alma da Lâmina só no Homebrew e isola no Vanilla', () => {
    const props = {
        [BLADE_SOUL_PROP_KEY]: JSON.stringify({ color: 'cinza', baptism: 'mestre', marks: 16, mist: 0 }),
    };
    const homebrew = resolveSlayerDerivedBonuses(props, { rulesProfile: 'homebrew' });
    assert.equal(homebrew.channels.pdrMaximo.total, 25);

    const vanilla = resolveSlayerDerivedBonuses(props, { rulesProfile: 'vanilla' });
    assert.equal(vanilla.channels.pdrMaximo.total, 0);
});

test('runCanonicalBreathingForm aplica desconto de PDR da Cor Cinza e acumula Identidade até mínimo 0', async () => {
    const { actor } = makeHwanActor({ color: 'cinza', marks: 25, mist: 0 });
    const patches = [];
    const runtime = {
        notify: { warn() {}, info() {} },
        getBreathLevel: () => 4,
        getPdrCurrent: () => 10,
        getPdrDiscount: () => bladeSoulBreathingPdrDiscount(actor, { metalVariant: 'homebrew' }),
        getProps: (a) => a.system.props,
        consumeActions: async () => ({ ok: true, patch: {} }),
        applyPatch: async (_a, patch) => patches.push(patch),
        resolveCardTargets: () => [],
        rollHit: async () => ({ hits: 1, attempts: [{ hit: true, critical: false }], weapon: null }),
        rollDamage: async () => {},
        postUsage: async () => {},
    };

    // Pedra_01 nível 1 custa 1 PDR; com Cinza + Identidade (-2) cai para 0 (não negativo)
    const res = await runCanonicalBreathingForm({
        actor,
        respiracao: 'Pedra',
        formaId: 'pedra_01',
        level: 1,
        runtime,
    });
    assert.equal(res.ok, true);
    assert.equal(patches.at(-1)['system.props.pdr_slayer_gasto_valor'], undefined);

    // Pedra_02 nível 1 custa 3 PDR; com Cinza + Identidade (-2) gasta exatamente 1 PDR
    const res3 = await runCanonicalBreathingForm({
        actor,
        respiracao: 'Pedra',
        formaId: 'pedra_02',
        level: 1,
        runtime,
    });
    assert.equal(res3.ok, true);
    assert.equal(patches.at(-1)['system.props.pdr_slayer_gasto_valor'], 1);
});

test('openBladeSoulManager exige GM + Homebrew e bloqueia em Vanilla', async () => {
    const warns = [];
    const { actor, updates } = makeHwanActor();
    globalThis.game = {
        user: { id: 'gm-1', isGM: false },
        actors: [actor],
        settings: { get: () => JSON.stringify({ metal: 'homebrew' }) },
    };
    globalThis.canvas = { ready: true, tokens: { controlled: [{ actor }] } };
    globalThis.ui = { notifications: { warn: (m) => warns.push(m), info: () => {} } };
    globalThis.foundry = { applications: { api: { DialogV2: { wait: async () => assert.fail('não deve abrir diálogo') } } } };

    await assert.rejects(openBladeSoulManager(), /Somente o GM/);

    globalThis.game.user.isGM = true;
    globalThis.game.settings = {
        get: (_m, key) => (key === SETTINGS.rulesSelection ? JSON.stringify({ metal: 'vanilla' }) : 'vanilla'),
    };
    const vanillaGate = await openBladeSoulManager();
    assert.equal(vanillaGate.ok, false);
    assert.match(vanillaGate.reason, /Homebrew/);
    assert.equal(updates.length, 0);

    // Em Homebrew, GM salva Estado e escapa XSS no HTML
    globalThis.game.settings = {
        get: () => JSON.stringify({ metal: 'homebrew' }),
    };
    let renderedHtml = '';
    globalThis.foundry.applications.api.DialogV2.wait = async (cfg) => {
        renderedHtml = cfg.content;
        return {
            mode: 'save',
            actorId: actor.uuid,
            state: { color: 'cinza', baptism: 'mestre', marks: 10, mist: 1, koeName: 'Kage' },
        };
    };
    const saved = await openBladeSoulManager();
    assert.equal(saved.ok, true);
    assert.equal(saved.summary.color.key, 'cinza');
    assert.equal(saved.summary.pdrMaxBonus, 15);
    assert.doesNotMatch(renderedHtml, /<Asmodeus>/);
    assert.match(renderedHtml, /Hwan Enko &lt;Asmodeus&gt;/);
});

test('cinemáticas da Alma da Lâmina validam allowlist fixa, escapam XSS e transmitem por socket', () => {
    assert.equal(normalizeBladeSoulCinematicPayload({ kind: 'url-maliciosa' }), null);

    const payload = normalizeBladeSoulCinematicPayload({
        kind: 'primeiro-toque-cinza',
        actorName: 'Hwan Enko <script>alert(1)</script>',
        weaponName: 'Yamato',
    });
    assert.match(payload.videoPath, /assets\/media\/primeiro-toque-cinza\.mp4$/);

    const html = bladeSoulCinematicMarkup(payload, { reducedMotion: false });
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

    const socket = createSocketMock();
    globalThis.game = { socket };
    assert.equal(registerBladeSoulRuntime(), true);
    assert.equal(registerBladeSoulRuntime(), false);

    const played = playBladeSoulCinematic({ kind: 'batismo-forja', actorName: 'Hwan Enko' }, { broadcast: true });
    assert.equal(played.ok, true);
    assert.equal(socket.emitted.length, 1);
    assert.equal(socket.emitted[0].payload.type, BLADE_SOUL_SOCKET_TYPE);
    assert.match(socket.emitted[0].payload.payload.videoPath, /batismo-de-forja\.mp4$/);

    assert.doesNotThrow(() => {
        socket.dispatch(`module.${MODULE_ID}`, { type: BLADE_SOUL_SOCKET_TYPE, payload: { kind: 'invalido' } });
    });
});

test('metal_escolhido da ficha sincroniza com Alma da Lâmina no Homebrew e zera em Vanilla', async () => {
    assert.equal(bladeSoulColorFromMetalKey('metal_cinza'), 'cinza');
    assert.equal(bladeSoulColorFromMetalKey('metal_preto'), 'preta');
    assert.equal(bladeSoulColorFromMetalKey('metal_preta'), 'preta');
    assert.equal(bladeSoulColorFromMetalKey('metal_escolha_base'), '');
    assert.equal(bladeSoulColorToMetalKey('preta'), 'metal_preto');
    assert.equal(bladeSoulColorToMetalKey('cinza'), 'metal_cinza');

    const sheetOnlyActor = {
        id: 'sheet-only',
        documentName: 'Actor',
        system: { template: 'naslayertpl00001', props: { metal_escolhido: 'metal_cinza' } },
        items: [],
    };
    assert.equal(bladeSoulBreathingPdrDiscount(sheetOnlyActor, { metalVariant: 'homebrew' }), 1);
    assert.equal(bladeSoulBreathingPdrDiscount(sheetOnlyActor, { metalVariant: 'vanilla' }), 0);

    const line = bladeSoulSummaryLine({
        color: 'cinza',
        baptism: 'mestre',
        marks: 25,
        mist: 0,
        koeName: 'Kage',
    });
    assert.match(line, /Cinza/);
    assert.match(line, /Estágio IV/);
    assert.match(line, /Koe: Kage/);
    assert.match(line, /PDR Máx \+35/);
    assert.match(line, /Formas -2 PDR/);

    const { actor, updates } = makeHwanActor();
    globalThis.game = {
        user: { id: 'gm-1', isGM: true },
        actors: [actor],
        settings: { get: () => JSON.stringify({ metal: 'homebrew' }) },
    };
    globalThis.ui = { notifications: { warn: () => {}, info: () => {} } };
    globalThis.foundry = {
        applications: {
            api: {
                DialogV2: {
                    wait: async () => ({
                        mode: 'save',
                        actorId: actor.uuid,
                        state: { color: 'cinza', baptism: 'mestre', marks: 25, mist: 0, koeName: 'Kage' },
                    }),
                },
            },
        },
    };
    await openBladeSoulManager({ actor, actorUuid: actor.uuid });
    const lastPatch = updates.at(-1).patch;
    assert.equal(lastPatch['system.props.metal_escolhido'], 'metal_cinza');
    assert.equal(lastPatch['system.props.alma_lamina_pdr_bonus'], 35);
    assert.match(lastPatch['system.props.alma_lamina_resumo'], /PDR Máx \+35/);
});

test('template Slayer integra Alma da Lâmina na aba Habilidades e isola do Vanilla', async () => {
    const tpl = JSON.parse(await readFile(path.join(ROOT, 'src', 'templates', 'actors', 'slayer-template.json'), 'utf8'));
    const pkg = JSON.parse(await readFile(path.join(ROOT, 'src', 'imports', 'csb-import-slayer-template.json'), 'utf8'));

    for (const system of [tpl.system, pkg.actors[0].data]) {
        const headerChoices = system.header.contents.find((n) => n.key === 'slayer_homebrew_choices');
        const metal = headerChoices.contents.find((n) => n.key === 'metal_escolhido');
        assert.equal(metal.visibilityFormula, "not ref('na_regras_metal', 0) and nvl_num >= 2");

        const tabs = system.body.contents.find((n) => n.type === 'tabbedPanel').contents;
        const habTab = tabs.find((n) => n.key === 'habilidades_slayer_tab');
        const almaPanel = habTab.contents.find((n) => n.key === 'slayer_alma_lamina_panel');
        assert.ok(almaPanel, 'slayer_alma_lamina_panel deve existir em habilidades_slayer_tab');
        assert.equal(almaPanel.visibilityFormula, "not ref('na_regras_metal', 0)");
        assert.deepEqual(
            almaPanel.contents.map((n) => n.key),
            [
                'alma_lamina_resumo_view',
                'alma_lamina_gerenciar_btn',
                'alma_lamina_video_batismo_btn',
                'alma_lamina_video_toque_btn',
            ]
        );

        const cfgTab = tabs.find((n) => n.key === 'configs_tab');
        const storagePanel = cfgTab.contents.find((n) => n.key === 'alma_lamina_slayer_storage_panel');
        assert.ok(storagePanel, 'alma_lamina_slayer_storage_panel deve existir em configs_tab');
        assert.equal(storagePanel.visibilityFormula, "not ref('na_regras_metal', 0)");

        const pdrHidden = system.hidden.find((h) => h.name === 'pdr_slayer_total');
        assert.match(
            pdrHidden.value,
            /\+\(ref\('na_regras_metal', 0\) \? 0 : ref\('alma_lamina_pdr_bonus', 0\)\)\}\$$/
        );
    }
});
