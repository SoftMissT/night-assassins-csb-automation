export const YAMATO_V3_FLAG = 'yamatoV3';
export const YAMATO_V3_PROP_KEY = 'yamato_v3_state_json';
export const YAMATO_V3_CD = 15;

export const YAMATO_V3_RANKS = Object.freeze(['D', 'C', 'B', 'A', 'S', 'SS']);

export const YAMATO_V3_RANK_DICE = Object.freeze({
    D: '1d6',
    C: '1d8',
    B: '1d10',
    A: '1d12',
    S: '2d6',
    SS: '2d8',
});

export const YAMATO_V3_CAPACITIES = Object.freeze({
    'C-0': Object.freeze({
        key: 'C-0',
        label: 'C-0',
        stage2Rounds: 0,
        stage3Rounds: 0,
        fragment: 'Yamato',
    }),
    'C-I': Object.freeze({
        key: 'C-I',
        label: 'C-I',
        stage2Rounds: 2,
        stage3Rounds: 0,
        fragment: 'Yamato',
    }),
    'C-II': Object.freeze({
        key: 'C-II',
        label: 'C-II',
        stage2Rounds: 3,
        stage3Rounds: 0,
        fragment: 'Fenda',
    }),
    'C-III': Object.freeze({
        key: 'C-III',
        label: 'C-III (Rank S)',
        stage2Rounds: 4,
        stage3Rounds: 2,
        fragment: 'Legado',
    }),
    'C-IV': Object.freeze({
        key: 'C-IV',
        label: 'C-IV (Rank SS)',
        stage2Rounds: 5,
        stage3Rounds: 3,
        fragment: 'Yamato, Legado do Andarilho da Fenda',
    }),
});

export const YAMATO_V3_STAGE_NAMES = Object.freeze({
    0: 'Selada Lâmina Herdada',
    1: 'Estágio I · Pacto Inicial',
    2: 'Estágio II · Fenda do Herdeiro (Devil Trigger)',
    3: 'Estágio III · Legado do Andarilho da Fenda (Sin Devil Trigger)',
});

export const YAMATO_V3_POSSESSION_PHASES = Object.freeze([
    Object.freeze({ phase: 0, key: 'livre', label: '0 · Livre' }),
    Object.freeze({ phase: 1, key: 'influencia', label: '1 · Influência' }),
    Object.freeze({ phase: 2, key: 'interferencia', label: '2 · Interferência no Controle' }),
    Object.freeze({ phase: 3, key: 'possessao_total', label: '3 · Possessão Total (1 turno)' }),
]);

