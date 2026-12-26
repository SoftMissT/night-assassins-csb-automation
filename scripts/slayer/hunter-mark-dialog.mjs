/**
 * @fileoverview Diálogo e fluxo da Marca do Caçador v8.1.
 *
 * Referência canônica: `data/Marca do Cacador v8.1.md`.
 */

import { actorKind } from '../actor-kind.mjs';
import { MODULE_ID } from '../constants.mjs';
import { resolveActorReference } from '../core/combat-context.mjs';
import * as huntersMark from './hunter-mark.mjs';

/**
 * @param {{actorUuid?: string, debug?: boolean}} [args]
 */
export async function openHuntersMarkDialog(args = {}) {
    const startedAt = performance.now();
    if (!canvas.ready) return ui.notifications.warn('Canvas não pronto.');
    const actor = args.actorUuid
        ? await resolveActorReference(args.actorUuid)
        : (canvas.tokens.controlled[0]?.actor ?? game.user.character);
    if (!actor) return ui.notifications.error('Sem personagem ativo.');
    if (!actor.isOwner && !game.user?.isGM)
        return ui.notifications.error('Você não pode alterar este personagem.');
    const npc = actorKind(actor) === 'npc';
    const { DialogV2 } = foundry.applications.api;
    const ATTRIBUTES = Object.freeze([
        { key: 'vit', label: 'VIT' },
        { key: 'dex', label: 'DEX' },
        { key: 'for', label: 'FOR' },
        { key: 'car', label: 'CAR' },
        { key: 'fdv', label: 'FDV' },
        { key: 'int', label: 'INT' },
        { key: 'sab', label: 'SAB' },
    ]);
    const SCAR_CANDIDATES = Object.freeze([
        { key: 'for', label: 'FOR' },
        { key: 'dex', label: 'DEX' },
        { key: 'vit', label: 'VIT' },
        { key: 'fdv', label: 'FDV' },
    ]);
    const DIALOG_POSITION = Object.freeze({ width: 580 });

    function panel(content) {
        return `<div style="display:grid;gap:14px;padding:8px 4px;min-width:0">${content}</div>`;
    }

    function number(raw) {
        if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
        const text = String(raw ?? '')
            .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
            .replace(/<[^>]*>/g, ' ')
            .replace(/&nbsp;|&#160;/gi, ' ')
            .replace(',', '.');
        const match = text.match(/-?\d+(?:\.\d+)?/);
        return match ? Number(match[0]) : 0;
    }

    function level(props) {
        return number(npc ? props.npc_nivel : (props.nvl_num ?? props.nvl_pj));
    }

    function attribute(props, key) {
        const display = props[`${key}_display`];
        if (display !== undefined && display !== null && display !== '') return number(display);
        const configured = props[`atr_${key}_valor_config`];
        if (configured !== undefined && configured !== null && configured !== '')
            return number(configured);
        return number(props[`atr_${key}_valor`]);
    }

    function isDestinyMark(props) {
        return huntersMark.isDestinyMark(props);
    }

    function emptyBonuses() {
        return huntersMark.markAttributeBonusPatch(false);
    }

    function activeBonuses(props) {
        return huntersMark.markAttributeBonusPatch(true, props);
    }

    async function rollVisible(formula, flavor) {
        const roll = await new Roll(formula).evaluate();
        const message = await roll.toMessage({
            flavor,
            speaker: ChatMessage.getSpeaker({ actor }),
        });
        if (message?.id) {
            try {
                await game.dice3d?.waitFor3DAnimationByMessageID?.(message.id);
            } catch (_) {
                // Dice So Nice é opcional; a Marca continua se a animação falhar.
            }
        }
        return roll;
    }

    function resonanceHtml(props) {
        const range = huntersMark.markResonanceRangeMeters(props);
        const born = huntersMark.isBornMarked(props);
        const lost = huntersMark.isLostDescendant(props);
        return `
            <p><strong>Ressonância da Marca (${range}m):</strong></p>
            <p>${
                born
                    ? 'Aliados Exterminadores até 60m recebem o <strong>Pulso da Marca</strong> sem teste (Onis comuns ficam Paralisados; Luas Inferiores têm Desvantagem na próxima Defesa).'
                    : 'Exterminadores aliados no alcance fazem teste de <strong>FDV CD 14</strong> para escolher um efeito do <strong>Pulso da Marca</strong> (ou tentar Despertar em Corrente).'
            }</p>
            ${lost ? '<p><em>Ressonância Ancestral:</em> aliados afetados podem perguntar ao Mestre uma pista útil (fraqueza, padrão ou perigo), 1×/cena.</p>' : ''}
        `;
    }

    async function awaken() {
        const props = actor.system.props ?? {};
        if (number(props.marca_despertada) === 1)
            return ui.notifications.info('A Marca já foi despertada.');
        const minLevel = huntersMark.markMinLevel(props);
        if (level(props) < minLevel) {
            return ui.notifications.warn(
                `A Marca do Caçador exige Nível ${minLevel} (e autorização do Mestre em situação extrema).`
            );
        }

        const awakenInfo = huntersMark.markAwakenCd(props);
        const destiny = isDestinyMark(props);
        const presetScar = huntersMark.resolveScarAttribute(props);
        const scarOptions = SCAR_CANDIDATES.map(
            ({ key, label }) =>
                `<option value="${key}" ${presetScar === key ? 'selected' : ''}>${label}</option>`
        ).join('');

        const choice = await DialogV2.wait({
            window: { title: 'Despertar a Marca do Caçador (v8.1)' },
            position: DIALOG_POSITION,
            content: panel(`
                <p style="margin:0"><strong>${awakenInfo.label}</strong></p>
                <p style="margin:0">${
                    awakenInfo.autoAwaken
                        ? 'Nascido Marcado desperta automaticamente a partir do nível 12 na primeira cena adequada autorizada pelo Mestre.'
                        : `Teste de despertar: <strong>1d20 + FDV</strong> contra <strong>CD ${awakenInfo.cd}</strong> (requer situação extrema autorizada pelo Mestre).`
                }</p>
                ${
                    destiny
                        ? `<p style="margin:0">Atributo da Cicatriz (Marca do Destino): <strong>${(presetScar || 'for').toUpperCase()}</strong> (+1 extra quando marcada).</p>`
                        : `<label style="display:grid;gap:6px">
                               <span>Escolha seu <strong>Atributo da Cicatriz</strong> (+1 extra enquanto marcada):</span>
                               <select name="scarAttr">${scarOptions}</select>
                           </label>`
                }
                ${
                    awakenInfo.autoAwaken
                        ? '<p style="margin:0"><em>Nascido Marcado não sofre a Maldição dos 25.</em></p>'
                        : '<p style="margin:0"><strong>Maldição dos 25:</strong> quem desperta a Marca normal durante a vida não chegará vivo aos 25 anos.</p>'
                }
            `),
            modal: true,
            rejectClose: false,
            buttons: [
                {
                    action: 'confirm',
                    label: awakenInfo.autoAwaken
                        ? 'Despertar Automaticamente'
                        : `Rolar Despertar (1d20 + FDV · CD ${awakenInfo.cd})`,
                    default: true,
                    callback: (_event, button) => ({
                        ok: true,
                        scarAttr:
                            button.form?.elements?.scarAttr?.value ||
                            presetScar ||
                            'for',
                    }),
                },
                { action: 'cancel', label: 'Cancelar', callback: () => null },
            ],
        });
        if (!choice?.ok) return;

        if (!awakenInfo.autoAwaken) {
            const fdv = attribute(props, 'fdv');
            const roll = await rollVisible(
                `1d20 + ${fdv}`,
                `<strong>Despertar da Marca do Caçador</strong> — Teste de FDV (CD ${awakenInfo.cd})`
            );
            const total = Math.trunc(Number(roll.total) || 0);
            if (total < awakenInfo.cd) {
                ui.notifications.warn(
                    `Despertar falhou (${total} vs CD ${awakenInfo.cd}). Não é possível repetir na mesma cena sem nova situação extrema.`
                );
                return false;
            }
        }

        await actor.update({
            'system.props.marca_despertada': 1,
            'system.props.marca_ativa': 0,
            'system.props.marca_cicatriz': choice.scarAttr,
        });

        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            content: `<strong>A Marca do Caçador despertou!</strong> · Cicatriz: <strong>${choice.scarAttr.toUpperCase()}</strong>.${resonanceHtml(props)}`,
        });
        ui.notifications.info(
            `A Marca despertou! Atributo da Cicatriz: ${choice.scarAttr.toUpperCase()}.`
        );
        return activate();
    }

    async function activate() {
        const props = actor.system.props ?? {};
        const minLevel = huntersMark.markMinLevel(props);
        if (level(props) < minLevel) {
            return ui.notifications.warn(`A Marca do Caçador exige Nível ${minLevel}.`);
        }
        if (number(props.marca_despertada) !== 1) return awaken();
        if (number(props.marca_ativa) === 1) return ui.notifications.info('A Marca já está ativa.');

        const combatId = globalThis.game?.combat?.id ? String(globalThis.game.combat.id) : '';
        const usedCombatFlag = actor.getFlag?.(MODULE_ID, 'markCombatUsed');
        if (combatId && usedCombatFlag === combatId) {
            return ui.notifications.warn(
                'A Marca só pode ser ativada uma vez por combate.'
            );
        }

        const benefits = huntersMark.markActivationBenefits(props);
        const fields = huntersMark.markActivationFields(props);
        const patch = {
            'system.props.marca_ativa': 1,
            ...Object.fromEntries(
                Object.entries(fields).map(([key, value]) => [`system.props.${key}`, value])
            ),
            ...activeBonuses(props),
        };

        await actor.update(patch);
        if (combatId) {
            await actor.setFlag?.(MODULE_ID, 'markCombatUsed', combatId);
        }

        const scarLabel = benefits.scarAttr ? ` · +1 ${benefits.scarAttr.toUpperCase()} (Cicatriz)` : '';
        const summary = benefits.bornMarked
            ? `Corpo Perfeito (+3 Físicos, +2 Mentais${scarLabel}) · Crítico ${benefits.critMargin}–20 vs Oni · Corte Perfeito (3d12)`
            : `Corpo Marcado (+2 Físicos, +1 Mentais${scarLabel}) · Crítico ${benefits.critMargin}–20 vs Oni · Corte de Ruptura (2d12)`;

        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            content: `<strong>Marca do Caçador ativada (Ação Livre · 0 PDR)</strong> — ${summary}.`,
        });
        ui.notifications.info(`Marca ativa: ${summary}.`);
    }

    async function finish() {
        const props = actor.system.props ?? {};
        if (number(props.marca_ativa) !== 1)
            return ui.notifications.info('A Marca não está ativa.');

        const outcome = huntersMark.markFinishOutcome(props);
        const exhaustionKey = npc ? 'status_oni_exaustao' : 'status_slayer_exaustao';
        const currentExh = Math.max(0, number(props[exhaustionKey]));
        const nextExh = Math.min(8, currentExh + outcome.exhaustion);

        let necroticTotal = 0;
        if (outcome.necroticDice > 0) {
            const roll = await rollVisible(
                `${outcome.necroticDice}d${outcome.necroticFaces}`,
                `<strong>Preço da Marca</strong> — Dano Necrótico Irredutível (+${outcome.exhaustion} Exaustão)`
            );
            necroticTotal = Math.max(0, Math.trunc(Number(roll.total) || 0));
        }

        const patch = {
            'system.props.marca_ativa': 0,
            'system.props.marca_anos_queimados': 0,
            'system.props.marca_intensidade': 0,
            'system.props.marca_overdrive': 0,
            'system.props.marca_dano_dados': 0,
            'system.props.marca_dano_faces': 0,
            'system.props.marca_temp_pdv': 0,
            'system.props.marca_temp_pdr': 0,
            'system.props.marca_ativacoes_dia': outcome.activations,
            [`system.props.${exhaustionKey}`]: nextExh,
            ...emptyBonuses(),
        };
        if (necroticTotal > 0 && !npc) {
            patch['system.props.pdv_slayer_dano_tomado'] =
                Math.max(0, number(props.pdv_slayer_dano_tomado)) + necroticTotal;
        }
        await actor.update(patch);

        const costMsg = outcome.bornMarked
            ? `Nascido Marcado: +${outcome.exhaustion} nível de Exaustão (${currentExh} → ${nextExh}), sem Dano Necrótico.`
            : `Preço da Marca: +${outcome.exhaustion} níveis de Exaustão (${currentExh} → ${nextExh}) e ${necroticTotal} de Dano Necrótico Irredutível.`;
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            content: `<strong>Marca do Caçador encerrada</strong> — ${costMsg}`,
        });
        ui.notifications.info(costMsg);
    }

    async function showMenu() {
        const props = actor.system.props ?? {};
        const awakened = number(props.marca_despertada) === 1;
        const active = number(props.marca_ativa) === 1;
        const born = huntersMark.isBornMarked(props);
        const destiny = isDestinyMark(props);
        const lost = huntersMark.isLostDescendant(props);
        const awakenInfo = huntersMark.markAwakenCd(props);
        const scarAttr = huntersMark.resolveScarAttribute(props);
        const typeLabel = born
            ? 'Nascido Marcado (Corpo Perfeito)'
            : destiny && lost
              ? 'Nascido Marcado'
              : destiny
                ? 'Marca do Destino (CD 14)'
                : lost
                  ? 'Descendente Perdido (CD 16)'
                  : 'Marca Normal (CD 18)';
        const status = !awakened ? 'Não despertada' : active ? 'Ativa' : 'Despertada';
        const benefits = huntersMark.markActivationBenefits(props);

        const action = await DialogV2.wait({
            window: { title: 'Marca do Caçador (v8.1)' },
            position: DIALOG_POSITION,
            content: panel(`
                <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
                    <div style="padding:10px;border:1px solid var(--color-border-light-primary);border-radius:6px"><small>ESTADO</small><br><strong>${status}</strong></div>
                    <div style="padding:10px;border:1px solid var(--color-border-light-primary);border-radius:6px"><small>LINHAGEM</small><br><strong>${typeLabel}</strong></div>
                    <div style="padding:10px;border:1px solid var(--color-border-light-primary);border-radius:6px"><small>ATRIBUTO DA CICATRIZ</small><br><strong>${scarAttr ? scarAttr.toUpperCase() : 'Escolher ao despertar'}</strong></div>
                    <div style="padding:10px;border:1px solid var(--color-border-light-primary);border-radius:6px"><small>DESPERTAR</small><br><strong>Nível 12+ · ${awakenInfo.autoAwaken ? 'Automático' : `FDV CD ${awakenInfo.cd}`}</strong></div>
                </div>
                <p style="margin:0"><strong>Ao ativar (Ação Livre · 0 PDR):</strong> +${benefits.physicalBonus} FOR/DEX/VIT/FDV, +${benefits.mentalBonus} SAB/INT/CAR, +1 Cicatriz · Crítico ${benefits.critMargin}–20 vs Oni · Frequência Cardíaca Elevada (+1 Ataque Padrão 1×/combate) · ${born ? 'Corte Perfeito (3d12)' : 'Corte de Ruptura (2d12)'} (4 PDR, 1×/combate) · Reflexo Marcado (Vantagem 1 Defesa/rodada).</p>
                <p style="margin:0"><strong>Ao encerrar:</strong> ${born ? '+1 Exaustão (sem Dano Necrótico).' : '+2 Exaustão + 2d6 de Dano Necrótico Irredutível.'}</p>
            `),
            modal: true,
            rejectClose: false,
            buttons: !awakened
                ? [
                      {
                          action: 'despertar',
                          label: awakenInfo.autoAwaken
                              ? 'Despertar (Automático)'
                              : `Despertar (FDV CD ${awakenInfo.cd})`,
                          default: true,
                          callback: () => 'despertar',
                      },
                      { action: 'cancelar', label: 'Cancelar', callback: () => null },
                  ]
                : active
                  ? [
                        {
                            action: 'encerrar',
                            label: 'Encerrar Marca',
                            default: true,
                            callback: () => 'encerrar',
                        },
                        { action: 'cancelar', label: 'Fechar', callback: () => null },
                    ]
                  : [
                        {
                            action: 'ativar',
                            label: 'Ativar Marca (Ação Livre)',
                            default: true,
                            callback: () => 'ativar',
                        },
                        { action: 'cancelar', label: 'Cancelar', callback: () => null },
                    ],
        });
        if (action === 'despertar') return awaken();
        if (action === 'ativar') return activate();
        if (action === 'encerrar') return finish();
    }

    await showMenu();
    if (args.debug === true)
        ui.notifications.info(
            `Marca processada em ${(performance.now() - startedAt).toFixed(2)} ms.`
        );
}
