import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildDamageFlavor, damageTypeLabel, splitAmongTargets } from '../scripts/damage-service.mjs';

describe('chat de dano', () => {
    it('dá uma cor por tipo de dano, com fallback para tipo desconhecido', () => {
        assert.match(damageTypeLabel('fogo'), /color:#ff7a2f/);
        assert.match(damageTypeLabel('fogo'), /fogo/i);
        assert.match(damageTypeLabel('cortante'), /color:#ff5b6e/);
        assert.match(damageTypeLabel('concussao'), /color:#d9d24a/);
        assert.match(damageTypeLabel('desconhecido'), /color:#d9c7a3/);
    });

    it('nomes da habilidade, componentes, alvos e motivos são texto no chat', () => {
        const flavor = buildDamageFlavor({
            nome: '<IMG src=x onerror=alert(1)>', critical: false, pdrGasto: 0,
            reasons: ['<SvG onload=alert(1)>'],
            components: [{ label: '<ScRiPt>alert(1)</sCrIpT >', types: ['cortante'], subtotal: 7 }],
            finalDamage: 7,
            appliedTargets: [{ name: '<B >Alvo</b >', amount: 7, wound: 0 }],
        });
        for (const [raw, escaped] of [
            ['<IMG src=x onerror=alert(1)>', '&lt;IMG src=x onerror=alert(1)&gt;'],
            ['<SvG onload=alert(1)>', '&lt;SvG onload=alert(1)&gt;'],
            ['<ScRiPt>alert(1)</sCrIpT >', '&lt;ScRiPt&gt;alert(1)&lt;/sCrIpT &gt;'],
            ['<B >Alvo</b >', '&lt;B &gt;Alvo&lt;/b &gt;'],
        ]) {
            assert.ok(!flavor.includes(raw), `tag sem escape: ${raw}`);
            assert.ok(flavor.includes(escaped), `texto preservado: ${escaped}`);
        }
    });

    it('critério crítico sobrepõe o resultado com banner grande', () => {
        const flavor = buildDamageFlavor({
            nome: 'Tigre Ardente',
            critical: true,
            pdrGasto: 3,
            reasons: [],
            components: [{ label: 'Tigre Ardente', types: ['fogo'], subtotal: 22 }],
            finalDamage: 22,
        });
        assert.match(flavor, /⚔ CRÍTICO ⚔/);
        assert.match(flavor, /font-size:22px/);
        assert.match(flavor, /font-size:18px/);
        assert.match(flavor, /color:#ff7a2f/);
        assert.match(flavor, /Total: 22/);
    });

    it('divide o dano igualmente entre alvos e dá a sobra aos primeiros', () => {
        assert.deepEqual([0, 1, 2].map((i) => splitAmongTargets(10, 3, i)), [4, 3, 3]);
        assert.deepEqual([0, 1].map((i) => splitAmongTargets(7, 2, i)), [4, 3]);
        assert.equal(splitAmongTargets(20, 1, 0), 20);
        assert.equal(splitAmongTargets(-5, 2, 0), 0);
    });

    it('uma linha por entrada, com os tipos coloridos e sem rachar o valor por tipo', () => {
        const flavor = buildDamageFlavor({
            nome: 'Golpe misto', critical: false, pdrGasto: 0, reasons: [],
            components: [{ label: 'Golpe misto', types: ['cortante', 'fogo'], subtotal: 9 }],
            finalDamage: 9,
        });
        assert.match(flavor, /color:#ff5b6e[^>]*>Cortante<\/span> · <span[^>]*color:#ff7a2f[^>]*>Fogo<\/span>: <strong>9<\/strong>/);
        assert.doesNotMatch(flavor, /<strong>5<\/strong>|<strong>4<\/strong>/, 'sem divisão 5/4 do mesmo dano');
        assert.match(flavor, /class="na-damage-chat"/);
        assert.match(flavor, /Sem alvo marcado: nenhuma ficha foi atualizada\./);
    });

    it('agrupa o chat por respiração com a cor da respiração', () => {
        const flavor = buildDamageFlavor({
            nome: 'Tigre Ardente', breathing: 'Chamas', critical: false, pdrGasto: 3, reasons: [],
            components: [{ label: 'Tigre Ardente', types: ['fogo'], subtotal: 22 }], finalDamage: 22,
        });
        assert.match(flavor, /color:#ff7a2f[^>]*>Chamas<\/div>/);
        assert.match(flavor, /<strong>Tigre Ardente<\/strong>/);
    });

    it('separa a Ferida da Marca do Caçador do Total de PDV', () => {
        const flavor = buildDamageFlavor({
            nome: 'Kim', critical: false, pdrGasto: 0, reasons: [],
            components: [
                { label: 'Ataque', types: ['cortante'], subtotal: 11 },
                { label: 'Marca do Caçador', types: ['ferida'], subtotal: 40 },
                { label: 'Ataque Dilacerador', types: ['cortante'], subtotal: 4 },
            ],
            finalDamage: 55,
        });
        assert.match(flavor, /<strong>Total: 15<\/strong>/);
        assert.match(flavor, /Ferida: <strong>40<\/strong>/);
    });

    it('sem crítico mantém o resultado discreto', () => {
        const flavor = buildDamageFlavor({
            nome: 'Ataque', critical: false, pdrGasto: 0, reasons: [],
            components: [{ label: 'Ataque', types: ['cortante'], subtotal: 8 }], finalDamage: 8,
        });
        assert.doesNotMatch(flavor, /CRÍTICO/);
        assert.doesNotMatch(flavor, /font-size:22px/);
        assert.match(flavor, /color:#ff5b6e/);
    });
});