export const YAMATO_V3_ABILITIES = Object.freeze([
    Object.freeze({
        id: 'postura_iai',
        name: 'Postura Iai',
        stage: 0,
        minRank: '',
        action: 'Preparação (sem Movimento voluntário)',
        range: '1,5m (ou 12m em Corte do Julgamento)',
        kind: 'toggle',
        summary: 'Próximo ataque físico recebe Vantagem e Crítico 16 Natural (1/turno).',
    }),
    Object.freeze({
        id: 'kireme',
        name: 'Kireme · Leitura da Costura',
        stage: 1,
        minRank: '',
        action: 'Ativação por nome (sem ação)',
        range: 'Observação',
        kind: 'utility',
        summary:
            'Percebe costuras e vínculos observáveis; aponta ponto plausível de ruptura sem revelar segredos absolutos.',
    }),
    Object.freeze({
        id: 'desmantelar',
        name: 'Desmantelar · Corte Invisível',
        stage: 1,
        minRank: 'D',
        action: 'Ataque',
        range: '12m (1 alvo; 2 alvos em Rank B+)',
        kind: 'demon',
        attackType: 'fdv',
        damageFormula: 'FDV + dado Rank',
        ignoresRd: 3,
        summary:
            '1d20 + FDV contra Defesa; FDV + dado Rank Cortante sobrenatural, ignora 3 RD (sem base 7, Morote ou Iai).',
    }),
    Object.freeze({
        id: 'linha_lida',
        name: 'Linha Lida',
        stage: 2,
        minRank: 'D',
        action: 'Ao entrar em Iai / livre na Liberação',
        range: '12m percebidos',
        kind: 'utility',
        summary: 'Marca 1 alvo (até 3 simultâneos no Estágio III). Não consome ao atacar.',
    }),
    Object.freeze({
        id: 'lamina_perfeicao',
        name: 'Lâmina da Perfeição',
        stage: 2,
        minRank: 'D',
        action: 'Passiva',
        range: 'Linha Lida',
        kind: 'passive',
        ignoresRd: 3,
        summary: 'Golpes físicos da Yamato contra Linha Lida ignoram 3 RD numérica.',
    }),
    Object.freeze({
        id: 'a_linha_esta_aqui',
        name: 'A Linha Está Aqui',
        stage: 2,
        minRank: 'D',
        action: 'Sem ação adicional no erro (1/rodada)',
        range: 'Linha Lida',
        kind: 'utility',
        cisaoCost: 1,
        summary: 'Após errar ataque contra Linha Lida: +1 Cisão e refaz o teste inteiro.',
    }),
    Object.freeze({
        id: 'shoshin_invocar',
        name: 'Shoshin · Invocar 3 Lâminas',
        stage: 2,
        minRank: 'C',
        action: 'Única',
        range: '6m',
        kind: 'utility',
        limitKey: 'shoshinUsed',
        summary: '1/Devil Trigger: invoca 3 lâminas espectrais até o fim da Liberação.',
    }),
    Object.freeze({
        id: 'shoshin_disparar',
        name: 'Shoshin · Disparar Lâmina (10 + FDV)',
        stage: 2,
        minRank: 'C',
        action: 'Turno inimigo (1/turno)',
        range: '6m',
        kind: 'demon',
        attackType: 'fixed10',
        damageFormula: 'FDV',
        ignoresRd: 0,
        summary:
            'Dispara 1 lâmina carregada: acerto fixo 10 + FDV vs defesa rolada; FDV Cortante sem crítico.',
    }),
    Object.freeze({
        id: 'rapid_slash',
        name: 'Rapid Slash · Avanço de Fenda',
        stage: 2,
        minRank: 'C',
        action: 'Ataque',
        range: 'Move até 3m + físico 1,5m',
        kind: 'physical',
        hitBonus: 0,
        summary:
            'Avança 3m em linha livre e desfere 1 ataque físico (7 + FDV + dado). Usar Movimento cancela Iai.',
    }),
    Object.freeze({
        id: 'clivar',
        name: 'Clivar · A Linha Adaptável',
        stage: 2,
        minRank: 'C',
        action: 'Ataque',
        range: '1,5m (Linha Lida)',
        kind: 'physical',
        hitBonus: 0,
        summary: 'Ataque físico contra Linha Lida adjacente; margem 5+ aplica Desequilibrado.',
    }),
    Object.freeze({
        id: 'corte_julgamento',
        name: 'Corte do Julgamento (Judgment Cut)',
        stage: 2,
        minRank: 'B',
        action: 'Ataque',
        range: '12m (Linha Lida +1 acerto)',
        kind: 'physical',
        dimensional: true,
        hitBonus: 1,
        summary:
            'Ataque dimensional a 12m (7 + FDV + dado), +1 acerto se Linha Lida; aplica Desequilibrado em Iai.',
    }),
    Object.freeze({
        id: 'upper_slash',
        name: 'Upper Slash · Corte Ascendente',
        stage: 2,
        minRank: 'B',
        action: 'Ataque',
        range: '1,5m',
        kind: 'physical',
        hitBonus: 0,
        summary: 'Ataque físico corpo a corpo; margem 5+ eleva alvo compatível a 1,5m.',
    }),
    Object.freeze({
        id: 'mushin',
        name: 'Mushin · Corte de Espírito',
        stage: 2,
        minRank: 'A',
        action: 'Especial',
        range: 'Próximo Corte do Julgamento',
        kind: 'pending_buff',
        hitBonus: 2,
        summary:
            'Armazena +2 acerto para o próximo Corte do Julgamento no turno (FDV irredutível contra Bloqueio margem 5+).',
    }),
    Object.freeze({
        id: 'hakai_orbe',
        name: 'Hakai: Orbe de Destruição',
        stage: 2,
        minRank: 'A',
        action: 'Ataque (1/turno)',
        range: '9m, 1 alvo',
        kind: 'demon',
        attackType: 'fdv',
        damageFormula: 'FDV + dado Rank + 2',
        ignoresRd: 3,
        summary:
            '1d20 + FDV vs Defesa; FDV + dado Rank + 2 Cortante sobrenatural, ignora 3 RD (sem base 7, Morote ou Iai).',
    }),
    Object.freeze({
        id: 'just_frame',
        name: 'Just Frame · Intervalo Perfeito',
        stage: 2,
        minRank: 'A',
        action: 'Passiva pós-acerto',
        range: 'Linha Lida',
        kind: 'passive',
        summary:
            'Corte do Julgamento em Iai com margem 5+ cria Janela Perfeita (+1 acerto no próximo Corte).',
    }),
    Object.freeze({
        id: 'guarda_zanshin',
        name: 'Guarda Zanshin',
        stage: 2,
        minRank: 'S',
        action: 'Especial (preparar)',
        range: 'Pessoal',
        kind: 'utility',
        summary:
            'Mantém a janela de Reação do Zanshin até o próximo turno (sem carregar Vantagem/crítico 16 de Iai).',
    }),
    Object.freeze({
        id: 'zanshin',
        name: 'Zanshin · Veredito de Retorno',
        stage: 2,
        minRank: 'S',
        action: 'Reação',
        range: '12m',
        kind: 'physical',
        actionType: 'reacao',
        dimensional: true,
        summary: 'Executa Corte do Julgamento como Reação (Vantagem própria contra Linha Lida).',
    }),
    Object.freeze({
        id: 'void_slash',
        name: 'Void Slash · Vazio da Bainha',
        stage: 2,
        minRank: 'S',
        action: 'Completa',
        range: 'Centro no portador, 3m (máx. 3 alvos)',
        kind: 'physical',
        actionType: 'completa',
        limitKey: 'voidSlashUsed',
        summary:
            '1/Devil Trigger: rolagem por inimigo em 3m com dano físico e aplica Desequilibrado.',
    }),
    Object.freeze({
        id: 'reflexo_cisao',
        name: 'Reflexo da Cisão',
        stage: 2,
        minRank: 'S',
        action: 'Única (preparar)',
        range: 'Próximo golpe Yamato',
        kind: 'pending_buff',
        limitKey: 'reflexoUsed',
        extraDiceMultiplier: 1,
        summary:
            '1/Devil Trigger: soma +1 dado evolutivo do Rank ao próximo ataque físico Yamato que acertar.',
    }),
    Object.freeze({
        id: 'fudoshin',
        name: 'Fudoshin · Corte Dimensional',
        stage: 2,
        minRank: 'SS',
        action: 'Completa',
        range: 'Centro ≤12m, raio 6m (alvos ≤12m)',
        kind: 'physical',
        actionType: 'completa',
        dimensional: true,
        limitKey: 'fudoshinUsed',
        summary:
            '1/combate: ataques separados (7 + FDV + 2d8); alvos ≤50% PDV ficam Vulneráveis ao próximo ataque.',
    }),
    Object.freeze({
        id: 'multiplas_linhas',
        name: 'Múltiplas Linhas (até 3)',
        stage: 3,
        minRank: 'S',
        action: 'Passiva de Iai',
        range: '12m',
        kind: 'passive',
        summary:
            'Permite até 3 Linhas Lidas simultâneas e 1 Passo de Fenda 3m/rodada sem quebrar Postura Iai.',
    }),
    Object.freeze({
        id: 'separacao_superior',
        name: 'Separação Superior',
        stage: 3,
        minRank: 'S',
        action: 'Passiva no acerto (1/turno)',
        range: 'Linha Lida',
        kind: 'passive',
        summary:
            'Ao acertar Linha Lida: escolhe Desequilibrado, Passo 3m sem oportunidade ou +2 no próximo ataque.',
    }),
    Object.freeze({
        id: 'corte_do_mundo',
        name: 'Corte do Mundo',
        stage: 3,
        minRank: 'S',
        action: 'Única',
        range: 'Linha Lida ≤12m',
        kind: 'physical',
        actionType: 'unica',
        dimensional: true,
        ignoresRd: 5,
        cisaoCost: 1,
        limitKey: 'corteDoMundoUsed',
        summary:
            '1/Sin Devil Trigger: ataque físico ignora 5 RD, escolhe Desequilibrado+Vulnerável ou teleporte 1,5m; +1 Cisão + CD 15.',
    }),
    Object.freeze({
        id: 'hakai_extincao',
        name: 'Hakai: Extinção da Linha',
        stage: 3,
        minRank: 'S',
        action: 'Completa',
        range: 'Linha Lida ≤12m',
        kind: 'demon',
        attackType: 'fdv',
        damageMultiplier: 3,
        damageFormula: 'FDV + 3×dado Rank',
        ignoresRd: 5,
        cisaoCost: 1,
        limitKey: 'hakaiExtincaoUsed',
        summary:
            '1/Sin Devil Trigger: 1d20 + FDV vs Defesa; FDV + 3×dado Rank Cortante sobrenatural, ignora 5 RD, +1 Cisão.',
    }),
    Object.freeze({
        id: 'hakai_estrela_preparar',
        name: 'Hakai: Estrela da Ruína (Preparar)',
        stage: 3,
        minRank: 'SS',
        minCapacity: 'C-IV',
        action: 'Especial (preparar)',
        range: 'Pessoal',
        kind: 'utility',
        limitKey: 'estrelaRuinaUsed',
        summary:
            '1/combate (C-IV / Rank SS): prepara a Estrela da Ruína para liberar no próximo turno próprio.',
    }),
    Object.freeze({
        id: 'hakai_estrela_liberar',
        name: 'Hakai: Estrela da Ruína (Liberar)',
        stage: 3,
        minRank: 'SS',
        minCapacity: 'C-IV',
        action: 'Completa (após preparo)',
        range: 'Centro ≤12m, raio 3m, máx. 4 alvos',
        kind: 'demon',
        attackType: 'fdv',
        damageMultiplier: 2,
        damageFormula: 'FDV + 2×dado Rank',
        ignoresRd: 3,
        cisaoCost: 1,
        limitKey: 'estrelaRuinaUsed',
        summary:
            '1/combate: até 4 alvos; 1d20 + FDV, FDV + 2×dado Rank, ignora 3 RD, +1 Cisão. Não combina com Corte do Mundo no mesmo turno.',
    }),
]);

