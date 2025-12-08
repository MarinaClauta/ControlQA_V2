import {
    realtimeDb,
    databaseRef,
    set as dbSet,
    update as dbUpdate,
    remove,
    push,
    onValue,
    onChildAdded,
    onChildChanged,
    onChildRemoved,
    off,
    get,
    databaseQuery as query,
    orderByChild,
    orderByKey,
    orderByValue,
    limitToFirst,
    limitToLast,
    startAt,
    endAt,
    equalTo,
    serverTimestamp
} from '../config/firebase.js';
import { SPRINT_COLLECTION, USERS_COLLECTION, LOGS_COLLECTION } from '../config/constants.js';

/**
 * Serviço para operações do Realtime Database
 * Mantém interface compatível com FirestoreService para facilitar migração
 */
export class RealtimeDatabaseService {
    constructor(appState) {
        this.appState = appState;
        this.subscriptions = new Map(); // Armazena subscriptions ativas
        this.retryAttempts = 3; // Número máximo de tentativas
        this.retryDelay = 1000; // Delay inicial em ms
    }
    
    /**
     * Executa uma operação com retry automático
     * @param {Function} operation - Função assíncrona a ser executada
     * @param {number} maxRetries - Número máximo de tentativas
     * @param {number} delay - Delay inicial em ms
     * @returns {Promise} Resultado da operação
     */
    async executeWithRetry(operation, maxRetries = this.retryAttempts, delay = this.retryDelay) {
        let lastError;
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error;
                
                // Não tenta novamente para erros que não são de rede/conexão
                if (error.code === 'PERMISSION_DENIED' || 
                    error.code === 'DATA_STALE' ||
                    error.message?.includes('permission-denied')) {
                    throw error;
                }
                
                // Se não for o último attempt, aguarda antes de tentar novamente
                if (attempt < maxRetries - 1) {
                    const backoffDelay = delay * Math.pow(2, attempt); // Backoff exponencial
                    await new Promise(resolve => setTimeout(resolve, backoffDelay));
                }
            }
        }
        throw lastError;
    }
    
    /**
     * Sanitiza dados para salvar no Realtime Database
     * Remove valores undefined, trata arrays vazios, e garante que todos os valores sejam válidos
     * @param {any} obj - Dados a serem sanitizados
     * @returns {any} Dados sanitizados
     */
    sanitizeDataForSave(obj) {
        // Remove valores undefined (não são suportados pelo Realtime Database)
        if (obj === undefined) {
            return null;
        }
        
        if (obj === null) {
            return null;
        }
        
        // Se for um array, sanitiza cada item
        if (Array.isArray(obj)) {
            // Arrays vazios são mantidos como arrays vazios (serão convertidos para objetos vazios pelo Realtime DB)
            // Mas garantimos que cada item seja válido
            const sanitized = obj.map(item => this.sanitizeDataForSave(item));
            // Filtra apenas valores null/undefined, mantém arrays vazios
            return sanitized.filter(item => item !== null && item !== undefined);
        }
        
        // Se for um objeto, sanitiza cada propriedade
        if (typeof obj === 'object') {
            // Verifica se é um objeto válido (não Date, RegExp, etc)
            if (obj.constructor && obj.constructor !== Object && obj.constructor !== Array) {
                // Converte objetos especiais para string ou objeto simples
                if (obj instanceof Date) {
                    return obj.toISOString();
                }
                // Para outros objetos especiais, tenta converter para objeto simples
                try {
                    return JSON.parse(JSON.stringify(obj));
                } catch (e) {
                    return String(obj);
                }
            }
            
            const result = {};
            for (const key in obj) {
                // Verifica se a propriedade existe e não é undefined
                if (obj.hasOwnProperty && obj.hasOwnProperty(key) && obj[key] !== undefined) {
                    const sanitizedValue = this.sanitizeDataForSave(obj[key]);
                    // Só adiciona se o valor sanitizado não for null (a menos que seja explicitamente null)
                    if (sanitizedValue !== undefined) {
                        result[key] = sanitizedValue;
                    }
                }
            }
            return result;
        }
        
        // Valores primitivos válidos
        if (typeof obj === 'string' || typeof obj === 'number' || typeof obj === 'boolean') {
            return obj;
        }
        
        // Para outros tipos, converte para string
        return String(obj);
    }
    
    /**
     * Normaliza arrays aninhados em objetos (converte objetos com chaves numéricas para arrays)
     * O Realtime Database converte arrays em objetos quando salva, então precisamos converter de volta
     * @param {any} obj - Objeto a ser normalizado
     * @returns {any} Objeto normalizado
     */
    normalizeArrays(obj) {
        if (obj === null || obj === undefined) {
            return obj;
        }
        
        // Se for um array, normaliza cada item
        if (Array.isArray(obj)) {
            return obj.map(item => this.normalizeArrays(item));
        }
        
        // Se for um objeto, verifica se é um array disfarçado (objeto com chaves numéricas consecutivas)
        if (typeof obj === 'object') {
            const keys = Object.keys(obj);
            
            // Se não tem chaves, retorna objeto vazio ou array vazio dependendo do contexto
            if (keys.length === 0) {
                return obj;
            }
            
            const numericKeys = keys.filter(k => /^\d+$/.test(k));
            
            // Se todas as chaves são numéricas e consecutivas, é um array
            if (numericKeys.length > 0 && numericKeys.length === keys.length) {
                const sortedKeys = numericKeys.map(k => parseInt(k)).sort((a, b) => a - b);
                const isConsecutive = sortedKeys.every((key, index) => key === sortedKeys[0] + index);
                
                if (isConsecutive && sortedKeys[0] === 0) {
                    // É um array, converte e normaliza cada item
                    return sortedKeys.map(key => this.normalizeArrays(obj[String(key)]));
                }
            }
            
            // É um objeto normal, normaliza cada propriedade
            const normalized = {};
            for (const key in obj) {
                normalized[key] = this.normalizeArrays(obj[key]);
            }
            return normalized;
        }
        
        // Valor primitivo, retorna como está
        return obj;
    }
    
    /**
     * Cria uma subscription em tempo real para uma coleção
     * @param {string} collectionName - Nome da coleção
     * @param {Function} callback - Callback chamado quando há mudanças
     * @param {Function} errorCallback - Callback de erro
     * @param {Object} queryOptions - Opções de query (where, orderBy, etc)
     * @returns {Function} Função para cancelar a subscription
     */
    subscribe(collectionName, callback, errorCallback = null, queryOptions = null) {
        // Remove subscription anterior se existir
        this.unsubscribe(collectionName);
        
        try {
            const collectionRef = databaseRef(realtimeDb, collectionName);
            
            // Constrói query se necessário
            let q = collectionRef;
            if (queryOptions) {
                if (queryOptions.where && queryOptions.where.length > 0) {
                    // Realtime Database não suporta múltiplos where como Firestore
                    // Aplica apenas o primeiro where
                    const condition = queryOptions.where[0];
                    if (condition.operator === '==') {
                        q = query(collectionRef, orderByChild(condition.field), equalTo(condition.value));
                    } else if (condition.operator === '>') {
                        q = query(collectionRef, orderByChild(condition.field), startAt(condition.value));
                    } else if (condition.operator === '<') {
                        q = query(collectionRef, orderByChild(condition.field), endAt(condition.value));
                    }
                }
                if (queryOptions.orderBy) {
                    if (queryOptions.orderBy.field) {
                        q = query(q, orderByChild(queryOptions.orderBy.field));
                    } else if (queryOptions.orderBy.key) {
                        q = query(q, orderByKey());
                    } else if (queryOptions.orderBy.value) {
                        q = query(q, orderByValue());
                    }
                }
                if (queryOptions.limit) {
                    q = query(q, limitToFirst(queryOptions.limit));
                }
            }
            
            const unsubscribe = onValue(
                q,
                (snapshot) => {
                    if (snapshot.exists()) {
                        const data = snapshot.val();
                        // Normaliza arrays aninhados primeiro
                        const normalizedData = this.normalizeArrays(data);
                        
                        // Converte objeto para array (compatibilidade com Firestore)
                        const dataArray = Array.isArray(normalizedData) 
                            ? normalizedData 
                            : Object.keys(normalizedData).map(key => ({
                                id: key,
                                ...normalizedData[key]
                            }));
                        callback(dataArray, snapshot);
                    } else {
                        callback([], snapshot);
                    }
                },
                (error) => {
                    // Se houver errorCallback, sempre chama (deixa o callback decidir como tratar)
                    if (errorCallback) {
                        errorCallback(error);
                    } else {
                        // Se não houver callback, usa handleError padrão
                        this.handleError(error);
                    }
                }
            );
            
            this.subscriptions.set(collectionName, unsubscribe);
            return unsubscribe;
        } catch (error) {
            console.error(`Erro ao criar subscription para ${collectionName}:`, error);
            if (errorCallback) {
                errorCallback(error);
            }
            return null;
        }
    }
    
    /**
     * Cancela uma subscription
     * @param {string} collectionName - Nome da coleção
     */
    unsubscribe(collectionName) {
        const unsubscribe = this.subscriptions.get(collectionName);
        if (unsubscribe) {
            try {
                off(databaseRef(realtimeDb, collectionName));
            } catch (e) {
                // Ignora erros ao fazer unsubscribe
            }
            this.subscriptions.delete(collectionName);
        }
    }
    
    /**
     * Cancela todas as subscriptions
     */
    unsubscribeAll() {
        this.subscriptions.forEach((unsubscribe, collectionName) => {
            try {
                off(databaseRef(realtimeDb, collectionName));
            } catch (e) {
                // Ignora erros
            }
        });
        this.subscriptions.clear();
    }
    
    /**
     * Adiciona um documento a uma coleção
     * @param {string} collectionName - Nome da coleção
     * @param {Object} data - Dados do documento
     * @returns {Promise<string>} ID do documento criado
     */
    async add(collectionName, data) {
        return this.executeWithRetry(async () => {
            try {
                const collectionRef = databaseRef(realtimeDb, collectionName);
                const newRef = push(collectionRef);
                // Sanitiza dados antes de salvar (remove undefined, trata arrays vazios, etc)
                const sanitizedData = this.sanitizeDataForSave(data);
                await dbSet(newRef, sanitizedData);
                return newRef.key;
            } catch (error) {
                this.handleError(error);
                throw error;
            }
        });
    }
    
    /**
     * Atualiza um documento
     * @param {string} collectionName - Nome da coleção
     * @param {string} docId - ID do documento
     * @param {Object} data - Dados a serem atualizados
     */
    async update(collectionName, docId, data) {
        return this.executeWithRetry(async () => {
            try {
                const docRef = databaseRef(realtimeDb, `${collectionName}/${docId}`);
                // Sanitiza dados antes de salvar (remove undefined, trata arrays vazios, etc)
                const sanitizedData = this.sanitizeDataForSave(data);
                await dbUpdate(docRef, sanitizedData);
            } catch (error) {
                this.handleError(error);
                throw error;
            }
        });
    }
    
    /**
     * Deleta um documento
     * @param {string} collectionName - Nome da coleção
     * @param {string} docId - ID do documento
     */
    async delete(collectionName, docId) {
        try {
            const docRef = databaseRef(realtimeDb, `${collectionName}/${docId}`);
            await remove(docRef);
        } catch (error) {
            console.error(`Erro ao deletar documento ${docId} em ${collectionName}:`, error);
            throw error;
        }
    }
    
    /**
     * Obtém um documento por ID
     * @param {string} collectionName - Nome da coleção
     * @param {string} docId - ID do documento
     * @returns {Promise<Object|null>} Dados do documento ou null se não encontrado
     */
    async get(collectionName, docId) {
        return this.executeWithRetry(async () => {
            try {
                const docRef = databaseRef(realtimeDb, `${collectionName}/${docId}`);
                const snapshot = await get(docRef);
                if (snapshot.exists()) {
                    const data = snapshot.val();
                    // Normaliza arrays aninhados
                    const normalizedData = this.normalizeArrays(data);
                    return {
                        id: snapshot.key || docId,
                        ...normalizedData
                    };
                }
                return null;
            } catch (error) {
                // Não tenta novamente se o documento não existe
                if (error.code === 'PERMISSION_DENIED' || error.message?.includes('not found')) {
                    return null;
                }
                this.handleError(error);
                throw error;
            }
        });
    }
    
    /**
     * Obtém todos os documentos de uma coleção
     * @param {string} collectionName - Nome da coleção
     * @param {Array} whereConditions - Array de condições where [{field, operator, value}]
     * @returns {Promise<Array>} Array de documentos
     */
    async getAll(collectionName, whereConditions = []) {
        try {
            const collectionRef = databaseRef(realtimeDb, collectionName);
            
            // Para evitar problemas com índices, busca todos os dados e filtra no cliente
            // Isso é mais eficiente para coleções pequenas e evita necessidade de configurar índices
            let q = collectionRef;
            let useClientSideFilter = false;
            
            // Tenta usar query do Realtime Database se possível
            if (whereConditions.length > 0) {
                const condition = whereConditions[0]; // Realtime DB suporta apenas um where
                
                // Para coleções pequenas como 'users', usa filtro no cliente para evitar necessidade de índices
                // Para outras coleções, tenta usar query do Realtime Database
                if (collectionName === USERS_COLLECTION && condition.operator === '==') {
                    useClientSideFilter = true;
                } else {
                    try {
                        if (condition.operator === '==') {
                            q = query(collectionRef, orderByChild(condition.field), equalTo(condition.value));
                        } else if (condition.operator === '>') {
                            q = query(collectionRef, orderByChild(condition.field), startAt(condition.value));
                        } else if (condition.operator === '<') {
                            q = query(collectionRef, orderByChild(condition.field), endAt(condition.value));
                        }
                    } catch (queryError) {
                        // Se a query falhar (por falta de índice), usa filtro no cliente
                        if (queryError.message && queryError.message.includes('indexOn')) {
                            console.warn(`Índice não configurado para ${condition.field} em ${collectionName}. Usando filtro no cliente.`);
                            useClientSideFilter = true;
                            q = collectionRef;
                        } else {
                            throw queryError;
                        }
                    }
                }
            }
            
            const snapshot = await get(q);
            if (snapshot.exists()) {
                const data = snapshot.val();
                // Normaliza arrays aninhados primeiro
                const normalizedData = this.normalizeArrays(data);
                
                // Converte objeto para array
                let allDocuments = [];
                if (Array.isArray(normalizedData)) {
                    allDocuments = normalizedData.map((item, index) => ({
                        id: String(index),
                        ...this.normalizeArrays(item)
                    }));
                } else {
                    allDocuments = Object.keys(normalizedData).map(key => ({
                        id: key,
                        ...this.normalizeArrays(normalizedData[key])
                    }));
                }
                
                // Aplica filtro no cliente se necessário
                if (useClientSideFilter && whereConditions.length > 0) {
                    const condition = whereConditions[0];
                    if (condition.operator === '==') {
                        return allDocuments.filter(doc => {
                            const fieldValue = doc[condition.field];
                            // Compara valores de forma case-insensitive para strings
                            if (typeof fieldValue === 'string' && typeof condition.value === 'string') {
                                return fieldValue.toLowerCase() === condition.value.toLowerCase();
                            }
                            return fieldValue === condition.value;
                        });
                    } else if (condition.operator === '>') {
                        return allDocuments.filter(doc => doc[condition.field] > condition.value);
                    } else if (condition.operator === '<') {
                        return allDocuments.filter(doc => doc[condition.field] < condition.value);
                    }
                }
                
                return allDocuments;
            }
            return [];
        } catch (error) {
            // Se o erro for sobre índice não configurado, tenta buscar todos e filtrar no cliente
            if (error.message && error.message.includes('indexOn')) {
                console.warn(`Índice não configurado. Buscando todos os documentos e filtrando no cliente.`);
                try {
                    const collectionRef = databaseRef(realtimeDb, collectionName);
                    const snapshot = await get(collectionRef);
                    if (snapshot.exists()) {
                        const data = snapshot.val();
                        const normalizedData = this.normalizeArrays(data);
                        
                        let allDocuments = [];
                        if (Array.isArray(normalizedData)) {
                            allDocuments = normalizedData.map((item, index) => ({
                                id: String(index),
                                ...this.normalizeArrays(item)
                            }));
                        } else {
                            allDocuments = Object.keys(normalizedData).map(key => ({
                                id: key,
                                ...this.normalizeArrays(normalizedData[key])
                            }));
                        }
                        
                        // Aplica filtro no cliente
                        if (whereConditions.length > 0) {
                            const condition = whereConditions[0];
                            if (condition.operator === '==') {
                                return allDocuments.filter(doc => {
                                    const fieldValue = doc[condition.field];
                                    if (typeof fieldValue === 'string' && typeof condition.value === 'string') {
                                        return fieldValue.toLowerCase() === condition.value.toLowerCase();
                                    }
                                    return fieldValue === condition.value;
                                });
                            } else if (condition.operator === '>') {
                                return allDocuments.filter(doc => doc[condition.field] > condition.value);
                            } else if (condition.operator === '<') {
                                return allDocuments.filter(doc => doc[condition.field] < condition.value);
                            }
                        }
                        
                        return allDocuments;
                    }
                    return [];
                } catch (fallbackError) {
                    console.error(`Erro ao obter documentos de ${collectionName} (fallback):`, fallbackError);
                    throw fallbackError;
                }
            }
            
            console.error(`Erro ao obter documentos de ${collectionName}:`, error);
            throw error;
        }
    }
    
    /**
     * Cria ou atualiza um documento (setDoc com merge)
     * @param {string} collectionName - Nome da coleção
     * @param {string} docId - ID do documento
     * @param {Object} data - Dados do documento
     * @param {boolean} merge - Se true, faz merge com dados existentes
     */
    async set(collectionName, docId, data, merge = true) {
        return this.executeWithRetry(async () => {
            try {
                const docRef = databaseRef(realtimeDb, `${collectionName}/${docId}`);
                // Sanitiza dados antes de salvar (remove undefined, trata arrays vazios, etc)
                const sanitizedData = this.sanitizeDataForSave(data);
                if (merge) {
                    await dbUpdate(docRef, sanitizedData);
                } else {
                    await dbSet(docRef, sanitizedData);
                }
            } catch (error) {
                this.handleError(error);
                throw error;
            }
        });
    }
    
    /**
     * Trata erros do Realtime Database de forma centralizada
     * @param {Error} error - Erro a ser tratado
     */
    handleError(error) {
        // Trata erros offline
        if (error.code === 'UNAVAILABLE' || 
            error.code === 'NETWORK_ERROR' ||
            error.message?.includes('network') ||
            error.message?.includes('offline')) {
            console.warn('Realtime Database: Problema de conexão detectado. Dados serão sincronizados quando a conexão voltar.');
            return;
        }
        
        // Trata erros de permissão (não são recuperáveis, mas não devem ser logados como erro crítico)
        if (error.code === 'PERMISSION_DENIED' || 
            error.code === 'permission-denied' ||
            error.message?.includes('permission_denied') ||
            error.message?.includes('permission-denied')) {
            // Não loga erro de permissão - é esperado quando não autenticado ou sem permissão
            // O callback de erro deve tratar isso adequadamente
            return;
        }
        
        // Outros erros são logados normalmente
        console.error('Erro do Realtime Database:', error);
    }
    
    /**
     * Cria um log de exclusão
     * @param {string} tipo - Tipo de exclusão (sprint_excluida, tarefa_excluida, etc)
     * @param {Object} dados - Dados do log
     */
    async createLog(tipo, dados) {
        try {
            await this.add(LOGS_COLLECTION, {
                tipo,
                ...dados,
                timestamp: serverTimestamp() || new Date().toISOString()
            });
        } catch (error) {
            // Ignora erro se documento já existe (idempotência)
            // Isso pode acontecer se a função for chamada múltiplas vezes
            if (error.code === 'already-exists' || error.message?.includes('already exists')) {
                // Silenciosamente ignora - log já foi criado
                return;
            }
            // Loga outros erros, mas não bloqueia a operação principal
            console.error('Erro ao criar log:', error);
        }
    }
}

// Exporta uma instância singleton (será inicializada com appState no main.js)
export let realtimeDatabaseService = null;

/**
 * Inicializa o serviço do Realtime Database
 * @param {AppState} appState - Instância do AppState
 */
export function initRealtimeDatabaseService(appStateInstance) {
    realtimeDatabaseService = new RealtimeDatabaseService(appStateInstance);
    return realtimeDatabaseService;
}

