import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    getOniOrigin,
    originAttributeBonus,
    originInitialPdv,
    originInitialPdk,
    ONI_ORIGIN_IDS,
} from '../scripts/oni/origin-resolver.mjs';
import {
    SEVEN_ATTRIBUTES,
    totalAttributeChoices,
    fixedAttributeBonus,
    demonicBodyAvailable,
    resolveOniAttributes,
    resolveOniDisplay,
    parsePersistedChoices,
} from '../scripts/oni/attribute-resolver.mjs';
import originsCatalog from '../catalogs/oni-origins.json' with { type: 'json' };

describe('oni-origins catalogo', () => {
    it('tem as 6 origens oficiais do livro (p.16)', () => {
        assert.deepEqual(
            [...ONI_ORIGIN_IDS].sort(),
            [
                'adepto_das_trevas',
                'exterior_corrompido',
                'genio_do_mal',
                'passado_triste',
                'personalidade_maligna',
                'rastreador_de_sangue',
            ]
        );
        assert.equal(originsCatalog.origins.length, 6);
    });

    it('Passado Triste tem PDV 22+VIT e PDK legacy 2+FDV+(FDV×3)', () => {
        assert.equal(originInitialPdv('passado_triste', 4), 26);
        assert.equal(originInitialPdk('passado_triste', 2), 2 + 2 + 2 * 3);
    });

    it('Exterminador Corrompido usa o oficial do livro: 18+VIT e 3+FDV, sem fallen_slayer', () => {
        const catalog = originsCatalog.origins.find((o) => o.id === 'exterior_corrompido');
        assert.equal(catalog.pdvBase, 18);
        assert.equal(catalog.pdvFormula, '18 + VIT');
        assert.equal(catalog.pdkBase, 3);
        assert.equal(catalog.pdkFormula, '3 + FDV');
        assert.equal('special' in catalog, false);
        assert.deepEqual(catalog.attributeBonus, { vit: 1 });
        assert.equal(originInitialPdv('exterior_corrompido', 5), 23);
    });

    it('cada origem oficial tem atributos e fórmulas numéricas válidas', () => {
        for (const origin of originsCatalog.origins) {
            assert.ok(Number.isFinite(origin.pdvBase), origin.id);
            assert.ok(Number.isFinite(origin.pdkBase), origin.id);
            assert.match(origin.pdvFormula, /\+ VIT/u);
            assert.match(origin.pdkFormula, /\+ FDV/u);
            assert.ok(origin.attributeBonus && typeof origin.attributeBonus === 'object');
        }
    });

    it('origem inexistente retorna null/0', () => {
        assert.equal(getOniOrigin('inexistente'), null);
        assert.equal(getOniOrigin('oni_comum'), null, 'Oni Comum era homebrew e saiu');
        assert.equal(originInitialPdv('inexistente', 5), 0);
        assert.equal(originInitialPdk('inexistente', 5), 0);
        assert.deepEqual(originAttributeBonus('inexistente'), {});
    });
});