function normalizeText(value = '') {
    return String(value ?? '')
        .trim()
        .toLocaleLowerCase('pt-BR')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/gu, '');
}

export function isYamatoWeapon(item) {
    if (!item || typeof item !== 'object') return false;
    const raw = normalizeText(item.system?.props?.arma_nome ?? item.name ?? '');
    if (!raw) return false;
    return (
        raw === 'yamato' || raw.includes('yamato the rift') || raw.includes('legado do andarilho')
    );
}

export function rankIndex(rank = '') {
    return YAMATO_V3_RANKS.indexOf(
        String(rank ?? '')
            .trim()
            .toUpperCase()
    );
}

export function yamatoRankAtLeast(currentRank = '', requiredRank = '') {
    if (!requiredRank) return true;
    const current = rankIndex(currentRank);
    const required = rankIndex(requiredRank);
    return current >= 0 && required >= 0 && current >= required;
}

export function capacityIndex(cap = 'C-0') {
    const keys = Object.keys(YAMATO_V3_CAPACITIES);
    return Math.max(0, keys.indexOf(String(cap ?? 'C-0').toUpperCase()));
}

export function normalizeCapacity(cap = 'C-0') {
    const upper = String(cap ?? 'C-0')
        .trim()
        .toUpperCase();
    return Object.hasOwn(YAMATO_V3_CAPACITIES, upper) ? upper : 'C-0';
}

