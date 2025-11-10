// =================================================================
// SERVIÇO DE COMPARTILHAMENTO DE RECURSOS
// =================================================================

import { SPRINT_COLLECTION } from '../config/constants.js';

/**
 * Serviço para operações de compartilhamento de sprints, tarefas e cenários
 */
export class SharingService {
    constructor(appState, firestoreService) {
        this.appState = appState;
        this.firestore = firestoreService;
    }
    
    /**
     * Adiciona um usuário ao compartilhamento de um recurso
     * @param {string} tipo - Tipo do recurso ('sprint', 'tarefa', 'cenario')
     * @param {string} recursoId - ID do recurso (sprintId, tarefaId, etc)
     * @param {string} userId - ID do usuário a ser compartilhado
     * @param {string} role - Role do usuário ('viewer' ou 'editor')
     * @param {string} ownerId - ID do proprietário do recurso
     * @returns {Promise<void>}
     */
    async adicionarCompartilhamento(tipo, recursoId, userId, role, ownerId) {
        if (!tipo || !recursoId || !userId || !role) {
            throw new Error('Parâmetros obrigatórios não fornecidos');
        }
        
        if (role !== 'viewer' && role !== 'editor') {
            throw new Error('Role inválida. Deve ser "viewer" ou "editor"');
        }
        
        // Para sprints, atualiza diretamente
        if (tipo === 'sprint') {
            const sprint = this.appState.getSprint(recursoId);
            if (!sprint) {
                throw new Error('Sprint não encontrada');
            }
            
            // Verifica se o usuário é o owner
            if (sprint.ownerId !== ownerId) {
                throw new Error('Apenas o proprietário pode compartilhar a sprint');
            }
            
            // Atualiza sharedWith e sharedWithIds
            const sharedWith = sprint.sharedWith || {};
            const sharedWithIds = sprint.sharedWithIds || [];
            
            sharedWith[userId] = role;
            if (!sharedWithIds.includes(userId)) {
                sharedWithIds.push(userId);
            }
            
            await this.firestore.update(SPRINT_COLLECTION, recursoId, {
                sharedWith,
                sharedWithIds
            });
        } else {
            // Para tarefas e cenários, precisa atualizar dentro da sprint
            throw new Error('Compartilhamento de tarefas e cenários ainda não implementado');
        }
    }
    
    /**
     * Atualiza a role de um usuário no compartilhamento
     * @param {string} tipo - Tipo do recurso
     * @param {string} recursoId - ID do recurso
     * @param {string} userId - ID do usuário
     * @param {string} newRole - Nova role ('viewer' ou 'editor')
     * @param {string} ownerId - ID do proprietário
     * @returns {Promise<void>}
     */
    async atualizarRoleCompartilhamento(tipo, recursoId, userId, newRole, ownerId) {
        if (!tipo || !recursoId || !userId || !newRole) {
            throw new Error('Parâmetros obrigatórios não fornecidos');
        }
        
        if (newRole !== 'viewer' && newRole !== 'editor') {
            throw new Error('Role inválida. Deve ser "viewer" ou "editor"');
        }
        
        if (tipo === 'sprint') {
            const sprint = this.appState.getSprint(recursoId);
            if (!sprint) {
                throw new Error('Sprint não encontrada');
            }
            
            if (sprint.ownerId !== ownerId) {
                throw new Error('Apenas o proprietário pode atualizar permissões');
            }
            
            // Garante que sharedWith seja um objeto válido
            let sharedWith = sprint.sharedWith;
            if (!sharedWith || typeof sharedWith !== 'object' || Array.isArray(sharedWith)) {
                sharedWith = {};
            } else {
                sharedWith = { ...sharedWith };
            }
            
            if (!sharedWith[userId]) {
                throw new Error('Usuário não está compartilhado neste recurso');
            }
            
            sharedWith[userId] = newRole;
            
            await this.firestore.update(SPRINT_COLLECTION, recursoId, {
                sharedWith
            });
        } else {
            throw new Error('Atualização de role para tarefas e cenários ainda não implementado');
        }
    }
    
    /**
     * Remove um usuário do compartilhamento
     * @param {string} tipo - Tipo do recurso
     * @param {string} recursoId - ID do recurso
     * @param {string} userId - ID do usuário a ser removido
     * @param {string} ownerId - ID do proprietário
     * @returns {Promise<void>}
     */
    async removerCompartilhamento(tipo, recursoId, userId, ownerId) {
        if (!tipo || !recursoId || !userId) {
            throw new Error('Parâmetros obrigatórios não fornecidos');
        }
        
        if (tipo === 'sprint') {
            const sprint = this.appState.getSprint(recursoId);
            if (!sprint) {
                throw new Error('Sprint não encontrada');
            }
            
            if (sprint.ownerId !== ownerId) {
                throw new Error('Apenas o proprietário pode remover compartilhamento');
            }
            
            const sharedWith = sprint.sharedWith || {};
            const sharedWithIds = sprint.sharedWithIds || [];
            
            delete sharedWith[userId];
            const index = sharedWithIds.indexOf(userId);
            if (index > -1) {
                sharedWithIds.splice(index, 1);
            }
            
            await this.firestore.update(SPRINT_COLLECTION, recursoId, {
                sharedWith,
                sharedWithIds
            });
        } else {
            throw new Error('Remoção de compartilhamento para tarefas e cenários ainda não implementado');
        }
    }
    
