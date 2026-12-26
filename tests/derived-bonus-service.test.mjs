import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
setupFoundryMocks();

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    derivedBonusSummary,
    derivedChannelForTest,
    resolveSlayerDerivedBonuses,
} from '../scripts/derived-bonus-service.mjs';

describe('derived-bonus-service (Vanilla estrito)', () => {
    it('resolve Habilidade e Metal Vanilla com contexto explícito', () => {
        const tato = resolveSlayerDerivedBonuses(
            { na_vanilla_ability: 'hab_escolhida_tato', nvl_pj: 'nvl_6' },
            { surpriseDefense: true, channel: 'esquiva' }
        );
        assert.equal(tato.channels.esquiva.total, 1);

        const preto = resolveSlayerDerivedBonuses(
            { na_vanilla_metal: 'metal_preto', na_vanilla_origin: 'origem_descendente' },
            { defenseAgainstAttack: true }
        );
        assert.equal(preto.channels.bloqueio.total, 1);
        assert.equal(preto.channels.pdrMaximo.total, 1);
    });

    it('ignora chaves legadas homebrew de metal e habilidade', () => {
        const red = resolveSlayerDerivedBonuses({ metal_escolhido: 'metal_vermelha' });
        const purple = resolveSlayerDerivedBonuses({ metal_escolhido: 'metal_roxa' });
        assert.equal(red.channels.danoFixo.total, 0);
        assert.equal(purple.typedDamage.length, 0);
    });

    it('anexa contribuição temporária sem persistir total', () => {
        const result = resolveSlayerDerivedBonuses(
            { bonus_acerto_slayer: 1 },
            {
                runtimeSources: [
                    { channel: 'acerto', value: 2, label: 'Forma', origin: 'Respiração' },
                ],
            }
        );
        assert.equal(result.channels.acerto.total, 3);
        assert.equal(result.channels.acerto.sources.length, 2);
    });

    it('mapeia testes e gera resumo compacto', () => {
        const result = resolveSlayerDerivedBonuses({
            bonus_acerto_slayer: 1,
            bonus_bloqueio_slayer: 4,
        });
        assert.equal(derivedChannelForTest('Percepção Auditiva'), 'percepcaoAuditiva');
        assert.equal(derivedChannelForTest('Esquiva'), 'esquiva');
        assert.match(derivedBonusSummary(result), /Acerto \+1/);
        assert.match(derivedBonusSummary(result), /Bloqueio \+4/);
    });
});
