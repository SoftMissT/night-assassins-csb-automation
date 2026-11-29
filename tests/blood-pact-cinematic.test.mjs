import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { MODULE_ID } from '../scripts/constants.mjs';
import { PACKAGE_ASSET_DIRS } from '../tools/prepare-package-tree.mjs';
import {
    BLOOD_PACT_CINEMATIC_SOCKET_TYPE,
    BLOOD_PACT_PRESET_WEAPONS,
    BLOOD_PACT_TIMING,
    BLOOD_PACT_VIDEO_PATH,
    bloodPactCinematicMarkup,
    bloodPactRitualPreviewState,
    computeDrainProgress,
    normalizeBloodPactCinematicPayload,
} from '../scripts/blood-pact-cinematic-core.mjs';
import {
    openBloodPactRitualTool,
    playBloodPactCinematic,
    registerBloodPactCinematicRuntime,
    ritualDialogHtml,
} from '../scripts/blood-pact-cinematic-service.mjs';
import { openDualSoulCeremony } from '../scripts/dual-soul-ceremony-service.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GLOBALS = ['game', 'ui', 'foundry', 'ChatMessage', 'Roll', 'canvas', 'fromUuid'];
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

function ritualFixture({ isGM = true, current = 80, taken = 20, decision = null } = {}) {
    const writes = [];
    const chats = [];
    const notices = { warn: [], info: [], error: [] };
    const socket = createSocketMock();
    const dialogs = [];

    const actor = {
        id: 'slayer-1',
        uuid: 'Actor.slayer1',
        name: 'Seong-hwan Ryu',
        documentName: 'Actor',
        system: {
            template: 'naslayertpl00001',
            props: {
                pdv_slayer_atual: current,
                pdv_slayer_dano_tomado: taken,
            },
        },
        async update(patch, options) {
            writes.push({ patch, options });
            const before = this.system.props.pdv_slayer_dano_tomado;
            this.system.props.pdv_slayer_dano_tomado = patch['system.props.pdv_slayer_dano_tomado'];
            this.system.props.pdv_slayer_atual -= this.system.props.pdv_slayer_dano_tomado - before;
        },
    };

    globalThis.game = {
        user: { id: 'gm-1', isGM, character: null },
        actors: [actor],
        socket,
        settings: { get: () => 'publicroll' },
        packs: new Map(),
        dice3d: null,
    };
    globalThis.canvas = { ready: true, tokens: { controlled: [{ actor }] } };
    globalThis.ui = {
        notifications: {
            warn: (m) => notices.warn.push(m),
            info: (m) => notices.info.push(m),
            error: (m) => notices.error.push(m),
        },
    };
    globalThis.ChatMessage = {
        getSpeaker: () => ({}),
        create: async (data) => {
            chats.push(data);
            return { id: `chat-${chats.length}` };
        },
    };
    globalThis.foundry = {
        applications: {
            api: {
                DialogV2: {
                    wait: async (config) => {
                        dialogs.push(config);
                        return typeof decision === 'function' ? decision(config) : decision;
                    },
                },
            },
        },
    };

    return { actor, writes, chats, notices, socket, dialogs };
}

test('asset MP4 do Pacto de Sangue existe em assets/media e entra no pacote', async () => {
    assert.ok(PACKAGE_ASSET_DIRS.includes('media'));
    const videoFile = path.join(ROOT, 'assets', 'media', 'pacto-de-sangue.mp4');
    const buffer = await readFile(videoFile);
    assert.ok(buffer.length > 100_000, 'arquivo de vídeo deve ter conteúdo real');
    assert.equal(buffer.subarray(4, 8).toString('ascii'), 'ftyp', 'container deve ser MP4 válido');
});

