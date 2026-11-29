import { MODULE_ID } from './constants.mjs';
import { ruleVariant } from './rules-profile.mjs';

export const BLADE_SOUL_FLAG = 'bladeSoul';
export const BLADE_SOUL_PROP_KEY = 'alma_lamina_estado_json';
export const BLADE_SOUL_SOCKET_TYPE = 'bladeSoulCinematic';

export const BLADE_SOUL_COLORS = Object.freeze([
    Object.freeze({
        roll: 1,
        key: 'cinza',
        label: 'Cinza',
        title: 'A Espada Silenciosa',
        soulTrait: 'Silêncio vazio que ainda não encontrou forma',
        quote: 'Não há chama aqui. Só aço e intenção.',
        summary: 'Custo de PDR de Formas de Respiração reduzido em 1 (mín. 0). Sem Dom Ativo.',
        hiddenGift: 'Imune à Névoa Espiritual no Estágio de Identidade.',
        pdrDiscount: 1,
    }),
    Object.freeze({
        roll: 2,
        key: 'laranja',
        label: 'Laranja',
        title: 'A Ferida que Não Fecha',
        soulTrait: 'Ferida aberta dor não resolvida como combustível',
        quote: 'Não é raiva. É a raiva que aprendi a transformar em precisão.',
        summary: 'Acertos aplicam +3 Sangramento (1d4 PDV por 2 turnos).',
        hiddenGift: 'Três alvos sangrando dão Desvantagem em Testes de VIT contra o portador.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 3,
        key: 'azul',
        label: 'Azul',
        title: 'O Controle que Aguarda',
        soulTrait: 'Controle disciplina, água que aguarda',
        quote: '',
        summary: '+3 em Esquiva/Bloqueio; Reação após Bloqueio causa dano mínimo da arma.',
        hiddenGift: 'Em Postura Azul, quase-bloqueios (margem 2 ou menos) ativam o Dom.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 4,
        key: 'verde',
        label: 'Verde',
        title: 'As Raízes Profundas',
        soulTrait: 'Raízes vontade de sobreviver acima de tudo',
        quote: 'Não importa o quanto me cortam. Eu continuo aqui.',
        summary: 'Recupera PDV = FDV no início do turno; Dom Ativo abaixo de 25% PDV.',
        hiddenGift: 'Recuperação passiva estende-se a aliados a 3m (1 PDV/turno).',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 5,
        key: 'branca',
        label: 'Branca',
        title: 'A Clareza sem Sombra',
        soulTrait: 'Clareza pureza como ausência de ilusão',
        quote: '',
        summary: '+3 Percepção Visual (SAB) e brilho suave de 3m.',
        hiddenGift: 'Portador nunca pode ser surpreendido.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 6,
        key: 'preta',
        label: 'Preta',
        title: 'O Abismo que Reflete',
        soulTrait: 'Absorção multiplicidade, carrega tudo que viu',
        quote: '',
        summary: '+4 em Bloqueio; Dom Ativo copia Bônus Passivo Base de outra Nichirin.',
        hiddenGift: 'Copia 2 Cores simultaneamente pela sessão inteira.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 7,
        key: 'dourada',
        label: 'Dourada',
        title: 'O Trovão Represado',
        soulTrait: 'Trovão velocidade como filosofia, não reação',
        quote: '',
        summary: '+4 em rolagens de Acerto com esta lâmina.',
        hiddenGift: 'Dom Ativo permite 3 ataques no mesmo Ataque Padrão.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 8,
        key: 'roxa',
        label: 'Roxa',
        title: 'O Veneno Destilado',
        soulTrait: 'Veneno amargura destilada em paciência letal',
        quote: '',
        summary: '+3 de Dano Venenoso por ataque (VIT CD 12 para metade).',
        hiddenGift: 'Veneno suprime regeneração de Oni em +50%.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 9,
        key: 'coral',
        label: 'Coral',
        title: 'O Fluxo Impossível',
        soulTrait: 'Urgência o presente como única realidade',
        quote: '',
        summary: '+4 em Iniciativa sempre.',
        hiddenGift: 'Portador age sempre no topo da Iniciativa.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 10,
        key: 'rosa',
        label: 'Rosa',
        title: 'A Chama que Protege',
        soulTrait: 'Proteção calor altruísta que não consome',
        quote: '',
        summary: '+4 PDR Máximo por Nível de Respiração; Escudo RD 3 em aliado.',
        hiddenGift: 'Escudo afeta todos aliados a 3m com RD 2 por 1 turno.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 11,
        key: 'vermelha',
        label: 'Vermelha',
        title: 'O Luto Armado',
        soulTrait: 'Luto Armado fúria que se tornou método',
        quote: '',
        summary: '+2 Dano Fixo; +2 consecutivo no mesmo alvo (até +6 extra).',
        hiddenGift: 'Alvo do Luto dura o combate inteiro e o acúmulo não reseta.',
        pdrDiscount: 0,
    }),
    Object.freeze({
        roll: 12,
        key: 'ambar',
        label: 'Âmbar',
        title: 'A Memória que Recusa Morrer',
        soulTrait: 'Legado memória que recusa morrer',
        quote: '',
        summary: '+2 contra medo/Amedrontado; Dom retorna a 1 PDV ao cair a 0 (1×/combate).',
        hiddenGift: 'Dom Ativo 2×/combate e +2 de Acerto após retornar.',
        pdrDiscount: 0,
    }),
]);

