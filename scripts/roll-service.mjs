/**
 * @fileoverview Serviço de rolagem geral (teste).
 */

import { ATTR_NAMES, MODULE_ID } from './constants.mjs';
import { resolveMessageMode } from './damage-formula.mjs';
import { resolveSheetAttribute } from './sheet-attributes.mjs';
import { ruleVariant } from './rules-profile.mjs';
import { openRollDialog } from './dialogs/roll-dialog.mjs';
import { getRollStatusEffects, mergeRollMode } from './status-effects.mjs';
import { consumeKakushiAdvantage, kakushiRollEffect } from './slayer/kakushi-service.mjs';
import { offerMasterBattleCounterattack } from './slayer/master-battle-counterattack.mjs';
import {
    activeMasterBattleInjury,
    MASTER_BATTLE_TACTICAL_INJURY,
} from './slayer/master-battle-injury.mjs';
import {
    activeMasterBattleParryGuard,
    MASTER_BATTLE_PARRY_GUARD,
} from './slayer/master-battle-parry.mjs';
import { recoverSlayerFolego } from './action-service.mjs';
import { buildFlameInterception, parseFlameBreathingState } from './flame-breathing-service.mjs';
import { consumeMetalSteelDefense, parseMetalBreathingState } from './metal-breathing-service.mjs';
import { parseMistBreathingState } from './mist-breathing-service.mjs';
import { parseSnowBreathingState } from './snow-breathing-service.mjs';
import { parseWaterBreathingState } from './breath-service.mjs';
import { derivedChannelForTest, resolveSlayerDerivedBonuses } from './derived-bonus-service.mjs';
import { actorBuffSources } from './breathing-buffs.mjs';
import { hasBreathingPassive } from './breathing-passive-rules.mjs';
import { parseWindBreathingState, vanillaScarCharismaBonus } from './wind-breathing-service.mjs';
import { passiveExecutionId, recordBreathingPassiveEvent } from './breathing-combat-passives.mjs';
import { oniSpecializationAbility, TITAN } from './oni/specialization-rules.mjs';
import {
    companionSocialBonus,
    consumeCompanionCoordination,
    offerCompanionInterception,
    pendingCompanionCoordination,
} from './slayer/companion-oni-service.mjs';

import { resolveActorLoose } from './actor-resolution.mjs';
/**
 * Crítico Negativo em Defesa (1 natural): +1d4 de dano por dezena de dano recebido
 * (0–19 = 1d4, 20–29 = 2d4, 30–39 = 3d4...).
 * @param {number} incomingDamage
 * @returns {number} quantidade de dados d4 extras
 */
export function criticalDefenseFumbleDice(incomingDamage) {
    const value = Math.max(0, Number(incomingDamage) || 0);
    return Math.max(1, Math.floor(value / 10));
}

function naturalD20(roll) {
    return Math.max(
        0,
        ...(roll?.dice ?? []).flatMap((die) =>
            (die?.results ?? [])
                .filter((result) => result.active !== false)
                .map((result) => Number(result.result) || 0)
        )
    );
}

const escapeHtml = (value) =>
    String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');

function getDice(mode) {
    if (mode === 'advantage') return '2d20kh1';
    if (mode === 'disadvantage') return '2d20kl1';
    return '1d20';
}

function getModeLabel(mode) {
    if (mode === 'advantage') return 'Vantagem';
    if (mode === 'disadvantage') return 'Desvantagem';
    return 'Normal';
}

function parseBonus(raw) {
    const s = (raw || '').trim();
    if (!s) return { extra: '', display: '' };
    const clean = s.replace(/^\+/, '');
    return { extra: clean ? `+ ${clean}` : '', display: s };
}

function buildFormula(mode, val, secVal, bonusExtra, statusModifier = 0) {
    const dice = getDice(mode);
    let base = `${dice} + ${val}`;
    if (secVal) base += ` + ${secVal}`;
    if (statusModifier)
        base += statusModifier > 0 ? ` + ${statusModifier}` : ` - ${Math.abs(statusModifier)}`;
    return bonusExtra ? `${base} ${bonusExtra}` : base;
}