export function yamatoCapacityAtLeast(currentCapacity = 'C-0', requiredCapacity = '') {
    if (!requiredCapacity) return true;
    return (
        capacityIndex(normalizeCapacity(currentCapacity)) >=
        capacityIndex(normalizeCapacity(requiredCapacity))
    );
}

export function yamatoRankDiceFormula(rank = 'D', multiplier = 1) {
    const upper = String(rank ?? 'D')
        .trim()
        .toUpperCase();
    const base = YAMATO_V3_RANK_DICE[upper] ?? '1d6';
    const mult = Math.max(1, Math.trunc(Number(multiplier) || 1));
    if (mult === 1) return base;
    const match = base.match(/^(\d+)d(\d+)$/u);
    if (!match) return base;
    return `${Number(match[1]) * mult}d${match[2]}`;
}

export function yamatoCisaoPenalty(cisao = 0) {
    const value = Math.max(0, Math.trunc(Number(cisao) || 0));
    if (value >= 4) return -2;
    if (value === 3) return -1;
    return 0;
}

export function yamatoKairenDisputeMod(rank = 'D') {
    const upper = String(rank ?? 'D')
        .trim()
        .toUpperCase();
    if (upper === 'SS') return 5;
    if (upper === 'A' || upper === 'S') return 4;
    return 3;
}

