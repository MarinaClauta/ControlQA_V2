/**
 * Sistema de code splitting e pré-carregamento de módulos
 */

const preloadedModules = new Set();
const moduleCache = new Map();

/**
 * Pré-carrega módulos críticos
 */
export async function preloadCriticalModules() {
    const criticalModules = [
        // Módulos de autenticação
        () => import('./auth/index.js'),
        // Módulos de UI
        () => import('./ui/index.js'),
        // Módulos de sprints
        () => import('./sprints/index.js'),
        // Módulos de tarefas
        () => import('./tasks/index.js'),
        // Módulos de cenários
        () => import('./scenarios/index.js')
    ];
    
    try {
        await Promise.all(criticalModules.map(loader => {
            return loader().catch(error => {
                console.warn('Failed to preload module:', error);
                return null;
            });
        }));
        
        if (localStorage.getItem('controlqa_debug') === 'true') {
            console.log('✅ Módulos críticos pré-carregados');
        }
    } catch (error) {
        console.warn('⚠️ Erro ao pré-carregar módulos críticos:', error);
    }
}

/**
 * Carrega um módulo dinamicamente
 * @param {string} modulePath - Caminho do módulo
 * @returns {Promise<Object>} Módulo carregado
 */
export async function loadModule(modulePath) {
    // Verifica cache
    if (moduleCache.has(modulePath)) {
        return moduleCache.get(modulePath);
    }
    
    try {
        const module = await import(modulePath);
        moduleCache.set(modulePath, module);
        return module;
    } catch (error) {
        console.error(`Erro ao carregar módulo ${modulePath}:`, error);
        throw error;
    }
}

/**
 * Pré-carrega um módulo específico
 * @param {string} modulePath - Caminho do módulo
 */
export async function preloadModule(modulePath) {
    if (preloadedModules.has(modulePath)) {
        return;
    }
    
    try {
        await loadModule(modulePath);
        preloadedModules.add(modulePath);
    } catch (error) {
        console.warn(`Erro ao pré-carregar módulo ${modulePath}:`, error);
    }
}

/**
 * Carrega módulos de forma lazy quando necessário
 * @param {string} modulePath - Caminho do módulo
 * @param {Function} loader - Função que retorna o módulo
 * @returns {Promise<Object>} Módulo carregado
 */
export async function lazyLoadModule(modulePath, loader) {
    if (moduleCache.has(modulePath)) {
        return moduleCache.get(modulePath);
    }
    
    try {
        const module = await loader();
        moduleCache.set(modulePath, module);
        return module;
    } catch (error) {
        console.error(`Erro ao carregar módulo lazy ${modulePath}:`, error);
        throw error;
    }
}

/**
 * Limpa o cache de módulos
 */
export function clearModuleCache() {
    moduleCache.clear();
    preloadedModules.clear();
}

/**
 * Obtém estatísticas de módulos carregados
 */
export function getModuleStats() {
    return {
        preloaded: preloadedModules.size,
        cached: moduleCache.size,
        preloadedModules: Array.from(preloadedModules),
        cachedModules: Array.from(moduleCache.keys())
    };
}

