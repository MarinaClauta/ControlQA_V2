// =================================================================
// GERENCIADOR DE STORAGE (LocalStorage/SessionStorage)
// =================================================================

/**
 * Gerenciador de storage com fallback e validação
 */
class StorageManager {
    constructor(storageType = 'localStorage') {
        this.storage = storageType === 'sessionStorage' 
            ? window.sessionStorage 
            : window.localStorage;
        this.prefix = 'controlqa_';
    }
    
    /**
     * Verifica se storage está disponível
     * @returns {boolean}
     */
    isAvailable() {
        try {
            const test = '__storage_test__';
            this.storage.setItem(test, test);
            this.storage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }
    
    /**
     * Obtém valor do storage
     * @param {string} key - Chave
     * @param {*} defaultValue - Valor padrão
     * @returns {*} Valor ou defaultValue
     */
    get(key, defaultValue = null) {
        if (!this.isAvailable()) {
            return defaultValue;
        }
        
        try {
            const value = this.storage.getItem(this.prefix + key);
            if (value === null) {
                return defaultValue;
            }
            
            // Tenta fazer parse JSON
            try {
                return JSON.parse(value);
            } catch {
                return value;
            }
        } catch (error) {
            console.warn(`Erro ao ler do storage: ${key}`, error);
            return defaultValue;
        }
    }
    
    /**
     * Define valor no storage
     * @param {string} key - Chave
     * @param {*} value - Valor
     * @returns {boolean} true se sucesso
     */
    set(key, value) {
        if (!this.isAvailable()) {
            return false;
        }
        
        try {
            const serialized = typeof value === 'string' 
                ? value 
                : JSON.stringify(value);
            this.storage.setItem(this.prefix + key, serialized);
            return true;
        } catch (error) {
            console.warn(`Erro ao escrever no storage: ${key}`, error);
            return false;
        }
    }
    
    /**
     * Remove valor do storage
     * @param {string} key - Chave
     * @returns {boolean} true se sucesso
     */
    remove(key) {
        if (!this.isAvailable()) {
            return false;
        }
        
        try {
            this.storage.removeItem(this.prefix + key);
            return true;
        } catch (error) {
            console.warn(`Erro ao remover do storage: ${key}`, error);
            return false;
        }
    }
    
    /**
     * Limpa todos os valores com prefixo
     * @returns {boolean} true se sucesso
     */
    clear() {
        if (!this.isAvailable()) {
            return false;
        }
        
        try {
            const keys = Object.keys(this.storage);
            keys.forEach(key => {
                if (key.startsWith(this.prefix)) {
                    this.storage.removeItem(key);
                }
            });
            return true;
        } catch (error) {
            console.warn('Erro ao limpar storage', error);
            return false;
        }
    }
    
    /**
     * Obtém todas as chaves com prefixo
     * @returns {Array<string>} Chaves
     */
    keys() {
        if (!this.isAvailable()) {
            return [];
        }
        
        try {
            const allKeys = Object.keys(this.storage);
            return allKeys
                .filter(key => key.startsWith(this.prefix))
                .map(key => key.substring(this.prefix.length));
        } catch (error) {
            console.warn('Erro ao obter chaves do storage', error);
            return [];
        }
    }
    
    /**
     * Obtém tamanho usado (aproximado)
     * @returns {number} Tamanho em bytes
     */
    getSize() {
        if (!this.isAvailable()) {
            return 0;
        }
        
        let size = 0;
        const keys = this.keys();
        keys.forEach(key => {
            const value = this.storage.getItem(this.prefix + key);
            if (value) {
                size += value.length;
            }
        });
        
        return size;
    }
}

// Instâncias singleton
export const localStorageManager = new StorageManager('localStorage');
export const sessionStorageManager = new StorageManager('sessionStorage');

/**
 * Cache simples com TTL
 */
class Cache {
    constructor(storageManager, defaultTTL = 5 * 60 * 1000) {
        this.storage = storageManager;
        this.defaultTTL = defaultTTL;
    }
    
    /**
     * Obtém valor do cache
     * @param {string} key - Chave
     * @returns {*} Valor ou null
     */
    get(key) {
        const cached = this.storage.get(`cache_${key}`);
        
        if (!cached) {
            return null;
        }
        
        // Verifica se expirou
        if (Date.now() > cached.expiresAt) {
            this.storage.remove(`cache_${key}`);
            return null;
        }
        
        return cached.value;
    }
    
    /**
     * Define valor no cache
     * @param {string} key - Chave
     * @param {*} value - Valor
     * @param {number} ttl - Time to live em ms
     */
    set(key, value, ttl = null) {
        const expiresAt = Date.now() + (ttl || this.defaultTTL);
        this.storage.set(`cache_${key}`, {
            value,
            expiresAt,
            cachedAt: Date.now()
        });
    }
    
    /**
     * Remove valor do cache
     * @param {string} key - Chave
     */
    remove(key) {
        this.storage.remove(`cache_${key}`);
    }
    
    /**
     * Limpa todo o cache
     */
    clear() {
        const keys = this.storage.keys();
        keys.forEach(key => {
            if (key.startsWith('cache_')) {
                this.storage.remove(key);
            }
        });
    }
}

// Instância de cache usando localStorage
export const appCache = new Cache(localStorageManager);