export const BLADE_SOUL_BAPTISMS = Object.freeze([
    Object.freeze({
        roll: 1,
        key: 'perturbado_1',
        tierKey: 'perturbado',
        label: 'Batismo Perturbado (1)',
        effect: 'Latência inicial: Imprinting diário exige 2 dias para gerar 1 Marca.',
        startingMarks: 0,
        pdrMaxBonus: 0,
    }),
    Object.freeze({
        roll: 2,
        key: 'perturbado_2',
        tierKey: 'perturbado',
        label: 'Batismo Perturbado (2)',
        effect: 'Latência inicial: Imprinting diário exige 2 dias para gerar 1 Marca.',
        startingMarks: 0,
        pdrMaxBonus: 0,
    }),
    Object.freeze({
        roll: 3,
        key: 'comum_3',
        tierKey: 'comum',
        label: 'Batismo Comum (3)',
        effect: 'Condições normais de forja. Imprinting padrão (1 Marca/dia).',
        startingMarks: 0,
        pdrMaxBonus: 0,
    }),
    Object.freeze({
        roll: 4,
        key: 'comum_4',
        tierKey: 'comum',
        label: 'Batismo Comum (4)',
        effect: 'Condições normais de forja. Imprinting padrão (1 Marca/dia).',
        startingMarks: 0,
        pdrMaxBonus: 0,
    }),
    Object.freeze({
        roll: 5,
        key: 'purificado',
        tierKey: 'purificado',
        label: 'Batismo Purificado (5)',
        effect: 'Ritualismo completo: a lâmina inicia já com 1 Marca de Memória gravada.',
        startingMarks: 1,
        pdrMaxBonus: 0,
    }),
    Object.freeze({
        roll: 6,
        key: 'mestre',
        tierKey: 'mestre',
        label: 'Batismo de Mestre (6)',
        effect: 'Koe claro desde a têmpera: Dualidade Avançada (+5 PDR Máximo adicional).',
        startingMarks: 0,
        pdrMaxBonus: 5,
    }),
]);

export const BLADE_SOUL_INTEGRATION_STAGES = Object.freeze([
    Object.freeze({
        key: 'dualidade',
        label: 'Estágio I · Dualidade',
        minMarks: 0,
        maxMarks: 7,
        pdrMaxBonus: 0,
        pdrDiscount: 0,
        jinzenCd: 10,
    }),
    Object.freeze({
        key: 'simbiose',
        label: 'Estágio II · Simbiose',
        minMarks: 8,
        maxMarks: 14,
        pdrMaxBonus: 10,
        pdrDiscount: 0,
        jinzenCd: 14,
    }),
    Object.freeze({
        key: 'unificacao',
        label: 'Estágio III · Unificação',
        minMarks: 15,
        maxMarks: 24,
        pdrMaxBonus: 20,
        pdrDiscount: 0,
        jinzenCd: 18,
    }),
    Object.freeze({
        key: 'identidade',
        label: 'Estágio IV · Identidade',
        minMarks: 25,
        maxMarks: Infinity,
        pdrMaxBonus: 30,
        pdrDiscount: 1,
        jinzenCd: null,
    }),
]);

