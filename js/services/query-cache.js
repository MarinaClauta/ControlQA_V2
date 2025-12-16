// =================================================================
// CACHE DE QUERIES FIRESTORE
// =================================================================

/**
 * Cache de queries do Firestore
 */
class QueryCache {
    constructor(maxSize = 100, ttl = 5 * 60 * 1000) { // 5 minutos padrão
        this.cache = new Map();
        this.maxSize = maxSize;
        this.defaultTTL = ttl;
    }
    
    /**
     * Gera chave de cache para uma query
     * @param {string} collectionName - Nome da coleção
     * @param {Object} queryOptions - Opções da query
     * @returns {string} Chave de cache
     */
    generateKey(collectionName, queryOptions = {}) {
        const keyParts = [collectionName];
        
        if (queryOptions.where) {
            const whereStr = queryOptions.where
                .map(w => `${w.field}${w.operator}${w.value}`)
                .sort()
                .join('&');
            keyParts.push(`where:${whereStr}`);
        }
        
        if (queryOptions.orderBy) {
            const orderStr = queryOptions.orderBy
                .map(o => `${o.field}:${o.direction || 'asc'}`)
                .join('&');
            keyParts.push(`orderBy:${orderStr}`);
        }
        
        if (queryOptions.limit) {
            keyParts.push(`limit:${queryOptions.limit}`);
        }
        
        return keyParts.join('|');
    }
    
    /**
     * Obtém dados do cache
     * @param {string} key - Chave de cache
     * @returns {Object|null} Dados em cache ou null
     */
    get(key) {
        const cached = this.cache.get(key);
        
        if (!cached) {
            return null;
        }
        
        // Verifica se expirou
        if (Date.now() > cached.expiresAt) {
            this.cache.delete(key);
            return null;
        }
        
        return cached.data;
    }
    
    /**
     * Armazena dados no cache
     * @param {string} key - Chave de cache
     * @param {*} data - Dados a serem armazenados
     * @param {number} ttl - Time to live em ms (opcional)
     */
    set(key, data, ttl = null) {
        // Remove item mais antigo se cache estiver cheio
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        
        const expiresAt = Date.now() + (ttl || this.defaultTTL);
        
        this.cache.set(key, {
            data,
            expiresAt,
            cachedAt: Date.now()
        });
    }
    
    /**
     * Invalida cache de uma coleção
     * @param {string} collectionName - Nome da coleção
     */
    invalidateCollection(collectionName) {
        const keysToDelete = [];
        
        this.cache.forEach((_, key) => {
            if (key.startsWith(collectionName + '|')) {
                keysToDelete.push(key);
            }
        });
        
        keysToDelete.forEach(key => this.cache.delete(key));
    }
    
    /**
     * Invalida cache específico
     * @param {string} key - Chave de cache
     */
    invalidate(key) {
        this.cache.delete(key);
    }
    
    /**
     * Limpa todo o cache
     */
    clear() {
        this.cache.clear();
    }
    
    /**
     * Obtém estatísticas do cache
     * @returns {Object} Estatísticas
     */
    getStats() {
        const now = Date.now();
        let expired = 0;
        let valid = 0;
        
        this.cache.forEach((cached) => {
            if (now > cached.expiresAt) {
                expired++;
            } else {
                valid++;
            }
        });
        
        return {
            total: this.cache.size,
            valid,
            expired,
            maxSize: this.maxSize
        };
    }
}

// Instância singleton
export const queryCache = new QueryCache();