export function parseYamatoV3State(raw) {
    let source = raw;
    if (typeof source === 'string') {
        try {
            source = JSON.parse(source);
        } catch {
            source = null;
        }
    }
    if (!source || typeof source !== 'object' || Array.isArray(source)) source = {};

    const stage = Math.min(3, Math.max(0, Math.trunc(Number(source.stage) || 0)));
    const capacity = normalizeCapacity(source.capacity);
    const cisao = Math.max(0, Math.trunc(Number(source.cisao) || 0));
    const possessionPhase = Math.min(
        3,
        Math.max(0, Math.trunc(Number(source.possessionPhase) || 0))
    );
    const stageRoundsLeft = Math.max(0, Math.trunc(Number(source.stageRoundsLeft) || 0));
    const shoshinBlades = Math.min(3, Math.max(0, Math.trunc(Number(source.shoshinBlades) || 0)));
    const linhalidas = Array.isArray(source.linhalidas)
        ? source.linhalidas
              .map((v) => String(v ?? '').trim())
              .filter(Boolean)
              .slice(0, 3)
        : [];

    const combat = source.combat && typeof source.combat === 'object' ? source.combat : {};

    return {
        version: 1,
        stage,
        capacity,
        pacted: source.pacted === true || stage >= 1,
        cisao,
        possessionPhase,
        stageRoundsLeft,
        lastTickKey: String(source.lastTickKey ?? ''),
        iaiActive: source.iaiActive === true,
        zanshinGuard: source.zanshinGuard === true,
        justFrameWindow: source.justFrameWindow === true,
        reflexoArmed: source.reflexoArmed === true,
        estrelaPrepared: source.estrelaPrepared === true,
        shoshinBlades,
        linhalidas,
        ancoraInteira: String(source.ancoraInteira ?? '')
            .trim()
            .slice(0, 180),
        combat: {
            combatId: String(combat.combatId ?? ''),
            dtUsed: combat.dtUsed === true,
            sdtUsed: combat.sdtUsed === true,
            rupturaUsed: combat.rupturaUsed === true,
            forcedAwakeningUsed: combat.forcedAwakeningUsed === true,
            shoshinUsed: combat.shoshinUsed === true,
            voidSlashUsed: combat.voidSlashUsed === true,
            reflexoUsed: combat.reflexoUsed === true,
            fudoshinUsed: combat.fudoshinUsed === true,
            corteDoMundoUsed: combat.corteDoMundoUsed === true,
            hakaiExtincaoUsed: combat.hakaiExtincaoUsed === true,
            estrelaRuinaUsed: combat.estrelaRuinaUsed === true,
            totalPossessionUsed: combat.totalPossessionUsed === true,
            corteMundoTurnKey: String(combat.corteMundoTurnKey ?? ''),
            estrelaTurnKey: String(combat.estrelaTurnKey ?? ''),
        },
    };
}

