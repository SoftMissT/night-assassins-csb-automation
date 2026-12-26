import assert from 'node:assert/strict';
import test from 'node:test';
import { setupFoundryMocks } from './fixtures/foundry-mock.mjs';
import { resolveSlayerDerivedBonuses } from '../scripts/derived-bonus-service.mjs';

function pdrSources(level) {
    const props = { resp_slayer_display: 'resp_slayer_raposa', nvl_respiracao_num: level };
    return resolveSlayerDerivedBonuses(props).channels.pdrMaximo.sources
        .filter(source => source.label === 'Olhos Escarlate').length;
}

test('Olhos Escarlate dá +1 PDR máximo só no Nível 1 de Respiração (livro p. 65)', () => {
    setupFoundryMocks();
    assert.equal(pdrSources(1), 1);
    for (const level of [2, 3, 4]) assert.equal(pdrSources(level), 0, `nível ${level}`);
});
