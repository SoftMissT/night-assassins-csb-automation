import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    isBornMarked,
    isDestinyMark,
    isLostDescendant,
    isVanillaDescendant,
    markActivationBenefits,
    markActivationFields,
    markAttributeBonusPatch,
    markAwakenCd,
    markCriticalMargin,
    markExtraAttack,
    markFinishOutcome,
    markMinLevel,
    markOverdriveLimit,
    markResonanceRangeMeters,
    markRuptureSpec,
    resolveScarAttribute,
} from '../scripts/slayer/hunter-mark.mjs';

const normal = { marca_ativa: 1, na_vanilla_origin: 'origem_aldeao', marca_cicatriz: 'for' };
const descendant = {
    marca_ativa: 1,
    na_vanilla_origin: 'origem_descendente',
    marca_cicatriz: 'dex',
};
const destiny = {
    marca_ativa: 1,
    na_vanilla_origin: 'origem_aldeao',
    hab_escolhida: 'hab_escolhida_marca_destino',
    hab_marca_destino_atributo: 'sab',
};
const bornMarked = {
    marca_ativa: 1,
    na_vanilla_origin: 'origem_descendente',
    hab_escolhida: 'hab_escolhida_marca_destino',
    hab_marca_destino_atributo: 'for',
};

describe('Marca do Caçador v8.1', () => {
    it('exige nível 12 e calcula a CD de despertar por linhagem (18 / 16 / 14 / automático)', () => {
        assert.equal(markMinLevel(normal), 12);
        assert.equal(markMinLevel(descendant), 12);
        assert.equal(isLostDescendant(descendant), true);
        assert.equal(isVanillaDescendant(descendant), true);
        assert.equal(isDestinyMark(destiny), true);
        assert.equal(isBornMarked(bornMarked), true);
        assert.equal(isBornMarked(descendant), false);

        assert.equal(markAwakenCd(normal).cd, 18);
        assert.equal(markAwakenCd(descendant).cd, 16);
        assert.equal(markAwakenCd(destiny).cd, 14);
        assert.equal(markAwakenCd(bornMarked).autoAwaken, true);
        assert.equal(markAwakenCd(bornMarked).cd, 0);
    });

    it('resolve Atributo da Cicatriz e alcance de Ressonância (18m / 30m / 45m / 60m)', () => {
        assert.equal(resolveScarAttribute(normal), 'for');
        assert.equal(resolveScarAttribute(destiny), 'sab');
        assert.equal(markResonanceRangeMeters(normal), 18);
        assert.equal(markResonanceRangeMeters(destiny), 30);
        assert.equal(markResonanceRangeMeters(descendant), 45);
        assert.equal(markResonanceRangeMeters(bornMarked), 60);
    });

    it('aplica Corpo Marcado (+2 físicos, +1 mentais, +1 Cicatriz) e Corpo Perfeito (+3/+2/+1)', () => {
        const normalBenefits = markActivationBenefits(normal);
        assert.equal(normalBenefits.physicalBonus, 2);
        assert.equal(normalBenefits.mentalBonus, 1);
        assert.equal(normalBenefits.scarBonus, 1);
        assert.equal(normalBenefits.pdvRecover, 0);
        assert.equal(normalBenefits.pdrRecover, 0);

        const normalPatch = markAttributeBonusPatch(true, normal);
        assert.equal(normalPatch['system.props.for_marca_temp'], 3);
        assert.equal(normalPatch['system.props.dex_marca_temp'], 2);
        assert.equal(normalPatch['system.props.vit_marca_temp'], 2);
        assert.equal(normalPatch['system.props.fdv_marca_temp'], 2);
        assert.equal(normalPatch['system.props.sab_marca_temp'], 1);
        assert.equal(normalPatch['system.props.int_marca_temp'], 1);
        assert.equal(normalPatch['system.props.car_marca_temp'], 1);

        const bornPatch = markAttributeBonusPatch(true, bornMarked);
        assert.equal(bornPatch['system.props.for_marca_temp'], 4);
        assert.equal(bornPatch['system.props.dex_marca_temp'], 3);
        assert.equal(bornPatch['system.props.sab_marca_temp'], 2);

        const cleared = markAttributeBonusPatch(false, bornMarked);
        assert.equal(cleared['system.props.for_marca_temp'], 0);
    });

    it('aplica Crítico Marcado contra Oni (19-20 / 18-20), Frequência Cardíaca Elevada e Corte de Ruptura', () => {
        assert.equal(markCriticalMargin(normal, { targetIsOni: false }), null);
        assert.equal(markCriticalMargin(normal, { targetIsOni: true }), 19);
        assert.equal(markCriticalMargin(bornMarked, { targetIsOni: true }), 18);

        assert.equal(markExtraAttack(normal, { actionType: 'ataque' }), true);
        assert.equal(markExtraAttack(normal, { actionType: 'completa' }), false);
        assert.equal(markExtraAttack(normal, { actionType: 'ataque', usedThisCombat: true }), false);
        assert.equal(markOverdriveLimit(bornMarked), 0);

        assert.deepEqual(markRuptureSpec(normal), {
            cost: 4,
            dice: 2,
            faces: 12,
            label: 'Corte de Ruptura',
        });
        assert.deepEqual(markRuptureSpec(bornMarked), {
            cost: 4,
            dice: 3,
            faces: 12,
            label: 'Corte Perfeito',
        });
    });

    it('zera campos legados na ativação e aplica preço ao encerrar (+2 Exaustão + 2d6 vs +1 Exaustão)', () => {
        const fields = markActivationFields(descendant);
        assert.equal(fields.marca_dano_dados, 0);
        assert.equal(fields.marca_dano_faces, 0);
        assert.equal(fields.marca_temp_pdv, 0);
        assert.equal(fields.marca_temp_pdr, 0);
        assert.equal(fields.marca_cicatriz, 'dex');

        const normalEnd = markFinishOutcome(normal);
        assert.equal(normalEnd.exhaustion, 2);
        assert.equal(normalEnd.necroticDice, 2);
        assert.equal(normalEnd.necroticFaces, 6);
        assert.equal(normalEnd.lifeCost, 0);

        const bornEnd = markFinishOutcome(bornMarked);
        assert.equal(bornEnd.exhaustion, 1);
        assert.equal(bornEnd.necroticDice, 0);
        assert.equal(bornEnd.lifeCost, 0);
    });
});

describe('ligação no pipeline e no macro (contrato estático v8.1)', () => {
    const hit = readFileSync(new URL('../scripts/hit-service.mjs', import.meta.url), 'utf8');
    const macro = readFileSync(
        new URL('../scripts/slayer/hunter-mark-dialog.mjs', import.meta.url),
        'utf8'
    );

    it('hit-service mantém markCriticalMargin e markExtraAttack por combate', () => {
        assert.match(hit, /markCriticalMargin\(/);
        assert.match(hit, /markExtraAttack\(/);
        assert.match(hit, /usedThisCombat/);
    });

    it('o macro usa a API v8.1 (1d20 + FDV) e não usa rolagem 1d10 + VIT ou 1d100', () => {
        assert.match(macro, /1d20 \+/);
        assert.doesNotMatch(macro, /1d10 \+/);
        assert.doesNotMatch(macro, /1d100/);
    });
});