test('catálogo de presets do Controle GM inclui todas as 20 armas v3.0 agrupadas por portador', () => {
    assert.equal(BLOOD_PACT_PRESET_WEAPONS.length, 20);
    for (const entry of BLOOD_PACT_PRESET_WEAPONS) {
        assert.ok(entry.group && entry.group.trim().length > 0, `preset sem grupo: ${entry.weapon}`);
    }
    const weapons = new Set(BLOOD_PACT_PRESET_WEAPONS.map((e) => e.weapon));
    for (const required of [
        'Dragon Slayer',
        'Rhitta',
        'Demon-Slayer Sword',
        'Machados de Olaf',
        'Fusion Sword',
        'Ultima Weapon (Keyblade)',
        'Yamato',
        'Gilgamesh',
    ]) {
        assert.ok(weapons.has(required), `preset ausente: ${required}`);
    }
    const gilgamesh = BLOOD_PACT_PRESET_WEAPONS.find((e) => e.weapon === 'Gilgamesh');
    assert.equal(gilgamesh.demon, 'Solvaren');
});

test('bloodPactRitualPreviewState e ritualDialogHtml montam 2 colunas, optgroups e escapam XSS', () => {
    const valid = bloodPactRitualPreviewState({
        actorName: 'Son Min',
        weaponName: 'Fusion Sword',
        demonName: 'Virelith',
        payment: { current: 80, remaining: 8, cost: 72 },
    });
    assert.equal(valid.hasValidPdv, true);
    assert.equal(valid.current, '80');
    assert.equal(valid.remaining, '8');
    assert.equal(valid.cost, '+72');
    assert.equal(valid.afterPct, 10);

    const missing = bloodPactRitualPreviewState({ actorName: 'Ryu', payment: null });
    assert.equal(missing.hasValidPdv, false);
    assert.equal(missing.current, '—');

    const actor = { id: 'a1', uuid: 'Actor.a1', name: 'Son Min <script>x</script>' };
    const html = ritualDialogHtml({
        actors: [actor],
        selectedActor: actor,
        payment: { current: 80, remaining: 8, cost: 72 },
    });
    assert.match(html, /class="[^"]*na-blood-ritual-console"/);
    assert.match(html, /class="na-blood-ritual-grid"/);
    assert.match(html, /<optgroup label="Seong-hwan Ryu">/);
    assert.match(html, /data-na-preview-weapon/);
    assert.match(html, /data-na-preview-demon/);
    assert.match(html, /data-na-preview-actor/);
    assert.match(html, /data-na-preview-current/);
    assert.match(html, /data-na-preview-remaining/);
    assert.match(html, /data-na-preview-cost/);
    assert.match(html, /data-na-preview-bar/);
    assert.match(html, /data-na-preview-warning/);
    assert.doesNotMatch(html, /<script>x<\/script>/);
    assert.match(html, /Son Min &lt;script&gt;x&lt;\/script&gt;/);
});

test('openBloodPactRitualTool guarda snapshot de PDV mesmo ao trocar para outro Caçador no dropdown', async () => {
    const writes = [];
    const notices = { warn: [], info: [], error: [] };
    const socket = createSocketMock();
    const actorA = {
        id: 'a1',
        uuid: 'Actor.a1',
        name: 'Son Min',
        documentName: 'Actor',
        system: { template: 'naslayertpl00001', props: { pdv_slayer_atual: 90, pdv_slayer_dano_tomado: 0 } },
        async update() {},
    };
    const actorB = {
        id: 'b2',
        uuid: 'Actor.b2',
        name: 'Seong-hwan Ryu',
        documentName: 'Actor',
        system: { template: 'naslayertpl00001', props: { pdv_slayer_atual: 80, pdv_slayer_dano_tomado: 20 } },
        async update(patch, options) {
            writes.push({ patch, options });
        },
    };
    globalThis.game = {
        user: { id: 'gm-1', isGM: true, character: null },
        actors: [actorA, actorB],
        socket,
        settings: { get: () => 'publicroll' },
        packs: new Map(),
        dice3d: null,
    };
    globalThis.canvas = { ready: true, tokens: { controlled: [{ actor: actorA }] } };
    globalThis.ui = {
        notifications: {
            warn: (m) => notices.warn.push(m),
            info: (m) => notices.info.push(m),
            error: (m) => notices.error.push(m),
        },
    };
    globalThis.ChatMessage = { getSpeaker: () => ({}), create: async () => ({ id: 'c1' }) };
    globalThis.foundry = {
        applications: {
            api: {
                DialogV2: {
                    wait: async () => {
                        actorB.system.props.pdv_slayer_atual = 50;
                        return {
                            mode: 'charge',
                            actorId: 'Actor.b2',
                            weaponName: 'Dragon Slayer',
                            demonName: 'Vorgrim',
                            broadcast: true,
                        };
                    },
                },
            },
        },
    };

    assert.equal(await openBloodPactRitualTool(), null);
    assert.equal(writes.length, 0);
    assert.equal(socket.emitted.length, 0);
    assert.match(notices.warn[0], /PDV mudou/);
});