async function doRoll({
    actor,
    test,
    attr,
    val,
    mode,
    rollMode,
    secVal,
    secKey = '',
    bonusRaw,
    manualBonus,
    derivedLabels = [],
    cdVal,
    statusEffects,
}) {
    mode = mergeRollMode(mode, statusEffects.mode);
    const { extra } = parseBonus(bonusRaw);
    // O chat mostra só o bônus digitado em "Bônus"; os derivados vêm nomeados à parte.
    const { display } = parseBonus(manualBonus ?? bonusRaw);
    const formula = buildFormula(mode, val, secVal, extra, statusEffects.modifier);

    let roll;
    try {
        roll = await Roll.create(formula).evaluate();
    } catch (err) {
        ui.notifications?.error?.(`Erro na fórmula: ${formula}`);
        return;
    }

    const modeLabel = getModeLabel(mode);
    const attrLine = attr ? `${attr} = ${val}` : '';
    const secLine = secVal ? ` + ${ATTR_NAMES[secKey] ?? 'Secundário'} = ${secVal}` : '';
    const bonusLine = display ? ` | Bônus: ${escapeHtml(display)}` : '';
    const derivedLine = derivedLabels.length
        ? ` | Derivados: ${escapeHtml(derivedLabels.join(', '))}`
        : '';
    const statusLine = statusEffects.reasons.length
        ? ` | Status: ${escapeHtml(statusEffects.reasons.join(', '))}`
        : '';

    let cdLine = '';
    let success = null;
    if (cdVal > 0) {
        success = roll.total >= cdVal;
        cdLine = ` | CD ${cdVal} → ${success ? '✅ Sucesso!' : '❌ Falha!'}`;
    }

    const nat = naturalD20(roll);
    const isDefenseTest = ['Bloqueio', 'Esquiva'].includes(test);
    let critLine = '';
    if (nat === 20) {
        critLine = isDefenseTest
            ? ' | 🔥 CRÍTICO POSITIVO (20): nega o ataque e concede +2 de acerto no próximo ataque contra o inimigo até o fim do próximo turno'
            : ' | 🔥 CRÍTICO POSITIVO (20)';
    } else if (nat === 1) {
        critLine = isDefenseTest
            ? ' | 💥 CRÍTICO NEGATIVO (1): recebe +1d4 por dezena de dano (0–19 = 1d4, 20–29 = 2d4, 30–39 = 3d4...)'
            : ' | 💥 CRÍTICO NEGATIVO (1)';
    }

    const message = await roll.toMessage(
        {
            flavor: `<strong>${escapeHtml(test)}</strong> (${modeLabel})${attrLine ? ' — ' + escapeHtml(attrLine) : ''}${secLine}${bonusLine}${derivedLine}${statusLine}${cdLine}${critLine}`,
            speaker: ChatMessage.getSpeaker({ actor }),
        },
        { messageMode: resolveMessageMode(rollMode) }
    );
    if (isDefenseTest && nat === 20) {
        await recoverSlayerFolego(actor, 1);
        const combat = globalThis.game?.combat;
        await actor.setFlag?.(MODULE_ID, 'criticalDefenseRiposte', {
            bonus: 2,
            combatId: String(combat?.id ?? ''),
            round: Number(combat?.round ?? 0),
        });
    }
    return { roll, message, success, natural: nat };
}

async function confirmDefenseSuccess(result, test) {
    if (result?.success !== null) return result?.success === true;
    return foundry.applications.api.DialogV2.confirm({
        window: { title: `${test} — confirmar resultado` },
        content: `<p>O resultado <strong>${result?.roll?.total ?? 0}</strong> defendeu o ataque?</p>`,
        yes: { label: 'Sim, defendeu' },
        no: { label: 'Não' },
    });
}

/**
 * Resolves an Actor from options.
 * @param {object} options
 * @returns {Actor|null}
 */
/**
 * API pública: rolagem geral de teste.
 * @param {object} options
 * @param {Actor} [options.actor]
 * @param {string} [options.actorUuid]
 * @param {string} options.test
 * @param {string} options.attr
 * @param {string} [options.color]
 * @returns {Promise<void>}
 */
