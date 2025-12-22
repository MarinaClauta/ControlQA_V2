// =================================================================
// MÓDULO: LAZY LOADER - Code Splitting
// =================================================================

/**
 * Cache de módulos carregados para evitar recarregamentos
 */
const moduleCache = new Map();

/**
 * Carrega um módulo dinamicamente (lazy loading)
 * @param {string} modulePath - Caminho do módulo a ser carregado
 * @returns {Promise<Object>} Módulo carregado
 */
export const loadModule = async (modulePath) => {
    // Verifica se o módulo já está em cache
    if (moduleCache.has(modulePath)) {
        return moduleCache.get(modulePath);
    }
    
    try {
        // Carrega o módulo dinamicamente
        const module = await import(modulePath);
        
        // Armazena no cache
        moduleCache.set(modulePath, module);
        
        return module;
    } catch (error) {
        console.error(`Erro ao carregar módulo ${modulePath}:`, error);
        throw error;
    }
};

/**
 * Carrega múltiplos módulos em paralelo
 * @param {string[]} modulePaths - Array de caminhos de módulos
 * @returns {Promise<Object[]>} Array de módulos carregados
 */
export const loadModules = async (modulePaths) => {
    const promises = modulePaths.map(path => loadModule(path));
    return Promise.all(promises);
};

/**
 * Limpa o cache de módulos (útil para testes ou desenvolvimento)
 */
export const clearModuleCache = () => {
    moduleCache.clear();
};

/**
 * Verifica se um módulo já foi carregado
 * @param {string} modulePath - Caminho do módulo
 * @returns {boolean}
 */
export const isModuleLoaded = (modulePath) => {
    return moduleCache.has(modulePath);
};