    /**
     * Verifica se um usuário tem permissão de edição em um recurso
     * @param {Object} recurso - Recurso (sprint, tarefa, cenário)
     * @param {string} userId - ID do usuário
     * @returns {boolean}
     */
    podeEditar(recurso, userId) {
        if (!recurso || !userId) return false;
        
        // Owner sempre pode editar
        if (recurso.ownerId === userId) return true;
        
        // Verifica se está compartilhado com role 'editor'
        const sharedWith = recurso.sharedWith || {};
        return sharedWith[userId] === 'editor';
    }
    
    /**
     * Verifica se um usuário tem permissão de visualização em um recurso
     * @param {Object} recurso - Recurso (sprint, tarefa, cenário)
     * @param {string} userId - ID do usuário
     * @returns {boolean}
     */
    podeVisualizar(recurso, userId) {
        if (!recurso || !userId) return false;
        
        // Owner sempre pode visualizar
        if (recurso.ownerId === userId) return true;
        
        // Verifica se está compartilhado (viewer ou editor)
        const sharedWithIds = recurso.sharedWithIds || [];
        return sharedWithIds.includes(userId);
    }
    
    /**
     * Transfere a propriedade de um recurso para outro usuário
     * @param {string} tipo - Tipo do recurso
     * @param {string} recursoId - ID do recurso
     * @param {string} novoOwnerId - ID do novo proprietário
     * @param {string} currentOwnerId - ID do proprietário atual
     * @returns {Promise<void>}
     */
    async transferirPropriedade(tipo, recursoId, novoOwnerId, currentOwnerId) {
        if (!tipo || !recursoId || !novoOwnerId || !currentOwnerId) {
            throw new Error('Parâmetros obrigatórios não fornecidos');
        }
        
        if (novoOwnerId === currentOwnerId) {
            throw new Error('Você já é o proprietário deste recurso');
        }
        
        if (tipo === 'sprint') {
            const sprint = this.appState.getSprint(recursoId);
            if (!sprint) {
                throw new Error('Sprint não encontrada');
            }
            
            if (sprint.ownerId !== currentOwnerId) {
                throw new Error('Apenas o proprietário pode transferir a propriedade');
            }
            
            // Garante que sharedWith e sharedWithIds sejam objetos/arrays válidos
            let sharedWith = sprint.sharedWith;
            if (!sharedWith || typeof sharedWith !== 'object' || Array.isArray(sharedWith)) {
                sharedWith = {};
            } else {
                sharedWith = { ...sharedWith };
            }
            
            let sharedWithIds = sprint.sharedWithIds;
            // Garante que sharedWithIds seja um array válido
            if (!Array.isArray(sharedWithIds)) {
                // Se for objeto (do Realtime Database), converte para array
                if (sharedWithIds && typeof sharedWithIds === 'object') {
                    sharedWithIds = Object.keys(sharedWithIds).map(key => sharedWithIds[key]);
                } else {
                    sharedWithIds = [];
                }
            } else {
                sharedWithIds = [...sharedWithIds];
            }
            
            // Remove o antigo owner do sharedWith se estiver lá
            delete sharedWith[currentOwnerId];
            sharedWithIds = sharedWithIds.filter(uid => uid !== currentOwnerId && uid !== null && uid !== undefined);
            
            // Adiciona o antigo owner como editor
            sharedWith[currentOwnerId] = 'editor';
            if (!sharedWithIds.includes(currentOwnerId)) {
                sharedWithIds.push(currentOwnerId);
            }
            
            // Transfere propriedade
            await this.firestore.update(SPRINT_COLLECTION, recursoId, {
                ownerId: novoOwnerId,
                sharedWith: sharedWith,
                sharedWithIds: sharedWithIds.length > 0 ? sharedWithIds : [],
                updatedAt: new Date().toISOString(),
                updatedBy: currentOwnerId
            });
        } else {
            throw new Error('Transferência de propriedade para outros tipos ainda não implementado');
        }
    }
}

// Exporta uma instância singleton (será inicializada no main.js)
export let sharingService = null;

/**
 * Inicializa o serviço de compartilhamento
 * @param {AppState} appState - Instância do AppState
 * @param {FirestoreService} firestoreService - Instância do FirestoreService
 */
export function initSharingService(appStateInstance, firestoreServiceInstance) {
    sharingService = new SharingService(appStateInstance, firestoreServiceInstance);
    return sharingService;
}