export const BLADE_SOUL_CINEMATICS = Object.freeze({
    'batismo-forja': Object.freeze({
        kind: 'batismo-forja',
        videoPath: `modules/${MODULE_ID}/assets/media/batismo-de-forja.mp4`,
        kicker: 'ALMA DA LÂMINA · BATISMO DE FORJA',
        defaultTitle: 'Batismo de Forja',
        defaultSubtitle:
            'Dois magos. Dois ferreiros. O metal guarda a intenção da primeira têmpera.',
        accent: 'forge',
        durationMs: 9200,
    }),
    'primeiro-toque-cinza': Object.freeze({
        kind: 'primeiro-toque-cinza',
        videoPath: `modules/${MODULE_ID}/assets/media/primeiro-toque-cinza.mp4`,
        kicker: 'PRIMEIRO TOQUE · COR DA LÂMINA (1d12 = 1)',
        defaultTitle: 'Cor Cinza A Espada Silenciosa',
        defaultSubtitle: 'Não há chama aqui. Só aço e intenção.',
        accent: 'cinza',
        durationMs: 9200,
    }),
});

export function escapeHtml(value = '') {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function cleanText(value, fallback = '', maxLength = 120) {
    const text = String(value ?? '')
        .replace(/\s+/gu, ' ')
        .trim();
    return text ? text.slice(0, maxLength) : fallback;
}

function nonNegativeInt(value, maximum = Infinity) {
    const num = Math.trunc(Number(value));
    if (!Number.isFinite(num) || num < 0) return 0;
    return Math.min(maximum, num);
}

export function findBladeSoulColor(value) {
    const normalized = String(value ?? '')
        .trim()
        .toLocaleLowerCase('pt-BR')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/gu, '');
    if (!normalized) return null;
    const rollNum = Number(normalized);
    return (
        BLADE_SOUL_COLORS.find(
            (entry) =>
                entry.key === normalized ||
                (Number.isInteger(rollNum) && entry.roll === rollNum) ||
                entry.label
                    .toLocaleLowerCase('pt-BR')
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/gu, '') === normalized
        ) ?? null
    );
}

export function findBladeSoulBaptism(value) {
    const normalized = String(value ?? '')
        .trim()
        .toLowerCase();
    if (!normalized) return null;
    const rollNum = Number(normalized);
    return (
        BLADE_SOUL_BAPTISMS.find(
            (entry) =>
                entry.key === normalized ||
                entry.tierKey === normalized ||
                (Number.isInteger(rollNum) && entry.roll === rollNum)
        ) ?? null
    );
}

export function bladeSoulIntegrationForMarks(marks = 0) {
    const count = nonNegativeInt(marks);
    for (let i = BLADE_SOUL_INTEGRATION_STAGES.length - 1; i >= 0; i -= 1) {
        if (count >= BLADE_SOUL_INTEGRATION_STAGES[i].minMarks) {
            return BLADE_SOUL_INTEGRATION_STAGES[i];
        }
    }
    return BLADE_SOUL_INTEGRATION_STAGES[0];
}

export function parseBladeSoulState(raw) {
    let source = raw;
    if (typeof source === 'string') {
        try {
            source = JSON.parse(source);
        } catch {
            source = null;
        }
    }
    if (!source || typeof source !== 'object' || Array.isArray(source)) source = {};
    const color = findBladeSoulColor(source.color);
    const baptism = findBladeSoulBaptism(source.baptism);
    const marks = nonNegativeInt(source.marks, 999);
    const mist = nonNegativeInt(source.mist, 5);
    return {
        version: 1,
        color: color?.key ?? '',
        baptism: baptism?.key ?? '',
        baptismRevealed: source.baptismRevealed === true,
        metalAlloy: cleanText(source.metalAlloy, '', 80),
        koeName: cleanText(source.koeName, '', 80),
        koeTone: cleanText(source.koeTone, '', 120),
        marks,
        mist,
        question: cleanText(source.question, '', 220),
        notes: cleanText(source.notes, '', 300),
    };
}

