import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeNormalWeaponProps } from '../scripts/weapon-catalog-normalization.mjs';
import { markdownToFoundryHtml } from './compendium-catalog-utils.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = path.join(root, 'catalogs', 'slayer-weapons.json');
const outputDirectory = path.join(root, 'build', 'compendium', 'armas-slayer');
const catalog = JSON.parse(await readFile(catalogPath, 'utf8'));
if (catalog.format !== 1 || !Array.isArray(catalog.documents))
    throw new Error('Catálogo mecânico de armas Slayer inválido.');
const templatePath = path.join(root, 'src', 'templates', 'items', 'slayer-weapon-template.json');
const weaponTemplate = JSON.parse(await readFile(templatePath, 'utf8'));
weaponTemplate._key = `!items!${weaponTemplate._id}`;
const genericTemplatePath = path.join(
    root,
    'src',
    'templates',
    'items',
    'generic-item-template.json'
);
const genericTemplate = JSON.parse(await readFile(genericTemplatePath, 'utf8'));
genericTemplate._key = `!items!${genericTemplate._id}`;
const BASIC_FOLDER_ID = '02e48b1127bca24a';

function cleanWeaponText(value = '') {
    return String(value ?? '')
        .replace(/<[^>]+>/gu, ' ')
        .replace(/^#{1,6}\s*/gmu, '')
        .replace(/[*_`>]/gu, '')
        .replace(/\s+/gu, ' ')
        .trim();
}

function weaponAbilitySummary(props = {}) {
    const direct = cleanWeaponText(props.arma_regra_completa);
    if (direct) return direct.slice(0, 220);
    const parts = [];
    const special = props.arma_propriedade_especial;
    if (special?.nome) parts.push(String(special.nome));
    const basal = props.arma_habilidades_basais_despertar;
    if (basal && typeof basal === 'object') {
        for (const ability of Object.values(basal)) {
            if (ability?.nome) parts.push(String(ability.nome));
        }
    }
    const ranks = props.arma_efeitos_por_rank;
    if (ranks && typeof ranks === 'object') {
        for (const [rank, effect] of Object.entries(ranks)) {
            if (effect?.nome) parts.push(`${rank}: ${effect.nome}`);
        }
    }
    return [...new Set(parts)].join(' • ').slice(0, 220);
}

const sourceDocuments = catalog.documents.filter((document) => {
    // 2026-12-24: limpeza homebrew — armas especiais (crossover) saíram do catálogo.
    if (String(document._key ?? '').startsWith('!folders!')) return document._id === BASIC_FOLDER_ID;
    if (document.type === '_equippableItemTemplate') return document._id === weaponTemplate._id;
    if (document.type === 'equippableItem') return document.system?.props?.arma_categoria !== 'especial';
    return false;
});
const documents = [...sourceDocuments].map((document) => {
    if (document.type === '_equippableItemTemplate' && document._id === weaponTemplate._id)
        return weaponTemplate;
    if (document.type !== 'equippableItem') return document;
    const props = normalizeNormalWeaponProps(document.system?.props ?? {});
    const profiles = Array.isArray(props.arma_perfis_ataque) ? props.arma_perfis_ataque : [];
    return {
        ...document,
        system: {
            ...document.system,
            props: {
                ...props,
                descricao: markdownToFoundryHtml(props.descricao ?? ''),
                arma_regra_completa: markdownToFoundryHtml(props.arma_regra_completa ?? ''),
                arma_formulas_por_rank: {},
                arma_formulas_por_rank_json: '{}',
                arma_dano_por_rank_json: JSON.stringify(props.arma_dano_por_rank ?? {}),
                arma_dado_evolutivo_por_rank_json: JSON.stringify(
                    props.arma_dado_evolutivo_por_rank ?? {}
                ),
                arma_habilidade_resumo: weaponAbilitySummary(props),
                arma_perfis_ataque_json: JSON.stringify(profiles),
                arma_mecanicas_json: JSON.stringify(props.arma_mecanicas ?? []),
                arma_dano_atributo_json: JSON.stringify(props.arma_dano_atributo ?? []),
                arma_tipos_dano_json: JSON.stringify(props.arma_tipos_dano ?? []),
                arma_atributo_acerto_json: JSON.stringify(props.arma_atributo_acerto ?? []),
                // O CSB 6 espera texto nos textFields. Arrays aqui viravam
                // "[object Object]" durante o prepareData e quebravam o Actor.
                arma_dano_atributo: (Array.isArray(props.arma_dano_atributo)
                    ? props.arma_dano_atributo
                    : []
                ).join(' ou '),
                arma_tipos_dano: (Array.isArray(props.arma_tipos_dano)
                    ? props.arma_tipos_dano
                    : []
                ).join(', '),
                arma_perfis_resumo: profiles
                    .map((profile) => profile.formula_texto || profile.nome)
                    .filter(Boolean)
                    .join('\n'),
                arma_tipos_dano_resumo: (Array.isArray(props.arma_tipos_dano)
                    ? props.arma_tipos_dano
                    : []
                ).join(', '),
                arma_atributos_resumo: (Array.isArray(props.arma_dano_atributo)
                    ? props.arma_dano_atributo
                    : []
                ).join(' ou '),
                arma_rank_d_formula: '',
                arma_rank_c_formula: '',
                arma_rank_b_formula: '',
                arma_rank_a_formula: '',
                arma_rank_s_formula: '',
                arma_rank_ss_formula: '',
            },
        },
    };
});
const packDocuments = [
    ...documents.filter((document) => document._id !== genericTemplate._id),
    genericTemplate,
];

await mkdir(outputDirectory, {
    recursive: true,
});
const outputFiles = packDocuments.map((document, index) => {
    const id = document._id ?? `document-${index}`;
    return `${String(index).padStart(3, '0')}-${id}.json`;
});
await Promise.all(
    packDocuments.map((document, index) =>
        writeFile(
            path.join(outputDirectory, outputFiles[index]),
            `${JSON.stringify(document, null, 2)}\n`
        )
    )
);
const expectedFiles = new Set(outputFiles);
await Promise.all(
    (await readdir(outputDirectory))
        .filter((file) => file.endsWith('.json') && !expectedFiles.has(file))
        .map((file) =>
            rm(path.join(outputDirectory, file), {
                force: true,
            })
        )
);
const itemCount = packDocuments.filter(
    (document) => document._key?.startsWith('!items!') && !String(document.type).startsWith('_')
).length;
console.info(`Preparados ${itemCount} Items de armas Slayer no Compêndio.`);
