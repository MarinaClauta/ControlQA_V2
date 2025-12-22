// =================================================================
// OTIMIZADOR DE QUERIES FIRESTORE
// =================================================================

import { queryCache } from './query-cache.js';
import { batchOperations, executeBatch } from './batch-operations.js';

/**
 * Otimizador de queries do Firestore
 */
class QueryOptimizer {
    constructor() {
        this.cache = queryCache;
        this.batch = batchOperations;
    }
    
    /**
     * Executa query com cache
     * @param {Function} queryFn - Função que executa a query
     * @param {string} collectionName - Nome da coleção
     * @param {Object} queryOptions - Opções da query
     * @param {Object} cacheOptions - Opções de cache
     * @returns {Promise<*>} Resultado da query
     */
    async executeWithCache(queryFn, collectionName, queryOptions = {}, cacheOptions = {}) {
        const {
            useCache = true,
            ttl = null,
            invalidateOnWrite = true
        } = cacheOptions;
        
        if (!useCache) {
            return await queryFn();
        }
        
        const cacheKey = this.cache.generateKey(collectionName, queryOptions);
        const cached = this.cache.get(cacheKey);
        
        if (cached !== null) {
            return cached;
        }
        
        const result = await queryFn();
        
        this.cache.set(cacheKey, result, ttl);
        
        return result;
    }
    
    /**
     * Invalida cache após operação de escrita
     * @param {string} collectionName - Nome da coleção
     */
    invalidateCache(collectionName) {
        this.cache.invalidateCollection(collectionName);
    }
    
    /**
     * Executa múltiplas operações em batch
     * @param {Array} operations - Array de operações
     * @returns {Promise<Array>} Resultados
     */
    async executeBatch(operations) {
        return await executeBatch(operations);
    }
    
    /**
     * Inicia batch para operações sequenciais
     * @returns {BatchOperations} Instância do batch
     */
    startBatch() {
        this.batch.startBatch();
        return this.batch;
    }
    
    /**
     * Combina múltiplas queries em uma única operação quando possível
     * @param {Array} queries - Array de queries [{collection, options, fn}]
     * @returns {Promise<Array>} Resultados das queries
     */
    async combineQueries(queries) {
        // Executa queries em paralelo
        const promises = queries.map(q => 
            this.executeWithCache(
                q.fn,
                q.collection,
                q.options || {},
                q.cacheOptions || {}
            )
        );
        
        return await Promise.all(promises);
    }
    
    /**
     * Pagina resultados de uma query
     * @param {Function} queryFn - Função que executa a query
     * @param {number} pageSize - Tamanho da página
     * @param {string} lastDocId - ID do último documento da página anterior
     * @returns {Promise<Object>} {data, lastDoc, hasMore}
     */
    async paginateQuery(queryFn, pageSize = 20, lastDocId = null) {
        // Implementação básica - pode ser expandida com startAfter do Firestore
        const allData = await queryFn();
        
        const startIndex = lastDocId 
            ? allData.findIndex(d => d.id === lastDocId) + 1
            : 0;
        
        const pageData = allData.slice(startIndex, startIndex + pageSize);
        const lastDoc = pageData[pageData.length - 1] || null;
        const hasMore = startIndex + pageSize < allData.length;
        
        return {
            data: pageData,
            lastDoc,
            hasMore
        };
    }
}

// Instância singleton
export const queryOptimizer = new QueryOptimizer();