/**
 * Calcula efeitos mecânicos da Alma da Lâmina.
 * Regras oficiais:
 * - Cinza: -1 PDR em Formas de Respiração desde o início.
 * - Identidade (25+ Marcas): -1 PDR em Formas de Respiração + +30 PDR Máximo.
 * - Cinza + Identidade acumulam para -2 PDR (mínimo 0 na Forma).
 * - Cinza em Identidade torna-se imune à Névoa Espiritual (Dom Oculto).
 */
export function bladeSoulSummary(rawState) {
    const state = parseBladeSoulState(rawState);
    const color = findBladeSoulColor(state.color);
    const baptism = findBladeSoulBaptism(state.baptism);
    const stage = bladeSoulIntegrationForMarks(state.marks);
    const mistImmune = color?.key === 'cinza' && stage.key === 'identidade';
    const effectiveMist = mistImmune ? 0 : state.mist;

    const silenced = effectiveMist >= 5;
    const activeGiftBlocked = effectiveMist >= 4;
    const attackPenalty = silenced ? -2 : 0;

    // Em Névoa 3, o Bônus Passivo Base cai pela metade arredondado para baixo (floor(1/2) = 0).
    // Em Névoa 4+ os dons da Cor ficam suspensos; em Névoa 5 toda a camada espiritual silencia.
    const rawColorPdrDiscount = color?.pdrDiscount ?? 0;
    const colorPdrDiscount =
        silenced || activeGiftBlocked
            ? 0
            : effectiveMist >= 3
              ? Math.floor(rawColorPdrDiscount / 2)
              : rawColorPdrDiscount;
    const identityPdrDiscount = silenced ? 0 : stage.pdrDiscount;
    const totalPdrDiscount = colorPdrDiscount + identityPdrDiscount;

    const pdrMaxBonus = silenced ? 0 : stage.pdrMaxBonus + (baptism?.pdrMaxBonus ?? 0);

    return {
        state,
        color,
        baptism,
        stage,
        mistImmune,
        effectiveMist,
        silenced,
        activeGiftBlocked,
        attackPenalty,
        colorPdrDiscount,
        identityPdrDiscount,
        totalPdrDiscount,
        pdrMaxBonus,
    };
}

export const METAL_KEY_TO_BLADE_COLOR = Object.freeze({
    metal_ambar: 'ambar',
    metal_azul: 'azul',
    metal_branca: 'branca',
    metal_cinza: 'cinza',
    metal_coral: 'coral',
    metal_dourada: 'dourada',
    metal_laranja: 'laranja',
    metal_preto: 'preta',
    metal_preta: 'preta',
    metal_rosa: 'rosa',
    metal_roxa: 'roxa',
    metal_verde: 'verde',
    metal_vermelha: 'vermelha',
});

export function bladeSoulColorFromMetalKey(metalKey) {
    const normalized = String(metalKey ?? '')
        .trim()
        .toLowerCase();
    return Object.hasOwn(METAL_KEY_TO_BLADE_COLOR, normalized)
        ? METAL_KEY_TO_BLADE_COLOR[normalized]
        : '';
}

export function bladeSoulColorToMetalKey(colorKey) {
    const found = findBladeSoulColor(colorKey);
    if (!found) return '';
    return found.key === 'preta' ? 'metal_preto' : `metal_${found.key}`;
}

