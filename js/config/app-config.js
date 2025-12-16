// =================================================================
// CONFIGURAÇÃO CENTRALIZADA DA APLICAÇÃO
// =================================================================

/**
 * Configuração padrão da aplicação
 */
const defaultConfig = {
    // Performance
    debounceDelay: 300,
    throttleLimit: 300,
    cacheTTL: 5 * 60 * 1000, // 5 minutos
    
    // UI
    toastDuration: {
        success: 3000,
        error: 5000,
        warning: 4000,
        info: 3000
    },
    
    // Validação
    validation: {
        minSprintTitleLength: 3,
        maxSprintTitleLength: 200,
        minTaskTitleLength: 1,
        maxTaskTitleLength: 200,
        maxTasksPerSprint: 1000,
        maxScenariosPerTask: 500
    },
    
    // Analytics
    analytics: {
        enabled: true,
        trackPageViews: true,
        trackErrors: true,
        trackPerformance: true
    },
    
    // Logging
    logging: {
        level: 'info', // debug, info, warn, error
        enableConsole: true,
        enableStorage: false,
        maxStorageLogs: 100
    },
    
    // Cache
    cache: {
        enabled: true,
        maxSize: 100,
        defaultTTL: 5 * 60 * 1000
    },
    
    // Rate Limiting
    rateLimiting: {
        enabled: true,
        maxRequests: 10,
        windowMs: 60000 // 1 minuto
    },
    
    // Acessibilidade
    accessibility: {
        announceChanges: true,
        keyboardNavigation: true,
        screenReaderSupport: true
    }
};

/**
 * Configuração da aplicação
 */
class AppConfig {
    constructor() {
        this.config = { ...defaultConfig };
        this.loadFromStorage();
    }
    
    /**
     * Carrega configuração do localStorage
     */
    loadFromStorage() {
        try {
            const stored = localStorage.getItem('controlqa_config');
            if (stored) {
                const parsed = JSON.parse(stored);
                this.config = { ...this.config, ...parsed };
            }
        } catch (error) {
            console.warn('Erro ao carregar configuração:', error);
        }
    }
    
    /**
     * Salva configuração no localStorage
     */
    saveToStorage() {
        try {
            localStorage.setItem('controlqa_config', JSON.stringify(this.config));
        } catch (error) {
            console.warn('Erro ao salvar configuração:', error);
        }
    }
    
    /**
     * Obtém valor de configuração
     * @param {string} path - Caminho da configuração (ex: 'toastDuration.success')
     * @param {*} defaultValue - Valor padrão
     * @returns {*} Valor da configuração
     */
    get(path, defaultValue = null) {
        const keys = path.split('.');
        let value = this.config;
        
        for (const key of keys) {
            if (value && typeof value === 'object' && key in value) {
                value = value[key];
            } else {
                return defaultValue;
            }
        }
        
        return value;
    }
    
    /**
     * Define valor de configuração
     * @param {string} path - Caminho da configuração
     * @param {*} value - Valor
     * @param {boolean} save - Se deve salvar no storage
     */
    set(path, value, save = true) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        let target = this.config;
        
        for (const key of keys) {
            if (!target[key] || typeof target[key] !== 'object') {
                target[key] = {};
            }
            target = target[key];
        }
        
        target[lastKey] = value;
        
        if (save) {
            this.saveToStorage();
        }
    }
    
    /**
     * Reseta configuração para padrão
     */
    reset() {
        this.config = { ...defaultConfig };
        this.saveToStorage();
    }
    
    /**
     * Obtém toda a configuração
     * @returns {Object} Configuração completa
     */
    getAll() {
        return { ...this.config };
    }
    
    /**
     * Atualiza múltiplas configurações
     * @param {Object} updates - Objeto com atualizações
     * @param {boolean} save - Se deve salvar no storage
     */
    update(updates, save = true) {
        this.config = { ...this.config, ...updates };
        if (save) {
            this.saveToStorage();
        }
    }
}

// Instância singleton
export const appConfig = new AppConfig();

/**
 * Helper para obter configuração
 * @param {string} path - Caminho
 * @param {*} defaultValue - Valor padrão
 * @returns {*} Valor
 */
export const getConfig = (path, defaultValue = null) => {
    return appConfig.get(path, defaultValue);
};

/**
 * Helper para definir configuração
 * @param {string} path - Caminho
 * @param {*} value - Valor
 */
export const setConfig = (path, value) => {
    appConfig.set(path, value);
};