test('normalizeBloodPactCinematicPayload valida números, aplica defaults e rejeita inválidos', () => {
    assert.equal(normalizeBloodPactCinematicPayload(null), null);
    assert.equal(normalizeBloodPactCinematicPayload({ pdvBefore: -5, pdvAfter: 1 }), null);
    assert.equal(normalizeBloodPactCinematicPayload({ pdvBefore: 'abc', pdvAfter: 10 }), null);

    const safe = normalizeBloodPactCinematicPayload({
        actorName: '  Son Min  ',
        weaponName: 'Fusion Sword',
        demonName: 'Virelith',
        pdvBefore: 80,
        pdvAfter: 8,
    });
    assert.equal(safe.actorName, 'Son Min');
    assert.equal(safe.cost, 72);
    assert.equal(safe.barBeforePct, 100);
    assert.equal(safe.barAfterPct, 10);
    assert.equal(safe.preview, false);
});

test('computeDrainProgress sincroniza drenagem entre 1.2s e pico do selo aos 4.0s', () => {
    const payload = normalizeBloodPactCinematicPayload({ pdvBefore: 100, pdvAfter: 10 });

    const before = computeDrainProgress(800, payload);
    assert.equal(before.currentPdv, 100);
    assert.equal(before.barPct, 100);
    assert.equal(before.sealRevealed, false);

    const mid = computeDrainProgress(
        (BLOOD_PACT_TIMING.drainStartMs + BLOOD_PACT_TIMING.sealPeakMs) / 2,
        payload
    );
    assert.equal(mid.currentPdv, 55);
    assert.equal(mid.sealRevealed, false);

    const peak = computeDrainProgress(BLOOD_PACT_TIMING.sealPeakMs, payload);
    assert.equal(peak.currentPdv, 10);
    assert.equal(peak.barPct, 10);
    assert.equal(peak.sealRevealed, true);
});