export function bladeSoulSummaryLine(rawOrSummary) {
    const summary = rawOrSummary?.stage ? rawOrSummary : bladeSoulSummary(rawOrSummary);
    const parts = [
        summary.color ? `${summary.color.label} ${summary.color.title}` : 'Cor não revelada',
        summary.stage.label,
        `${summary.state.marks} Marcas`,
    ];
    if (summary.state.koeName) parts.push(`Koe: ${summary.state.koeName}`);
    if (summary.pdrMaxBonus > 0) parts.push(`PDR Máx +${summary.pdrMaxBonus}`);
    if (summary.totalPdrDiscount > 0) parts.push(`Formas -${summary.totalPdrDiscount} PDR`);
    parts.push(`Névoa ${summary.effectiveMist}/5${summary.mistImmune ? ' (Imune)' : ''}`);
    return parts.join(' · ');
}

function hydrateStateWithSheetMetal(rawState, props = {}) {
    const parsed = parseBladeSoulState(rawState);
    if (!parsed.color) {
        const sheetColor = bladeSoulColorFromMetalKey(props?.metal_escolhido);
        if (sheetColor) return parseBladeSoulState({ ...parsed, color: sheetColor });
    }
    return parsed;
}

export function bladeSoulFromProps(props = {}) {
    if (!props || typeof props !== 'object') return null;
    if (props[BLADE_SOUL_PROP_KEY])
        return hydrateStateWithSheetMetal(props[BLADE_SOUL_PROP_KEY], props);
    const flag = props?.flags?.[MODULE_ID]?.[BLADE_SOUL_FLAG];
    if (flag) return hydrateStateWithSheetMetal(flag, props);
    const sheetColor = bladeSoulColorFromMetalKey(props.metal_escolhido);
    return sheetColor ? parseBladeSoulState({ color: sheetColor }) : null;
}

export function bladeSoulFromActor(actor) {
    if (!actor || typeof actor !== 'object') return null;
    const props = actor.system?.props ?? actor;
    const itemFlagged = [...(actor.items ?? [])]
        .map(
            (item) =>
                item?.getFlag?.(MODULE_ID, BLADE_SOUL_FLAG) ??
                item?.flags?.[MODULE_ID]?.[BLADE_SOUL_FLAG]
        )
        .find(
            (entry) =>
                entry &&
                typeof entry === 'object' &&
                (entry.color || entry.marks || entry.baptism || entry.koeName)
        );
    if (itemFlagged) return hydrateStateWithSheetMetal(itemFlagged, props);

    const actorFlag =
        actor?.getFlag?.(MODULE_ID, BLADE_SOUL_FLAG) ??
        actor?.flags?.[MODULE_ID]?.[BLADE_SOUL_FLAG];
    if (actorFlag && typeof actorFlag === 'object')
        return hydrateStateWithSheetMetal(actorFlag, props);

    if (props?.[BLADE_SOUL_PROP_KEY])
        return hydrateStateWithSheetMetal(props[BLADE_SOUL_PROP_KEY], props);
    const sheetColor = bladeSoulColorFromMetalKey(props?.metal_escolhido);
    return sheetColor ? parseBladeSoulState({ color: sheetColor }) : null;
}

function isHomebrewMetalVariant(explicitVariant) {
    const variant = explicitVariant ?? ruleVariant('metal');
    return variant !== 'vanilla';
}

/**
 * Desconto total de PDR aplicado a Formas de Respiração pela Alma da Lâmina.
 * ESTRITAMENTE HOMEBREW: retorna sempre 0 quando Metal está em Vanilla.
 */
export function bladeSoulBreathingPdrDiscount(target, { metalVariant } = {}) {
    if (!isHomebrewMetalVariant(metalVariant)) return 0;
    const state =
        target?.system?.props || target?.items || target?.getFlag
            ? bladeSoulFromActor(target)
            : bladeSoulFromProps(target);
    if (!state) return 0;
    return bladeSoulSummary(state).totalPdrDiscount;
}

/**
 * Fontes canônicas de bônus derivados da Alma da Lâmina para o agregador.
 * ESTRITAMENTE HOMEBREW: retorna [] quando Metal está em Vanilla.
 */
