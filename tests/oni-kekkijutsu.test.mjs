import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    KEKKIJUTSU_IDS,
    KEKKIJUTSU_ACTION_TYPES,
    getKekkijutsu,
    isKekkijutsuItem,
    normalizeKekkijutsu,
    validateKekkijutsuUse,
    buildKekkijutsuAttack,
    buildKekkijutsuUsePatch,
    buildKekkijutsuPdkPatch,
    resetKekkijutsuTurnState,
    resetKekkijutsuSceneState,
    kekkijutsuPotenciacao,
} from '../scripts/oni/kekkijutsu-service.mjs';

const sampleTech = (overrides = {}) =>
    normalizeKekkijutsu({
        name: 'Expiração da Cinza',
        system: {
            props: {
                kekki_id: 'kekki_teste_cinza',
                kekki_nome: 'Expiração da Cinza',
                kekki_nivel_desbloqueio: 3,
                kekki_acao: 'ataque',
                kekki_pdk_custo: 5,
                kekki_dmg_dice: '2d6',
                kekki_dmg_type: 'fogo',
                kekki_teste_tipo: 'vit',
                kekki_limite: '1x/turno',
                ...overrides,
            },
        },
    });

describe('kekkijutsu sem catálogo homebrew (motor oficial por props do Item)', () => {
    it('não publica técnicas prontas homebrew', () => {
        assert.deepEqual(KEKKIJUTSU_IDS, []);
        assert.equal(getKekkijutsu('kekki_coro_perdidos'), null);
    });

    it('suporta os 6 tipos de ação consumíveis oficiais', () => {
        assert.equal(KEKKIJUTSU_ACTION_TYPES.length, 6);
        for (const action of ['ataque', 'especial', 'movimento', 'reacao', 'completa', 'unica'])
            assert.ok(KEKKIJUTSU_ACTION_TYPES.includes(action));
    });

    it('isKekkijutsuItem detecta por template e props', () => {
        assert.equal(isKekkijutsuItem({ system: { template: 'NAKekkijutsuTpl001' } }), true);
        assert.equal(isKekkijutsuItem({ system: { props: { kekki_id: 'kekki_test' } } }), true);
        assert.equal(isKekkijutsuItem({ system: { props: {} } }), false);
    });

    it('normaliza técnica a partir das props do próprio Item', () => {
        const t = sampleTech();
        assert.equal(t.id, 'kekki_teste_cinza');
        assert.equal(t.name, 'Expiração da Cinza');
        assert.equal(t.action, 'ataque');
        assert.equal(t.pdkCost, 5);
        assert.deepEqual(t.damage, [{ dice: '2d6', type: 'fogo' }]);
    });
});

describe('kekkijutsu validate', () => {
    it('valida uso com nivel e PDK suficientes', () => {
        const result = validateKekkijutsuUse(
            { system: { props: { nvl_num: 5, pdk_oni_atual_num: 10 } } },
            sampleTech()
        );
        assert.equal(result.ok, true);
        assert.equal(result.errors.length, 0);
    });

    it('rejeita nivel insuficiente', () => {
        const result = validateKekkijutsuUse(
            { system: { props: { nvl_num: 2, pdk_oni_atual_num: 20 } } },
            sampleTech({ kekki_nivel_desbloqueio: 8 })
        );
        assert.equal(result.ok, false);
        assert.ok(result.errors.some((e) => e.includes('Nível insuficiente')));
    });

    it('rejeita PDK insuficiente', () => {
        const result = validateKekkijutsuUse(
            { system: { props: { nvl_num: 5, pdk_oni_atual_num: 2 } } },
            sampleTech({ kekki_pdk_custo: 6 })
        );
        assert.equal(result.ok, false);
        assert.ok(result.errors.some((e) => e.includes('PDK insuficiente')));
    });

    it('rejeita se ja usado no turno', () => {
        const result = validateKekkijutsuUse(
            {
                system: {
                    props: {
                        nvl_num: 5,
                        pdk_oni_atual_num: 10,
                        kekki_uso_kekki_teste_cinza_turno: true,
                    },
                },
            },
            sampleTech()
        );
        assert.equal(result.ok, false);
        assert.ok(result.errors.some((e) => e.includes('já usado')));
    });

    it('rejeita uso de cena se ja usado', () => {
        const tech = sampleTech({ kekki_id: 'kekki_cena', kekki_limite: '1x/cena' });
        const result = validateKekkijutsuUse(
            {
                system: {
                    props: {
                        nvl_num: 9,
                        pdk_oni_atual_num: 20,
                        kekki_uso_kekki_cena_cena: true,
                    },
                },
            },
            tech
        );
        assert.equal(result.ok, false);
        assert.ok(result.errors.some((e) => e.includes('cena/combate')));
    });
});

describe('kekkijutsu attack builder', () => {
    it('buildKekkijutsuAttack monta acerto com dano', () => {
        const attack = buildKekkijutsuAttack(sampleTech(), { vit: 5 });
        assert.equal(attack.techniqueName, 'Expiração da Cinza');
        assert.equal(attack.action, 'ataque');
        assert.equal(attack.pdkCost, 5);
        assert.equal(attack.damage.length, 1);
        assert.equal(attack.damage[0].types[0], 'fogo');
        assert.equal(attack.testType, 'vit');
        assert.ok(attack.attributeTerms.length > 0);
    });

    it('buildKekkijutsuAttack sem dano tem damage vazio', () => {
        const attack = buildKekkijutsuAttack(
            sampleTech({ kekki_dmg_dice: '', kekki_teste_tipo: 'none' }),
            {}
        );
        assert.equal(attack.damage.length, 0);
        assert.equal(attack.testType, 'none');
        assert.equal(attack.attributeTerms.length, 0);
    });
});

describe('kekkijutsu estado e resets', () => {
    it('buildKekkijutsuUsePatch marca uso no turno', () => {
        const patch = buildKekkijutsuUsePatch(sampleTech());
        assert.equal(patch['system.props.kekki_uso_kekki_teste_cinza_turno'], true);
    });

    it('buildKekkijutsuUsePatch marca uso de cena para limites 1x/cena', () => {
        const patch = buildKekkijutsuUsePatch(sampleTech({ kekki_id: 'kekki_cena', kekki_limite: '1x/cena' }));
        assert.equal(patch['system.props.kekki_uso_kekki_cena_cena'], true);
    });

    it('buildKekkijutsuPdkPatch soma ao gasto acumulado', () => {
        assert.equal(buildKekkijutsuPdkPatch(3, 5)['system.props.pdk_oni_gasto_valor'], 8);
    });

    it('resetKekkijutsuTurnState limpa usos de turno', () => {
        assert.equal(
            resetKekkijutsuTurnState({ kekki_uso_kekki_test_turno: true })['system.props.kekki_uso_kekki_test_turno'],
            false
        );
    });

    it('resetKekkijutsuSceneState limpa usos de cena/combate', () => {
        const patch = resetKekkijutsuSceneState({
            kekki_uso_kekki_test_cena: true,
            kekki_uso_kekki_test_combate: true,
        });
        assert.equal(patch['system.props.kekki_uso_kekki_test_cena'], false);
        assert.equal(patch['system.props.kekki_uso_kekki_test_combate'], false);
    });
});

describe('kekkijutsu potenciacao', () => {
    it('tecnica sem potenciacao retorna null', () => {
        assert.equal(kekkijutsuPotenciacao(sampleTech(), 4), null);
    });
});