test('bloodPactCinematicMarkup escapa XSS, fixa caminho seguro do vídeo e respeita reduced-motion', () => {
    const xssPayload = {
        actorName: '<script>alert(1)</script>',
        weaponName: '"><img src=x onerror=alert(2)>',
        demonName: "Vorgrim's <svg>",
        pdvBefore: 50,
        pdvAfter: 5,
    };
    const fullHtml = bloodPactCinematicMarkup(xssPayload, { reducedMotion: false });
    assert.ok(fullHtml.includes(`<video class="na-blood-cinematic-video" src="${BLOOD_PACT_VIDEO_PATH}"`));
    assert.doesNotMatch(fullHtml, /<script|<img|<svg/iu);
    assert.match(fullHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.match(fullHtml, /&quot;&gt;&lt;img src=x onerror=alert\(2\)&gt;/);

    const reducedHtml = bloodPactCinematicMarkup(xssPayload, { reducedMotion: true });
    assert.doesNotMatch(reducedHtml, /<video/iu);
    assert.match(reducedHtml, /na-blood-cinematic-static-seal/);
    assert.match(reducedHtml, /data-na-pdv-count>5</);
});

test('socket da cinemática registra idempotentemente, transmite e ignora mensagens inválidas', () => {
    const socket = createSocketMock();
    globalThis.game = { socket };

    assert.equal(registerBloodPactCinematicRuntime(), true);
    assert.equal(registerBloodPactCinematicRuntime(), false);
    assert.equal(socket.listenerCount(`module.${MODULE_ID}`), 1);

    const result = playBloodPactCinematic(
        { actorName: 'Ryu', weaponName: 'Dragon Slayer', demonName: 'Vorgrim', pdvBefore: 80, pdvAfter: 8 },
        { broadcast: true }
    );
    assert.equal(result.ok, true);
    assert.equal(result.broadcasted, true);
    assert.equal(socket.emitted.length, 1);
    assert.equal(socket.emitted[0].channel, `module.${MODULE_ID}`);
    assert.equal(socket.emitted[0].payload.type, BLOOD_PACT_CINEMATIC_SOCKET_TYPE);
    assert.equal(socket.emitted[0].payload.payload.demonName, 'Vorgrim');

    // Mensagens de outros tipos ou malformadas nunca lançam exceção
    assert.doesNotThrow(() => {
        socket.dispatch(`module.${MODULE_ID}`, { type: 'otherEvent', payload: null });
        socket.dispatch(`module.${MODULE_ID}`, { type: BLOOD_PACT_CINEMATIC_SOCKET_TYPE, payload: { pdvBefore: 'bad' } });
        socket.dispatch(`module.${MODULE_ID}`, socket.emitted[0].payload);
    });
});

test('openBloodPactRitualTool recusa não-GM antes do diálogo e revalida após decisão', async () => {
    const f = ritualFixture({ isGM: false });
    await assert.rejects(openBloodPactRitualTool(), /Somente o GM/);
    assert.equal(f.dialogs.length, 0);
    assert.equal(f.writes.length, 0);

    const f2 = ritualFixture({
        isGM: true,
        decision: () => {
            globalThis.game.user.isGM = false;
            return { mode: 'charge', actorId: 'Actor.slayer1', weaponName: 'Rhitta', demonName: 'Vaelthrys', broadcast: true };
        },
    });
    await assert.rejects(openBloodPactRitualTool(), /Somente o GM/);
    assert.equal(f2.writes.length, 0);
    assert.equal(f2.socket.emitted.length, 0);
});

test('openBloodPactRitualTool em modo prévia transmite cinemática sem alterar PDV nem chat', async () => {
    const f = ritualFixture({
        current: 64,
        taken: 10,
        decision: {
            mode: 'preview',
            actorId: 'Actor.slayer1',
            weaponName: 'Machados de Olaf',
            demonName: 'Eivor',
            broadcast: true,
        },
    });

    const result = await openBloodPactRitualTool();
    assert.equal(result.ok, true);
    assert.equal(result.mode, 'preview');
    assert.equal(f.writes.length, 0);
    assert.equal(f.chats.length, 0);
    assert.equal(f.socket.emitted.length, 1);
    assert.equal(f.socket.emitted[0].payload.payload.preview, true);
    assert.equal(f.socket.emitted[0].payload.payload.pdvBefore, 64);
    assert.equal(f.socket.emitted[0].payload.payload.pdvAfter, 7);
});

test('openBloodPactRitualTool em modo selar cobra 10% do PDV atual, posta chat escapado e transmite', async () => {
    const f = ritualFixture({
        current: 80,
        taken: 20,
        decision: {
            mode: 'charge',
            actorId: 'Actor.slayer1',
            weaponName: 'Dragon Slayer <b>',
            demonName: 'Vorgrim',
            broadcast: true,
        },
    });

    const result = await openBloodPactRitualTool();
    assert.equal(result.ok, true);
    assert.equal(result.mode, 'charge');
    assert.equal(f.actor.system.props.pdv_slayer_atual, 8);
    assert.equal(f.actor.system.props.pdv_slayer_dano_tomado, 92);
    assert.equal(f.writes.length, 1);
    assert.equal(f.writes[0].options.naBloodPact, true);
    assert.equal(f.chats.length, 1);
    assert.match(f.chats[0].content, /Dragon Slayer &lt;b&gt;/);
    assert.match(f.chats[0].content, /80 → <strong>8 PDV<\/strong>/);
    assert.equal(f.socket.emitted.length, 1);
    assert.equal(f.socket.emitted[0].payload.payload.preview, false);
    assert.equal(f.socket.emitted[0].payload.payload.cost, 72);
});

test('openBloodPactRitualTool aborta se PDV mudou durante confirmação e respeita cancelar', async () => {
    const f = ritualFixture({
        current: 80,
        taken: 20,
        decision: () => {
            f.actor.system.props.pdv_slayer_atual = 70;
            return {
                mode: 'charge',
                actorId: 'Actor.slayer1',
                weaponName: 'Rhitta',
                demonName: 'Vaelthrys',
                broadcast: true,
            };
        },
    });
    assert.equal(await openBloodPactRitualTool(), null);
    assert.equal(f.writes.length, 0);
    assert.equal(f.socket.emitted.length, 0);
    assert.match(f.notices.warn[0], /PDV mudou/);

    const fCancel = ritualFixture({ decision: null });
    assert.equal(await openBloodPactRitualTool(), null);
    assert.equal(fCancel.writes.length, 0);
    assert.equal(fCancel.socket.emitted.length, 0);
});

test('openDualSoulCeremony dispara cinemática via socket somente após persistência bem-sucedida', async () => {
    const socket = createSocketMock();
    const actor = {
        documentName: 'Actor',
        name: 'Hwan Enko',
        uuid: 'Actor.hwan',
        isOwner: true,
        system: { props: { pdv_slayer_atual: 80, pdv_slayer_dano_tomado: 20 } },
        async update(patch) {
            const before = this.system.props.pdv_slayer_dano_tomado;
            this.system.props.pdv_slayer_dano_tomado = patch['system.props.pdv_slayer_dano_tomado'];
            this.system.props.pdv_slayer_atual -= this.system.props.pdv_slayer_dano_tomado - before;
        },
    };
    const ceremonyDef = {
        version: 1,
        test1: { formula: '1d20' },
        teste_1_lado_dominante: { '1-8': 'Demônio', '9-12': 'Equilíbrio', '13-20': 'Entidade' },
        teste_2_intensidade_vinculo: { '3-60': 'Vínculo' },
        teste_3_gatilho_lado_adormecido: { '3-60': 'Gatilho' },
        teste_de_despertar: { 'Vínculo Forte': 17 },
    };
    const item = {
        id: 'yamato-1',
        uuid: 'Actor.hwan.Item.yamato1',
        name: 'Yamato',
        parent: actor,
        documentName: 'Item',
        isOwner: true,
        system: {
            props: {
                arma_categoria: 'especial',
                arma_entidade: 'Forseti',
                arma_demonio: 'Kairen',
                dupla_alma_cerimonia_json: JSON.stringify(ceremonyDef),
                dupla_alma_vinculo_json: JSON.stringify({ version: 1 }),
                arma_ritual: { nome: 'Corte do Vínculo', passos: ['Selar'], pacto_completo: 'Kairen.' },
            },
        },
        async update(patch) {
            for (const [k, v] of Object.entries(patch)) {
                if (k.startsWith('system.props.')) this.system.props[k.slice(13)] = v;
            }
        },
    };
    actor.items = [item];

    const pack = {
        getIndex: async () => [{ _id: 'canon', name: 'Yamato' }],
        getDocument: async () => ({ system: { props: { ...item.system.props } } }),
    };
    globalThis.game = {
        user: { id: 'gm', isGM: true },
        packs: new Map([[`${MODULE_ID}.night-assassins-armas-slayer`, pack]]),
        settings: { get: () => 'publicroll' },
        dice3d: null,
        socket,
    };
    globalThis.ui = { notifications: { warn: () => {}, error: () => {}, info: () => {} } };
    globalThis.foundry = {
        applications: {
            api: {
                DialogV2: {
                    confirm: async () => true,
                    wait: async () => true,
                },
            },
        },
    };
    const totals = [5, 40, 23];
    globalThis.Roll = class {
        constructor(formula) {
            this.formula = formula;
            this.total = totals.shift();
        }
        async evaluate() {
            return this;
        }
        async toMessage() {
            return { id: `r-${this.formula}` };
        }
    };
    globalThis.ChatMessage = {
        getSpeaker: () => ({}),
        create: async () => ({ id: 'chat-1' }),
    };

    const res = await openDualSoulCeremony({ actor, item });
    assert.equal(res.ok, true);
    assert.equal(socket.emitted.length, 1);
    assert.equal(socket.emitted[0].payload.type, BLOOD_PACT_CINEMATIC_SOCKET_TYPE);
    assert.equal(socket.emitted[0].payload.payload.weaponName, 'Yamato');
    assert.equal(socket.emitted[0].payload.payload.pdvBefore, 80);
    assert.equal(socket.emitted[0].payload.payload.pdvAfter, 8);
    assert.equal(socket.emitted[0].payload.payload.cost, 72);
});