export function yamatoMaxLinhasLidas(stage = 0) {
    if (stage >= 3) return 3;
    if (stage === 2) return 1;
    return 0;
}

export function yamatoStageDurationRounds(targetStage, capacity = 'C-0') {
    const cap = YAMATO_V3_CAPACITIES[normalizeCapacity(capacity)];
    if (targetStage === 2) return cap.stage2Rounds;
    if (targetStage === 3) return cap.stage3Rounds;
    return 0;
}

export function yamatoStageActivationCheck(rawState, targetStage, rank = 'D', combatId = '') {
    const state = parseYamatoV3State(rawState);
    if (targetStage === 1) {
        return { ok: true, rounds: 0 };
    }
    if (targetStage === 2) {
        if (!state.pacted && state.stage < 1) {
            return { ok: false, reason: 'Estágio II exige concluir o Pacto Inicial (Estágio I).' };
        }
        const rounds = yamatoStageDurationRounds(2, state.capacity);
        if (rounds <= 0) {
            return {
                ok: false,
                reason: 'Fenda do Herdeiro (Devil Trigger) exige Capacidade mínima C-I.',
            };
        }
        if (combatId && state.combat.combatId === combatId && state.combat.dtUsed) {
            return {
                ok: false,
                reason: 'Fenda do Herdeiro (Devil Trigger) já foi usada neste combate.',
            };
        }
        return { ok: true, rounds };
    }
    if (targetStage === 3) {
        if (!state.pacted && state.stage < 1) {
            return { ok: false, reason: 'Estágio III exige concluir o Pacto Inicial.' };
        }
        if (!yamatoRankAtLeast(rank, 'S')) {
            return { ok: false, reason: 'Sin Devil Trigger exige Rank S+ (C-III ou C-IV).' };
        }
        const rounds = yamatoStageDurationRounds(3, state.capacity);
        if (rounds <= 0) {
            return {
                ok: false,
                reason: 'Sin Devil Trigger exige Capacidade C-III (Rank S) ou C-IV (Rank SS).',
            };
        }
        if (combatId && state.combat.combatId === combatId && state.combat.sdtUsed) {
            return {
                ok: false,
                reason: 'Legado do Andarilho da Fenda (Sin Devil Trigger) já foi usado neste combate.',
            };
        }
        return { ok: true, rounds };
    }
    return { ok: false, reason: 'Estágio alvo inválido.' };
}

export function resetYamatoCombatCounters(rawState, combatId = '') {
    const state = parseYamatoV3State(rawState);
    return {
        ...state,
        stage: state.stage >= 2 ? 1 : state.stage,
        stageRoundsLeft: 0,
        lastTickKey: '',
        zanshinGuard: false,
        justFrameWindow: false,
        reflexoArmed: false,
        estrelaPrepared: false,
        shoshinBlades: 0,
        linhalidas: [],
        combat: {
            ...parseYamatoV3State(null).combat,
            combatId: String(combatId ?? ''),
        },
    };
}

