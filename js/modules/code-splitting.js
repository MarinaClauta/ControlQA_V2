// =================================================================
// MÓDULO: CODE SPLITTING - Carregamento sob demanda
// =================================================================

import { loadModule } from './lazy-loader.js';

/**
 * Carrega módulo de dashboard apenas quando necessário
 * @returns {Promise<Object>} Módulo de dashboard
 */
export const loadDashboardModule = async () => {
    return loadModule('./dashboard/index.js');
};

/**
 * Carrega módulo de documentos apenas quando necessário
 * @returns {Promise<Object>} Módulo de documentos
 */
export const loadDocumentsModule = async () => {
    return loadModule('./documents/index.js');
};

/**
 * Carrega módulo de cenários apenas quando necessário
 * @returns {Promise<Object>} Módulo de cenários
 */
export const loadScenariosModule = async () => {
    return loadModule('./scenarios/index.js');
};

/**
 * Carrega módulo de tarefas apenas quando necessário
 * @returns {Promise<Object>} Módulo de tarefas
 */
export const loadTasksModule = async () => {
    return loadModule('./tasks/index.js');
};

/**
 * Carrega módulo de sprints apenas quando necessário
 * @returns {Promise<Object>} Módulo de sprints
 */
export const loadSprintsModule = async () => {
    return loadModule('./sprints/index.js');
};

/**
 * Precarrega módulos críticos (executado após carregamento inicial)
 */
export const preloadCriticalModules = async () => {
    try {
        // Precarrega módulos que serão usados frequentemente
        await Promise.all([
            loadSprintsModule(),
            loadTasksModule()
        ]);
    } catch (error) {
        console.warn('Erro ao precarregar módulos críticos:', error);
        // Não bloqueia a aplicação se falhar
    }
};