export async function rollTest(options) {
    const actor = await resolveActorLoose(options);
    if (!actor) {
        ui.notifications?.warn?.('Nenhum Actor encontrado para rolagem.');
        return;
    }

    const test = options.test ?? 'Teste';
    const attr = options.attr ?? '';
    const val = resolveSheetAttribute(actor, attr);
    if (val === null) {
        ui.notifications?.error?.(
            `A ficha não possui um valor válido para ${String(attr).toUpperCase()}.`
        );
        return;
    }
    const color = options.color ?? '';
    const statusEffects = getRollStatusEffects(actor.system?.props, {
        test,
        attr,
        kind: ['Bloqueio', 'Esquiva'].includes(test) ? 'defense' : 'test',
    });
    if (options.companionDefenseModifier === -2) {
        statusEffects.modifier -= 2;
        statusEffects.reasons.push('Cercar & Proteger −2');
    }
    if (test === 'Bloqueio') {
        const flameState = parseFlameBreathingState(actor.system?.props?.resp_chamas_estado);
        if (Number(flameState.block?.bonus) > 0) {
            statusEffects.modifier += Number(flameState.block.bonus);
            statusEffects.reasons.push(`Ondulação +${flameState.block.bonus} Bloqueio`);
        }
        const flamePenalty = actor.getFlag?.(MODULE_ID, 'flameBlockPenalty');
        if (Number(flamePenalty?.turns) > 0 && Number(flamePenalty?.value) < 0) {
            statusEffects.modifier += Number(flamePenalty.value);
            statusEffects.reasons.push(`Céu em Chamas ${flamePenalty.value} Bloqueio`);
        }
        const metalState = parseMetalBreathingState(actor.system?.props?.resp_metal_estado);
        const metalBonus = Number(metalState.metalized?.blockBonus) || 0;
        if (metalBonus) {
            statusEffects.modifier += metalBonus;
            statusEffects.reasons.push(`Metalizado +${metalBonus}`);
        }
    }
    if (['Bloqueio', 'Esquiva'].includes(test)) {
        const mistState = parseMistBreathingState(actor.system?.props?.resp_nevoa_estado);
        const waterState = parseWaterBreathingState(actor.system?.props?.resp_agua_estado);
        if (test === 'Bloqueio' && Number(waterState.block?.bonus) > 0) {
            statusEffects.modifier += Number(waterState.block.bonus);
            statusEffects.reasons.push(`Gota de Chuva +${waterState.block.bonus} Bloqueio`);
        }
        if (
            test === 'Esquiva' &&
            Number(waterState.water9?.turns) > 0 &&
            Number(waterState.water9?.evasion) > 0
        ) {
            statusEffects.modifier += Number(waterState.water9.evasion);
            statusEffects.reasons.push(`Respingos de Água +${waterState.water9.evasion} Esquiva`);
        }
        const snowState = parseSnowBreathingState(actor.system?.props?.resp_neve_estado);
        const mistBonus = Number(mistState.fog?.bonus) || 0;
        const snowBonus =
            test === 'Bloqueio'
                ? Number(snowState.iceHeart?.blockBonus) || 0
                : Number(snowState.iceHeart?.dodgeBonus) || 0;
        if (mistBonus) {
            statusEffects.modifier += mistBonus;
            statusEffects.reasons.push(`Neblina +${mistBonus}`);
        }
        if (snowBonus) {
            statusEffects.modifier += snowBonus;
            statusEffects.reasons.push(`Coração de Gelo +${snowBonus}`);
        }
    }
    if (statusEffects.blocked)
        return ui.notifications?.warn?.(
            'Este personagem está incapacitado e não pode realizar a rolagem.'
        );
    if (statusEffects.autoFail)
        return ui.notifications?.warn?.(
            'Paralisia: falha automática em testes de FOR ou DEX que não sejam Defesa.'
        );

    // Tudo que a ficha soma sozinha é resolvido antes do diálogo, para o jogador
    // ver de onde vem cada número antes de rolar.
    const isDefense = ['Bloqueio', 'Esquiva'].includes(test);
    const derivedChannel = derivedChannelForTest(test, options.modality ?? '');
    let prepared = {};
    try {
        prepared = JSON.parse(actor.system?.props?.resp_passivas_defesa_forma || '{}') ?? {};
    } catch {}
    const preparedCurrent =
        isDefense &&
        Boolean(prepared.combatId) &&
        prepared.combatId === String(game.combat?.uuid ?? game.combat?.id ?? '');
    // O "Bônus da ficha" de Defesa/Testes vale em todo teste, menos no Acerto,
    // que tem campo próprio.
    const derivedChannels = resolveSlayerDerivedBonuses(actor.system?.props ?? {}, {
        testAttribute: String(attr).toUpperCase(),
        defenseAgainstAttack: isDefense,
        channel: derivedChannel,
        isTechnique: preparedCurrent || options.isTechnique === true,
        actionType: preparedCurrent ? 'reacao' : options.actionType,
        protectsSomeone: options.protectsSomeone === true,
        surpriseDefense: options.surpriseDefense === true,
        smellPerception: options.modality === 'olfato',
        runtimeSources: actorBuffSources(actor),
    }).channels;
    const derivedSources = [
        ...(derivedChannel ? (derivedChannels[derivedChannel]?.sources ?? []) : []),
        ...(derivedChannel === 'acerto' ? [] : derivedChannels.teste.sources),
    ];
    const kakushiEffect = kakushiRollEffect(actor, { ...options, testType: test });
    if (kakushiEffect.bonus)
        derivedSources.push({ value: kakushiEffect.bonus, label: 'Kakushi', origin: 'Classe' });
    const scarletEyesSources =
        hasBreathingPassive(actor.system?.props, 'Raposa') &&
        ['SAB', 'INT'].includes(String(attr).toUpperCase())
            ? [{ value: 2, label: 'Olhos Escarlate', origin: 'Respiração' }]
            : [];
    if (derivedChannel === 'percepcaoVisual') derivedSources.push(...scarletEyesSources);
    const canChooseVisual =
        !derivedChannel &&
        !/audit/i.test(options.modality ?? '') &&
        ['SAB', 'INT'].includes(String(attr).toUpperCase());
    const visualSources = canChooseVisual
        ? [...derivedChannels.percepcaoVisual.sources, ...scarletEyesSources]
        : [];
    const visualModifier = visualSources.reduce((sum, source) => sum + source.value, 0);
    const visualLabels = visualSources.map(
        (source) => `${source.label} ${source.value >= 0 ? '+' : ''}${source.value}`
    );
    const vitalResistance = Math.min(
        4,
        Math.max(
            0,
            Number(parseWindBreathingState(actor.system?.props?.resp_vento_estado).vitBonus) || 0
        )
    );
    if (!isDefense && String(attr).toUpperCase() === 'VIT' && vitalResistance > 0)
        derivedSources.push({
            value: vitalResistance,
            label: 'Resistência Vital',
            origin: 'Sangue Especial',
        });
    // Livro base p. 50 (Sangue Especial): +1 em testes de Carisma por Cicatriz, máximo +4.
    const scarCharisma =
        !isDefense &&
        String(attr).toUpperCase() === 'CAR' &&
        ruleVariant('respiracao') === 'vanilla'
            ? vanillaScarCharismaBonus(actor.system?.props)
            : 0;
    if (scarCharisma > 0)
        derivedSources.push({
            value: scarCharisma,
            label: 'Cicatrizes',
            origin: 'Sangue Especial',
        });
    let derivedTotal = derivedSources.reduce((sum, source) => sum + source.value, 0);
    const derivedLabels = derivedSources.map(
        (source) => `${source.label} ${source.value >= 0 ? '+' : ''}${source.value}`
    );
    const iceHeartTestBonus = isDefense
        ? 0
        : Number(
              parseSnowBreathingState(actor.system?.props?.resp_neve_estado).iceHeart?.testBonus
          ) || 0;
    const notes = [];
    if (
        isDefense &&
        parseMetalBreathingState(actor.system?.props?.resp_metal_estado).steelDefense
            ?.defenseAdvantage
    )
        notes.push('Duro como Aço: Vantagem nesta defesa (gasta ao rolar)');
    if (iceHeartTestBonus) notes.push(`Coração de Gelo +${iceHeartTestBonus} se houver CD`);
    const companionSocial =
        !isDefense && String(attr).toUpperCase() === 'CAR' && companionSocialBonus(actor) > 0;

    const dialogResult = await openRollDialog({
        actor,
        test,
        attr,
        value: val,
        color,
        bonuses: [...statusEffects.reasons, ...derivedLabels],
        notes,
        autoModifier: statusEffects.modifier + derivedTotal,
        visualPerception: canChooseVisual
            ? { modifier: visualModifier, labels: visualLabels }
            : null,
        companionSocial,
        kakushiPulse:
            !isDefense && !kakushiEffect.bonus && ['corpo', 'mente'].includes(kakushiEffect.pulse)
                ? kakushiEffect.pulse
                : '',
    });
    if (!dialogResult || dialogResult === 'cancel') return;
    const livePulse = kakushiRollEffect(actor).pulse;
    if (
        dialogResult.kakushiPulse &&
        !kakushiEffect.bonus &&
        ['corpo', 'mente'].includes(livePulse) &&
        livePulse === kakushiEffect.pulse
    ) {
        derivedTotal += 1;
        derivedLabels.push('Kakushi +1');
    }
    if (Number.isFinite(options.forceDc)) dialogResult.cdVal = options.forceDc;
    const attackerUuid =
        options.attackerUuid ||
        dialogResult.attackerUuid ||
        globalThis.game?.combat?.combatant?.actor?.uuid;
    const pressure = isDefense && pendingCompanionCoordination('pressure', actor, attackerUuid);
    const tacticalInjury =
        isDefense && attackerUuid !== actor.uuid && attackerUuid
            ? activeMasterBattleInjury(actor)
            : null;
    if (tacticalInjury?.id === 'open-guard') {
        derivedTotal -= 1;
        derivedLabels.push('Guarda Aberta -1');
    }
    const parryGuard =
        isDefense && attackerUuid !== actor.uuid && attackerUuid
            ? activeMasterBattleParryGuard(actor)
            : null;
    if (parryGuard) {
        derivedTotal -= 1;
        derivedLabels.push('Aparar Perfeito -1');
    }
    if (pressure) {
        statusEffects.modifier -= 1;
        statusEffects.reasons.push('Pressão Conjunta −1');
    }
    if (companionSocial && (options.social === true || dialogResult.companionSocial)) {
        const bonus = companionSocialBonus(actor);
        if (bonus > 0) {
            derivedTotal += bonus;
            derivedLabels.push(`Presença Intimidadora +${bonus}`);
        }
    }
    if (dialogResult.visualPerception && canChooseVisual) {
        derivedTotal += visualModifier;
        derivedLabels.push(...visualLabels);
    }

    const bonusRaw = [dialogResult.bonusRaw, derivedTotal ? String(derivedTotal) : '']
        .filter(Boolean)
        .join(' + ');

    // Duro como Aço N2 (Vantagem) é single-use: vale só para o "próximo ataque
    // inimigo", então precisa ser consumido aqui — sem isso, a Vantagem
    // vazaria para toda rolagem de Bloqueio/Esquiva seguinte.
    const metalState = parseMetalBreathingState(actor.system?.props?.resp_metal_estado);
    let metalSteelPatch = null;
    if (['Bloqueio', 'Esquiva'].includes(test) && metalState.steelDefense?.defenseAdvantage) {
        dialogResult.mode = mergeRollMode(dialogResult.mode, 'advantage');
        metalSteelPatch = consumeMetalSteelDefense(metalState).patch;
    }
    const kakushiAdvantage = kakushiRollEffect(actor).advantage;
    if (kakushiAdvantage) dialogResult.mode = mergeRollMode(dialogResult.mode, 'advantage');
    const reflexCombatId = String(globalThis.game?.combat?.id ?? 'local');
    const reflexRound = Number(globalThis.game?.combat?.round ?? 0);
    const reflexFlag = actor.getFlag?.(MODULE_ID, 'markReflexRound');
    const reflexUsedThisRound =
        reflexFlag?.combatId === reflexCombatId && Number(reflexFlag?.round ?? 0) === reflexRound;
    const canMarkReflex =
        isDefense &&
        Number(actor.system?.props?.marca_ativa) === 1 &&
        !reflexUsedThisRound &&
        dialogResult.mode !== 'advantage';
    let markReflexUsedNow = false;
    if (canMarkReflex) {
        dialogResult.mode = mergeRollMode(dialogResult.mode, 'advantage');
        statusEffects.reasons.push('Reflexo Marcado: Vantagem nesta defesa (1×/rodada)');
        markReflexUsedNow = true;
    }
    if (metalSteelPatch)
        await actor.update(metalSteelPatch, { naCsbAutomation: true, naBreathing: true });

    // Shi no Kata: Aisu Hato N4: "+2 em quaisquer testes contra CD" — cobre
    // qualquer teste de atributo com Classe de Dificuldade que não seja
    // Bloqueio/Esquiva (já somados acima via blockBonus/dodgeBonus).
    if (iceHeartTestBonus && Number(dialogResult.cdVal) > 0) {
        statusEffects.modifier += iceHeartTestBonus;
        statusEffects.reasons.push(`Coração de Gelo +${iceHeartTestBonus}`);
    }

    const result = await doRoll({
        actor,
        test,
        attr,
        val,
        mode: dialogResult.mode,
        rollMode: dialogResult.rollMode,
        secVal: dialogResult.secVal,
        secKey: dialogResult.secKey,
        bonusRaw,
        manualBonus: dialogResult.bonusRaw,
        derivedLabels,
        cdVal: dialogResult.cdVal,
        statusEffects,
    });
    if (result && kakushiAdvantage) await consumeKakushiAdvantage(actor);
    if (result && markReflexUsedNow) {
        await actor.setFlag?.(MODULE_ID, 'markReflexRound', {
            combatId: reflexCombatId,
            round: reflexRound,
        });
    }
    const flameInterceptReady =
        test === 'Bloqueio' &&
        Boolean(parseFlameBreathingState(actor.system?.props?.resp_chamas_estado).block?.intercept);
    const hasCombatDefense =
        isDefense &&
        ['Raposa', 'Metal', 'Vento', 'Som'].some((name) =>
            hasBreathingPassive(actor.system?.props, name)
        );
    const defenseSucceeded =
        result && (flameInterceptReady || hasCombatDefense)
            ? await confirmDefenseSuccess(result, test)
            : false;
    if (result && pressure) await consumeCompanionCoordination(actor, pressure);
    if (
        result &&
        tacticalInjury?.id === 'open-guard' &&
        activeMasterBattleInjury(actor) === tacticalInjury &&
        (actor.isOwner || game.user?.isGM)
    )
        await actor.unsetFlag?.(MODULE_ID, MASTER_BATTLE_TACTICAL_INJURY);
    if (
        result &&
        parryGuard &&
        activeMasterBattleParryGuard(actor) === parryGuard &&
        (actor.isOwner || game.user?.isGM)
    )
        await actor.unsetFlag?.(MODULE_ID, MASTER_BATTLE_PARRY_GUARD);
    if (isDefense && result?.success === false && !options.companionDefense) {
        result.companionInterception = await offerCompanionInterception(actor, {
            attackerUuid,
            dc: dialogResult.cdVal,
        });
    }
    if (result && hasCombatDefense) {
        const attackerUuid = options.attackerUuid ?? dialogResult.attackerUuid ?? '';
        const attackerDocument = attackerUuid ? await fromUuid(attackerUuid) : null;
        const attacker = attackerDocument?.actor ?? attackerDocument;
        let distance = Infinity;
        const ownToken = actor.getActiveTokens?.()[0];
        const enemyToken = attacker?.getActiveTokens?.()[0];
        if (ownToken && enemyToken && canvas?.grid?.measurePath)
            distance = Number(
                canvas.grid.measurePath([ownToken.center, enemyToken.center]).distance
            );
        await recordBreathingPassiveEvent(actor, {
            type: 'defense',
            success: defenseSucceeded,
            perfect: defenseSucceeded && dialogResult.perfect === true,
            defenseType: test.toLowerCase(),
            channel: derivedChannel,
            actionType: options.defensiveReaction || preparedCurrent ? 'reacao' : '',
            isTechnique: preparedCurrent,
            formId: preparedCurrent ? prepared.formId : '',
            hostile: true,
            targetUuid: attackerUuid,
            melee: dialogResult.melee === true || distance <= 1.5,
            distanceMeters: Number.isFinite(distance)
                ? distance
                : dialogResult.melee
                  ? 1.5
                  : Infinity,
            executionId: options.executionId ?? passiveExecutionId(actor),
            eventId: passiveExecutionId(actor),
        });
        if (preparedCurrent)
            await actor.update(
                { 'system.props.resp_passivas_defesa_forma': '' },
                { naCsbAutomation: true }
            );
    }
    if (result && options.physicalSave) {
        const success =
            result.success ?? (await confirmDefenseSuccess(result, 'Resistência física'));
        await recordBreathingPassiveEvent(actor, {
            type: 'physicalSave',
            condition: options.condition,
            success,
            eventId: passiveExecutionId(actor),
        });
    }
    if (defenseSucceeded && test === 'Bloqueio') {
        const flameState = parseFlameBreathingState(actor.system?.props?.resp_chamas_estado);
        if (flameState.block?.intercept) {
            const protectedToken = [...(game.user?.targets ?? [])][0] ?? null;
            const protectedActor = protectedToken?.actor ?? null;
            const interceptorToken =
                actor.getActiveTokens?.()[0] ??
                canvas?.tokens?.controlled?.find((token) => token.actor?.uuid === actor.uuid) ??
                null;
            const distance =
                interceptorToken && protectedToken && canvas?.grid?.measurePath
                    ? Number(
                          canvas.grid.measurePath([interceptorToken.center, protectedToken.center])
                              ?.distance
                      ) || 0
                    : 0;
            if (distance > 3) {
                ui.notifications?.warn?.(
                    `Shi no Kata Sei en no Uneri: o aliado está a ${distance.toFixed(1)}m; o limite é 3m.`
                );
                return result;
            }
            const interception = buildFlameInterception(flameState, {
                interceptorUuid: actor.uuid,
                protectedUuid: protectedActor?.uuid,
            });
            result.interceptAvailable = interception.ok;
            if (interception.ok) {
                await Promise.all([
                    actor.update(interception.patch, { naCsbAutomation: true, naBreathing: true }),
                    protectedActor.setFlag(MODULE_ID, 'flameInterception', interception.flag),
                ]);
                await ChatMessage.create({
                    speaker: ChatMessage.getSpeaker({ actor }),
                    content: `<p><strong>Shi no Kata Sei en no Uneri</strong> — ${protectedActor.name} será interceptado pelo próximo dano recebido.</p>`,
                });
            } else ui.notifications?.warn?.(interception.reason);
        }
    }
    if (
        isDefense &&
        result?.success !== false &&
        naturalD20(result?.roll) === 20 &&
        statusEffects.criticalAllowed !== false &&
        (actor.isOwner || game.user?.isGM) &&
        options.physicalDefense !== false &&
        oniSpecializationAbility(actor.system?.props, TITAN, 'B')?.counterOnCriticalDefense
    ) {
        const attackerUuid = options.attackerUuid ?? dialogResult.attackerUuid;
        const attacker = [...(game.combat?.combatants ?? [])].find(
            (entry) => entry.actor?.uuid === attackerUuid
        )?.actor;
        if (
            attacker &&
            attacker !== actor &&
            (await foundry.applications.api.DialogV2.confirm({
                window: { title: 'Demolir · Titan' },
                content: `<p>${test === 'Bloqueio' ? 'O Bloqueio físico' : 'A Esquiva'} defendeu o ataque? Você pode contra-atacar o atacante com um Ataque Padrão.</p>`,
                yes: { label: 'Contra-atacar' },
                no: { label: 'Dispensar' },
                rejectClose: false,
            }))
        ) {
            const { rollHit } = await import('./hit-service.mjs');
            await rollHit({
                actor,
                targets: new Set([{ actor: attacker }]),
                forceActionType: 'ataque',
                forceRollCount: 1,
                noPassiveGeneration: true,
                skipActionConsumption: true,
            });
        }
    }
    if (
        test === 'Esquiva' &&
        result &&
        (result.success === true || defenseSucceeded) &&
        dialogResult.perfect === true &&
        (dialogResult.melee === true || options.melee === true)
    ) {
        const attacker = [...(game.combat?.combatants ?? [])].find(
            (entry) => entry.actor?.uuid === attackerUuid
        )?.actor;
        await offerMasterBattleCounterattack(actor, attacker, { enemyMissed: true, melee: true });
    }
    return result;
}