/**
 * Avança 1 rodada no combate ativo para Devil Trigger (Estágio II) e Sin Devil Trigger (III).
 * A duração depende exclusivamente de Capacidade (`C-I..C-IV`), nunca da Integração da Alma.
 */
export function tickYamatoStageOnRound(rawState, combatId = '', round = 0) {
    const state = parseYamatoV3State(rawState);
    if (!combatId || state.stage < 2) return { changed: false, expired: false, state };
    if (state.combat.combatId && state.combat.combatId !== combatId) {
        return { changed: true, expired: true, state: resetYamatoCombatCounters(state, combatId) };
    }
    const tickKey = `${combatId}:${round}`;
    if (state.lastTickKey === tickKey) return { changed: false, expired: false, state };

    const remaining = Math.max(0, state.stageRoundsLeft - 1);
    if (remaining === 0) {
        return {
            changed: true,
            expired: true,
            state: {
                ...state,
                stage: state.pacted ? 1 : 0,
                stageRoundsLeft: 0,
                lastTickKey: tickKey,
                shoshinBlades: 0,
                estrelaPrepared: false,
                zanshinGuard: false,
                linhalidas: [],
            },
        };
    }
    return {
        changed: true,
        expired: false,
        state: {
            ...state,
            stageRoundsLeft: remaining,
            lastTickKey: tickKey,
        },
    };
}

/**
 * Avalia automaticamente quais habilidades da Yamato v3.0 estão desbloqueadas
 * para o Estágio, Rank e Capacidade atuais da ficha.
 */
export function evaluateYamatoAbilities(rawState, rank = 'D', turnKey = '') {
    const state = parseYamatoV3State(rawState);
    const activeStage = state.stage;
    const cap = normalizeCapacity(state.capacity);

    return YAMATO_V3_ABILITIES.map((ability) => {
        const reasons = [];
        if (activeStage < ability.stage) {
            const stageLabel =
                ability.stage === 1
                    ? 'Estágio I'
                    : ability.stage === 2
                      ? 'Estágio II (Devil Trigger)'
                      : 'Estágio III (Sin Devil Trigger)';
            reasons.push(`Exige ${stageLabel}`);
        }
        if (ability.minRank && !yamatoRankAtLeast(rank, ability.minRank)) {
            reasons.push(`Exige Rank ${ability.minRank}+`);
        }
        if (ability.minCapacity && !yamatoCapacityAtLeast(cap, ability.minCapacity)) {
            reasons.push(`Exige ${ability.minCapacity}`);
        }
        if (ability.id === 'shoshin_disparar' && state.shoshinBlades <= 0) {
            reasons.push('Nenhuma lâmina Shoshin invocada');
        }
        if (ability.id === 'hakai_estrela_liberar' && !state.estrelaPrepared) {
            reasons.push('Exige preparar Estrela da Ruína antes');
        }
        if (
            ability.id === 'hakai_estrela_liberar' &&
            turnKey &&
            state.combat.corteMundoTurnKey === turnKey
        ) {
            reasons.push('Corte do Mundo já usado neste turno');
        }
        if (ability.id === 'corte_do_mundo' && turnKey && state.combat.estrelaTurnKey === turnKey) {
            reasons.push('Estrela da Ruína já liberada neste turno');
        }
        if (
            ability.limitKey &&
            ability.id !== 'shoshin_disparar' &&
            state.combat[ability.limitKey] === true
        ) {
            if (!(ability.id === 'hakai_estrela_liberar' && state.estrelaPrepared)) {
                reasons.push('Uso já consumido neste combate/liberação');
            }
        }

        const unlocked =
            activeStage >= ability.stage &&
            (!ability.minRank || yamatoRankAtLeast(rank, ability.minRank)) &&
            (!ability.minCapacity || yamatoCapacityAtLeast(cap, ability.minCapacity));

        const canActivate = unlocked && reasons.length === 0 && ability.kind !== 'passive';

        return {
            ...ability,
            unlocked,
            canActivate,
            lockReason: reasons.join(' · '),
        };
    });
}
