import rulesVanilla from '../../catalogs/rules-vanilla.json' with { type: 'json' };

// 2026-12-24: limpeza homebrew — as 12 origens Slayer do catálogo próprio saíram;
// as 7 oficiais (p.9) vivem em catalogs/rules-vanilla.json (`slayerOrigin`).
const SLayerOriginCatalog = rulesVanilla.slayerOrigin ?? {};

function origin(key) {
    const definition = SLayerOriginCatalog[String(key ?? '')];
    if (!definition) throw new RangeError(`Origem Slayer desconhecida: ${String(key ?? '')}`);
    return definition;
}

export function slayerOriginContract(key) {
    return structuredClone(origin(key));
}

export function originUnlocksAtLevel(_key, _rawLevel) {
    // As origens oficiais não têm habilidades mecânicas; N1/N6 são efeitos em texto.
    return [];
}

export function allSlayerOriginKeys() {
    return Object.keys(SLayerOriginCatalog);
}

export function validateOriginContract(key) {
    const definition = origin(key);
    return {
        valid:
            Number.isFinite(definition.pdvBase) &&
            Number.isFinite(definition.pdrBase) &&
            Array.isArray(definition.roll),
        roll: definition.roll ?? [],
    };
}