export function bladeSoulDerivedBonuses(props = {}, { metalVariant } = {}) {
    if (!isHomebrewMetalVariant(metalVariant)) return [];
    const state = bladeSoulFromProps(props);
    if (!state) return [];
    const summary = bladeSoulSummary(state);
    const sources = [];
    if (summary.pdrMaxBonus > 0) {
        sources.push({
            channel: 'pdrMaximo',
            value: summary.pdrMaxBonus,
            label: `${summary.stage.label}${summary.baptism?.pdrMaxBonus ? ' + Batismo de Mestre' : ''}`,
            origin: 'Alma da Lâmina',
        });
    }
    if (summary.attackPenalty !== 0) {
        sources.push({
            channel: 'acerto',
            value: summary.attackPenalty,
            label: `Névoa Espiritual ${summary.effectiveMist}/5`,
            origin: 'Alma da Lâmina',
        });
    }
    return sources;
}

export function normalizeBladeSoulCinematicPayload(input = {}) {
    if (!input || typeof input !== 'object') return null;
    const kind = String(input.kind ?? '').trim();
    const spec = Object.hasOwn(BLADE_SOUL_CINEMATICS, kind) ? BLADE_SOUL_CINEMATICS[kind] : null;
    if (!spec) return null;

    return Object.freeze({
        kind: spec.kind,
        videoPath: spec.videoPath,
        accent: spec.accent,
        durationMs: spec.durationMs,
        kicker: cleanText(input.kicker, spec.kicker, 90),
        actorName: cleanText(input.actorName, 'Caçador', 80),
        weaponName: cleanText(input.weaponName, 'Lâmina Nichirin', 90),
        title: cleanText(input.title, spec.defaultTitle, 90),
        subtitle: cleanText(input.subtitle, spec.defaultSubtitle, 180),
        preview: Boolean(input.preview),
    });
}

export function bladeSoulCinematicMarkup(input, { reducedMotion = false } = {}) {
    const safe = normalizeBladeSoulCinematicPayload(input);
    if (!safe) {
        throw new Error('Payload inválido para cinemática da Alma da Lâmina.');
    }
    const mediaBlock = reducedMotion
        ? '<div class="na-blood-cinematic-static-seal" aria-hidden="true"><span></span></div>'
        : `<video class="na-blood-cinematic-video" src="${safe.videoPath}" playsinline preload="auto"></video>`;

    return `
        <div
            class="na-csb-automation na-blood-cinematic na-blade-cinematic is-${escapeHtml(safe.accent)}${reducedMotion ? ' is-reduced-motion is-sealed' : ''}"
            role="dialog"
            aria-modal="true"
            aria-label="${escapeHtml(safe.title)}"
        >
            <div class="na-blood-cinematic-frame">
                <div class="na-blood-cinematic-stage">
                    <div class="na-blood-cinematic-fallback" aria-hidden="true"></div>
                    ${mediaBlock}
                    <div class="na-blood-cinematic-vignette" aria-hidden="true"></div>

                    <header class="na-blood-cinematic-header">
                        <span class="na-blood-cinematic-kicker">${escapeHtml(safe.kicker)}${safe.preview ? ' · PRÉVIA' : ''}</span>
                        <h2>${escapeHtml(safe.title)}</h2>
                        <p class="na-blood-cinematic-demon">
                            <span>${escapeHtml(safe.actorName)}</span>
                            <strong>${escapeHtml(safe.weaponName)}</strong>
                        </p>
                    </header>

                    <div class="na-blood-cinematic-seal-banner is-visible" data-na-seal-reveal>
                        <strong>${escapeHtml(safe.subtitle)}</strong>
                    </div>

                    <footer class="na-blood-cinematic-hud">
                        <div class="na-blood-cinematic-controls">
                            <button type="button" class="na-blood-cinematic-btn is-muted-toggle" data-na-cinematic-audio hidden>
                                <i class="fa-solid fa-volume-xmark" aria-hidden="true"></i>
                                <span>Ativar som</span>
                            </button>
                            <button type="button" class="na-blood-cinematic-btn is-close" data-na-cinematic-close>
                                <span>Fechar</span>
                            </button>
                        </div>
                    </footer>
                </div>
            </div>
        </div>
    `;
}
