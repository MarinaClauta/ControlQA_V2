import {
    db,
    collection,
    onSnapshot,
    query,
    addDoc,
    doc,
    updateDoc,
    deleteDoc,
    getDoc,
    getDocs,
    setDoc,
    where,
    Timestamp
} from '../config/firebase.js';
import { SPRINT_COLLECTION, USERS_COLLECTION, LOGS_COLLECTION } from '../config/constants.js';

/**
 * Serviço para operações do Firestore
 */
export class FirestoreService {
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
                if (error.code === 'permission-denied' || 
                    error.code === 'not-found' ||
                    error.code === 'invalid-argument' ||
                    error.code === 'already-exists') {
                    throw error;
                }
                
                // Se não for o último attempt, aguarda antes de tentar novamente
                if (attempt < maxRetries - 1) {
                    const backoffDelay = delay * Math.pow(2, attempt); // Backoff exponencial
                    // Log apenas em modo debug (comentado para produção)
                    // console.warn(`Tentativa ${attempt + 1}/${maxRetries} falhou. Tentando novamente em ${backoffDelay}ms...`, error.message);
                    await new Promise(resolve => setTimeout(resolve, backoffDelay));
                }
            }
        }
        throw lastError;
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
        
        let q = query(collection(db, collectionName));
        
        // Aplica filtros se fornecidos
        if (queryOptions) {
            if (queryOptions.where) {
                queryOptions.where.forEach(condition => {
                    q = query(q, where(condition.field, condition.operator, condition.value));
                });
            }
        }
        
        try {
            const unsubscribe = onSnapshot(
                q,
                (snapshot) => {
                    const data = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    callback(data, snapshot);
                },
                (error) => {
                    if (errorCallback) {
                        errorCallback(error);
                    } else {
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
                unsubscribe();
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
                unsubscribe();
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
                const docRef = await addDoc(collection(db, collectionName), data);
                return docRef.id;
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
                const docRef = doc(db, collectionName, docId);
                await updateDoc(docRef, data);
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
            const docRef = doc(db, collectionName, docId);
            await deleteDoc(docRef);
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
                const docRef = doc(db, collectionName, docId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    return {
                        id: docSnap.id,
                        ...docSnap.data()
                    };
                }
                return null;
            } catch (error) {
                // Não tenta novamente se o documento não existe
                if (error.code === 'not-found') {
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
            let q = query(collection(db, collectionName));
            
            // Aplica condições where
            whereConditions.forEach(condition => {
                q = query(q, where(condition.field, condition.operator, condition.value));
            });
            
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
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
                const docRef = doc(db, collectionName, docId);
                await setDoc(docRef, data, { merge });
            } catch (error) {
                this.handleError(error);
                throw error;
            }
        });
    }
    
    /**
     * Trata erros do Firestore de forma centralizada
     * @param {Error} error - Erro a ser tratado
     */
    handleError(error) {
        // Trata erros específicos
        if (error.code === 'failed-precondition' || 
            error.message?.includes('Target ID already exists')) {
            console.warn('Firestore: Subscription duplicada detectada');
            return;
        }
        
        // Trata erros offline
        if (error.code === 'unavailable' || 
            error.code === 'deadline-exceeded' ||
            error.message?.includes('client is offline') ||
            error.message?.includes('Failed to get document because the client is offline') ||
            error.message?.includes('network-request-failed')) {
            console.warn('Firestore: Problema de conexão detectado. Dados serão sincronizados quando a conexão voltar.');
            return;
        }
        
        // Trata erros de permissão (não são recuperáveis)
        if (error.code === 'permission-denied') {
            console.error('Firestore: Permissão negada. Verifique as regras de segurança.');
            return;
        }
        
        // Trata erros de recursos não encontrados (não são recuperáveis)
        if (error.code === 'not-found') {
            // Não loga como erro, é esperado em alguns casos
            return;
        }
        
        // Outros erros são logados normalmente
        console.error('Erro do Firestore:', error);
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
                timestamp: new Date().toISOString()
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
export let firestoreService = null;

/**
 * Inicializa o serviço do Firestore
 * @param {AppState} appState - Instância do AppState
 */
export function initFirestoreService(appStateInstance) {
    firestoreService = new FirestoreService(appStateInstance);
    return firestoreService;
}
