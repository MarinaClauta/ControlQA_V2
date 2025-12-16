// =================================================================
// FERRAMENTAS DE DESENVOLVIMENTO
// =================================================================

/**
 * Ferramentas úteis para desenvolvimento e debugging
 */

/**
 * Inspeciona estado da aplicação
 * @returns {Object} Estado da aplicação
 */
export const inspectAppState = () => {
    return {
        user: window.currentUser || null,
        appState: window.appState || null,
        estado: window.estado || [],
        services: {
            firestore: !!window.firestoreService,
            auth: !!window.authService,
            sprint: !!window.sprintService,
            sharing: !!window.sharingService
        },
        config: {
            debug: localStorage.getItem('controlqa_debug') === 'true',
            logLevel: localStorage.getItem('controlqa_log_level') || 'info',
            analytics: localStorage.getItem('controlqa_analytics') !== 'false',
            locale: localStorage.getItem('controlqa_locale') || 'pt-BR'
        },
        performance: {
            memory: performance.memory ? {
                used: formatBytes(performance.memory.usedJSHeapSize),
                total: formatBytes(performance.memory.totalJSHeapSize),
                limit: formatBytes(performance.memory.jsHeapSizeLimit)
            } : null,
            timing: performance.timing ? {
                domContentLoaded: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart,
                loadComplete: performance.timing.loadEventEnd - performance.timing.navigationStart
            } : null
        }
    };
};

/**
 * Formata bytes para formato legível
 * @param {number} bytes - Bytes
 * @returns {string} Formato legível
 */
const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Limpa cache e storage
 */
export const clearAllCache = () => {
    // Limpa cache de módulos
    if (window.moduleCache) {
        window.moduleCache.clear();
    }
    
    // Limpa localStorage (apenas chaves do app)
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
        if (key.startsWith('controlqa_')) {
            localStorage.removeItem(key);
        }
    });
    
    // Limpa sessionStorage
    sessionStorage.clear();
    
    console.log('✅ Cache e storage limpos');
};

/**
 * Exporta dados da aplicação para debug
 */
export const exportAppData = () => {
    const data = {
        timestamp: new Date().toISOString(),
        state: inspectAppState(),
        localStorage: {},
        sessionStorage: {}
    };
    
    // Exporta localStorage
    Object.keys(localStorage).forEach(key => {
        if (key.startsWith('controlqa_')) {
            try {
                data.localStorage[key] = JSON.parse(localStorage.getItem(key));
            } catch {
                data.localStorage[key] = localStorage.getItem(key);
            }
        }
    });
    
    // Exporta sessionStorage
    Object.keys(sessionStorage).forEach(key => {
        try {
            data.sessionStorage[key] = JSON.parse(sessionStorage.getItem(key));
        } catch {
            data.sessionStorage[key] = sessionStorage.getItem(key);
        }
    });
    
    // Download
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `app-data-${new Date().toISOString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    console.log('✅ Dados exportados');
};

/**
 * Monitora performance de funções
 */
export class PerformanceMonitor {
    constructor() {
        this.metrics = [];
    }
    
    /**
     * Monitora execução de função
     * @param {string} name - Nome da função
     * @param {Function} fn - Função a monitorar
     * @returns {Promise<*>} Resultado da função
     */
    async monitor(name, fn) {
        const start = performance.now();
        const startMemory = performance.memory?.usedJSHeapSize || 0;
        
        try {
            const result = await fn();
            const duration = performance.now() - start;
            const endMemory = performance.memory?.usedJSHeapSize || 0;
            const memoryDelta = endMemory - startMemory;
            
            this.metrics.push({
                name,
                duration,
                memoryDelta: formatBytes(memoryDelta),
                timestamp: new Date().toISOString(),
                success: true
            });
            
            return result;
        } catch (error) {
            const duration = performance.now() - start;
            this.metrics.push({
                name,
                duration,
                timestamp: new Date().toISOString(),
                success: false,
                error: error.message
            });
            throw error;
        }
    }
    
    /**
     * Obtém métricas
     * @returns {Array} Métricas
     */
    getMetrics() {
        return [...this.metrics];
    }
    
    /**
     * Obtém estatísticas
     * @returns {Object} Estatísticas
     */
    getStats() {
        if (this.metrics.length === 0) {
            return null;
        }
        
        const durations = this.metrics.map(m => m.duration);
        const successful = this.metrics.filter(m => m.success).length;
        
        return {
            total: this.metrics.length,
            successful,
            failed: this.metrics.length - successful,
            avgDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
            minDuration: Math.min(...durations),
            maxDuration: Math.max(...durations)
        };
    }
    
    /**
     * Limpa métricas
     */
    clear() {
        this.metrics = [];
    }
    
    /**
     * Exporta métricas
     */
    export() {
        const data = {
            metrics: this.metrics,
            stats: this.getStats(),
            timestamp: new Date().toISOString()
        };
        
        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `performance-metrics-${new Date().toISOString()}.json`;
        link.click();
        URL.revokeObjectURL(url);
    }
}

// Instância singleton
export const performanceMonitor = new PerformanceMonitor();

/**
 * Habilita modo debug
 */
export const enableDebugMode = () => {
    localStorage.setItem('controlqa_debug', 'true');
    localStorage.setItem('controlqa_log_level', 'debug');
    console.log('🐛 Modo debug habilitado');
    console.log('Use window.inspectAppState() para inspecionar estado');
    console.log('Use window.clearAllCache() para limpar cache');
    console.log('Use window.exportAppData() para exportar dados');
};

/**
 * Desabilita modo debug
 */
export const disableDebugMode = () => {
    localStorage.setItem('controlqa_debug', 'false');
    localStorage.setItem('controlqa_log_level', 'info');
    console.log('✅ Modo debug desabilitado');
};

/**
 * Disponibiliza ferramentas globalmente em modo debug
 */
if (typeof window !== 'undefined') {
    if (localStorage.getItem('controlqa_debug') === 'true') {
        window.inspectAppState = inspectAppState;
        window.clearAllCache = clearAllCache;
        window.exportAppData = exportAppData;
        window.performanceMonitor = performanceMonitor;
        window.enableDebugMode = enableDebugMode;
        window.disableDebugMode = disableDebugMode;
        
        console.log('🛠️ Ferramentas de desenvolvimento disponíveis');
        console.log('Use window.inspectAppState() para inspecionar estado');
    }
}