describe('oni attribute-resolver', () => {
    it('sete atributos canonicos', () => {
        assert.deepEqual(SEVEN_ATTRIBUTES, ['vit', 'dex', 'for', 'car', 'fdv', 'int', 'sab']);
    });

    it('total de escolhas de atributo por nivel', () => {
        assert.equal(totalAttributeChoices(1), 0);
        assert.equal(totalAttributeChoices(3), 1);
        assert.equal(totalAttributeChoices(4), 2);
        assert.equal(totalAttributeChoices(6), 3);
        assert.equal(totalAttributeChoices(8), 4);
        assert.equal(totalAttributeChoices(11), 5);
        assert.equal(totalAttributeChoices(12), 7);
        assert.equal(totalAttributeChoices(20), 7);
    });

    it('bonus fixo de nivel 16: +2 FDV', () => {
        assert.deepEqual(fixedAttributeBonus(15), {});
        assert.deepEqual(fixedAttributeBonus(16), { fdv: 2 });
        assert.deepEqual(fixedAttributeBonus(20), { fdv: 2 });
    });

    it('aumento de corpo demoniaco disponivel no nivel 13+', () => {
        assert.equal(demonicBodyAvailable(12), false);
        assert.equal(demonicBodyAvailable(13), true);
        assert.equal(demonicBodyAvailable(20), true);
    });

    it('resolve atributos base + bonus de origem', () => {
        const resolved = resolveOniAttributes({
            baseAttributes: { vit: 5, dex: 3, for: 4, car: 1, fdv: 3, int: 2, sab: 2 },
            originId: 'exterior_corrompido',
            level: 1,
        });
        assert.equal(resolved.vit, 6);
        assert.equal(resolved.dex, 3);
        assert.equal(resolved.for, 4);
        assert.equal(resolved.car, 1);
        assert.equal(resolved.fdv, 3);
        assert.equal(resolved.int, 2);
        assert.equal(resolved.sab, 2);
    });

    it('resolve atributos com bonus fixo de nivel 16', () => {
        const resolved = resolveOniAttributes({
            baseAttributes: { vit: 5, dex: 3, for: 4, car: 1, fdv: 3, int: 2, sab: 2 },
            originId: 'exterior_corrompido',
            level: 16,
        });
        assert.equal(resolved.fdv, 3 + 2);
        assert.equal(resolved.vit, 6);
    });

    it('resolve atributos com aumento de corpo demoniaco +2 FOR', () => {
        const resolved = resolveOniAttributes({
            baseAttributes: { vit: 5, dex: 3, for: 4, car: 1, fdv: 3, int: 2, sab: 2 },
            originId: 'exterior_corrompido',
            level: 13,
            demonicBodyChoice: { attr: 'for', amount: 2 },
        });
        assert.equal(resolved.for, 4 + 2);
        assert.equal(resolved.vit, 6);
    });

    it('aumento de corpo demoniaco so aceita VIT/FOR/DEX', () => {
        const resolved = resolveOniAttributes({
            baseAttributes: { vit: 5, dex: 3, for: 4, car: 1, fdv: 3, int: 2, sab: 2 },
            originId: 'exterior_corrompido',
            level: 13,
            demonicBodyChoice: { attr: 'car', amount: 2 },
        });
        assert.equal(resolved.car, 1);
    });

    it('resolve com bonus temporarios sem depender de Slayer', () => {
        const resolved = resolveOniAttributes({
            baseAttributes: { vit: 5, dex: 3, for: 4, car: 1, fdv: 3, int: 2, sab: 2 },
            originId: 'exterior_corrompido',
            level: 5,
            temporaryBonuses: { vit: 2, for: 1 },
        });
        assert.equal(resolved.vit, 5 + 1 + 2);
        assert.equal(resolved.for, 4 + 1);
    });

    it('resolveOniDisplay gera vit_display ate sab_display', () => {
        const display = resolveOniDisplay({
            baseAttributes: { vit: 5, dex: 3, for: 4, car: 1, fdv: 3, int: 2, sab: 2 },
            originId: 'exterior_corrompido',
            level: 1,
        });
        assert.equal(display.vit_display, 6);
        assert.equal(display.dex_display, 3);
        assert.equal(display.for_display, 4);
        assert.equal(display.car_display, 1);
        assert.equal(display.fdv_display, 3);
        assert.equal(display.int_display, 2);
        assert.equal(display.sab_display, 2);
    });

    it('parsePersistedChoices le escolhas persistidas', () => {
        const choices = parsePersistedChoices({
            oni_atr_escolha_nvl3: 'vit',
            oni_atr_escolha_nvl4: 'for',
            oni_atr_escolha_nvl6: 'vit',
            oni_atr_escolha_nvl8: 'dex',
            oni_atr_escolha_nvl11: 'fdv',
            oni_atr_escolha_nvl12: 'int+sab',
        });
        assert.equal(choices.vit, 2);
        assert.equal(choices.for, 1);
        assert.equal(choices.dex, 1);
        assert.equal(choices.fdv, 1);
        assert.equal(choices.int, 1);
        assert.equal(choices.sab, 1);
    });

    it('Actor Oni com chaves Slayer herdadas continua resolvendo atributos Oni', () => {
        const resolved = resolveOniAttributes({
            baseAttributes: { vit: 5, dex: 3, for: 4, car: 1, fdv: 3, int: 2, sab: 2 },
            originId: 'exterior_corrompido',
            level: 5,
            temporaryBonuses: { metal_slayer_pdr_bonus: 999, marca_temp_for: 999 },
        });
        assert.equal(resolved.for, 4);
        assert.equal(resolved.vit, 6);
        assert.equal(resolved.fdv, 3);
    });
});
