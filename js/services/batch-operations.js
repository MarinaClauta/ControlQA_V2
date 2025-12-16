// =================================================================
// BATCH OPERATIONS PARA FIRESTORE
// =================================================================

import { db } from '../config/firebase.js';
import { writeBatch, doc, collection } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/**
 * Gerenciador de operações em batch
 */
class BatchOperations {
    constructor() {
        this.batch = null;
        this.operations = [];
        this.maxBatchSize = 500; // Limite do Firestore
    }
    
    /**
     * Inicia um novo batch
     */
    startBatch() {
        this.batch = writeBatch(db);
        this.operations = [];
    }
    
    /**
     * Adiciona operação de criação ao batch
     * @param {string} collectionName - Nome da coleção
     * @param {Object} data - Dados do documento
     * @param {string} docId - ID do documento (opcional)
     * @returns {string} ID do documento
     */
    addCreate(collectionName, data, docId = null) {
        if (!this.batch) {
            this.startBatch();
        }
        
        if (this.operations.length >= this.maxBatchSize) {
            throw new Error(`Batch size limit reached (${this.maxBatchSize})`);
        }
        
        const docRef = docId 
            ? doc(collection(db, collectionName), docId)
            : doc(collection(db, collectionName));
        
        this.batch.set(docRef, data);
        this.operations.push({ type: 'create', collection: collectionName, id: docRef.id });
        
        return docRef.id;
    }
    
    /**
     * Adiciona operação de atualização ao batch
     * @param {string} collectionName - Nome da coleção
     * @param {string} docId - ID do documento
     * @param {Object} data - Dados a serem atualizados
     */
    addUpdate(collectionName, docId, data) {
        if (!this.batch) {
            this.startBatch();
        }
        
        if (this.operations.length >= this.maxBatchSize) {
            throw new Error(`Batch size limit reached (${this.maxBatchSize})`);
        }
        
        const docRef = doc(collection(db, collectionName), docId);
        this.batch.update(docRef, data);
        this.operations.push({ type: 'update', collection: collectionName, id: docId });
    }
    
    /**
     * Adiciona operação de exclusão ao batch
     * @param {string} collectionName - Nome da coleção
     * @param {string} docId - ID do documento
     */
    addDelete(collectionName, docId) {
        if (!this.batch) {
            this.startBatch();
        }
        
        if (this.operations.length >= this.maxBatchSize) {
            throw new Error(`Batch size limit reached (${this.maxBatchSize})`);
        }
        
        const docRef = doc(collection(db, collectionName), docId);
        this.batch.delete(docRef);
        this.operations.push({ type: 'delete', collection: collectionName, id: docId });
    }
    
    /**
     * Executa o batch
     * @returns {Promise<void>}
     */
    async commit() {
        if (!this.batch) {
            throw new Error('No batch started. Call startBatch() first.');
        }
        
        if (this.operations.length === 0) {
            this.batch = null;
            return;
        }
        
        try {
            await this.batch.commit();
            const operations = [...this.operations];
            this.batch = null;
            this.operations = [];
            return operations;
        } catch (error) {
            this.batch = null;
            this.operations = [];
            throw error;
        }
    }
    
    /**
     * Cancela o batch atual
     */
    cancel() {
        this.batch = null;
        this.operations = [];
    }
    
    /**
     * Verifica se há operações pendentes
     * @returns {boolean}
     */
    hasPending() {
        return this.operations.length > 0;
    }
    
    /**
     * Obtém número de operações pendentes
     * @returns {number}
     */
    getPendingCount() {
        return this.operations.length;
    }
}

// Instância singleton
export const batchOperations = new BatchOperations();

/**
 * Executa múltiplas operações em batch
 * @param {Array} operations - Array de operações [{type, collection, id, data}]
 * @returns {Promise<Array>} Array de IDs dos documentos criados/atualizados
 */
export const executeBatch = async (operations) => {
    const batch = writeBatch(db);
    const results = [];
    
    if (operations.length > 500) {
        throw new Error('Batch size cannot exceed 500 operations');
    }
    
    operations.forEach((op) => {
        const docRef = op.id 
            ? doc(collection(db, op.collection), op.id)
            : doc(collection(db, op.collection));
        
        switch (op.type) {
            case 'create':
                batch.set(docRef, op.data);
                results.push({ type: 'create', id: docRef.id });
                break;
            case 'update':
                batch.update(docRef, op.data);
                results.push({ type: 'update', id: op.id });
                break;
            case 'delete':
                batch.delete(docRef);
                results.push({ type: 'delete', id: op.id });
                break;
            default:
                throw new Error(`Unknown operation type: ${op.type}`);
        }
    });
    
    await batch.commit();
    return results;
};

