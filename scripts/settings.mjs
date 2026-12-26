import { MODULE_ID } from './constants.mjs';

export const SETTINGS = Object.freeze({
    enableSheetAutomation: 'enableSheetAutomation',
    enableDamageRelay: 'enableDamageRelay',
    enableLifeDeathEngine: 'enableLifeDeathEngine',
    rulesSelection: 'rulesSelection',
    dualBreathingVariations: 'dualBreathingVariations',
    rulesProfile: 'rulesProfile',
    criticalFloor: 'stoneCriticalFloor',
    stoneCriticalFloor: 'stoneCriticalFloor',
    templateSyncVersion: 'templateSyncVersion',
});

export function registerSettings() {
    // Última versão do módulo cujos templates o GM já levou (ou recusou levar) ao mundo.
    game.settings.register(MODULE_ID, SETTINGS.templateSyncVersion, {
        scope: 'world',
        config: false,
        type: String,
        default: '',
    });

    // Chave legada, registrada mas oculta: mundos antigos ainda a guardam.
    game.settings.register(MODULE_ID, SETTINGS.rulesProfile, {
        name: 'Versão das regras (legado)',
        hint: 'Legado: o módulo agora usa apenas as regras Vanilla dos livros oficiais.',
        scope: 'world',
        config: false,
        type: String,
        choices: { vanilla: 'Vanilla · livros oficiais', homebrew: 'Homebrew · regras da mesa' },
        default: 'vanilla',
        requiresReload: true,
    });

    game.settings.register(MODULE_ID, SETTINGS.enableSheetAutomation, {
        name: 'Ativar automação da ficha',
        hint: 'Aplica as automações de atributos e progressão nas fichas.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
        requiresReload: true,
    });

    game.settings.register(MODULE_ID, SETTINGS.enableDamageRelay, {
        name: 'Ativar relay de dano do GM',
        hint: 'Permite solicitar ao GM a aplicação de dano em inimigos.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
        requiresReload: true,
    });

    game.settings.register(MODULE_ID, SETTINGS.enableLifeDeathEngine, {
        name: 'Ativar motor de Vida e Morte',
        hint: 'Monitora PDV, feridas, cura e estado de Vida e Morte.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
        requiresReload: true,
    });

    game.settings.register(MODULE_ID, SETTINGS.criticalFloor, {
        name: 'Limite mundial mínimo do crítico',
        hint: 'Menor resultado natural permitido para o crítico de uma arma.',
        scope: 'world',
        config: true,
        type: Number,
        default: 1,
        range: { min: 1, max: 20, step: 1 },
        requiresReload: false,
    });

    game.settings.register(MODULE_ID, SETTINGS.dualBreathingVariations, {
        scope: 'world',
        config: false,
        type: Object,
        default: {},
    });
}
