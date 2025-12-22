// =================================================================
// MÓDULO: SINCRONIZAÇÃO DE SPRINTS COM FIRESTORE
// =================================================================

import { 
    db,
    collection, 
    query, 
    where, 
    onSnapshot 
} from '../../config/firebase.js';
import { SPRINT_COLLECTION } from '../../config/constants.js';
import { logger } from '../../utils/logger.js';

/**
 * Gerencia sincronização de sprints com Firestore
 */
class SprintSync {
    constructor(appState, firestoreService, currentUser, renderizarUI) {
        this.appState = appState;
        this.firestoreService = firestoreService;
        this.currentUser = currentUser;
        this.renderizarUI = renderizarUI;
        this.unsubscribeSprints = null;
        this.unsubscribe1 = null;
        this.unsubscribe2 = null;
    }
    
    /**
     * Configura listener em tempo real para sincronizar sprints
     * @param {Function} onSprintsUpdated - Callback quando sprints são atualizadas
     */
    subscribe(onSprintsUpdated = null) {
        // Remove listener anterior se existir
        this.unsubscribe();
        
        // Se não há usuário autenticado, limpa estado
        if (!this.currentUser || !this.currentUser.uid) {
            this.appState.setSprints([]);
            if (this.renderizarUI) {
                this.renderizarUI();
            }
            return;
        }
        
        // Pequeno delay para garantir que subscription anterior foi removida
        setTimeout(() => {
            // Verifica novamente se ainda há usuário autenticado
            if (!this.currentUser || !this.currentUser.uid) {
                return;
            }
            
            try {
                // Usa firestoreService se disponível
                if (this.firestoreService && this.firestoreService.subscribe) {
                    this.subscribeWithService(onSprintsUpdated);
                } else {
                    // Fallback: usa Firebase diretamente
                    this.subscribeWithFirebase(onSprintsUpdated);
                }
            } catch (error) {
                logger.error('Erro ao criar subscription de sprints:', error);
                
                // Retry em caso de erro específico
                if (error.message?.includes('Target ID already exists')) {
                    setTimeout(() => {
                        if (this.currentUser && this.currentUser.uid) {
                            this.subscribe(onSprintsUpdated);
                        }
                    }, 2000);
                }
            }
        }, 100);
    }
    
    /**
     * Subscribe usando FirestoreService
     * @param {Function} onSprintsUpdated - Callback
     */
    subscribeWithService(onSprintsUpdated) {
        // Query 1: Sprints onde o usuário é owner
        const unsubscribe1 = this.firestoreService.subscribe(
            SPRINT_COLLECTION,
            (sprints) => {
                this.processSprints(sprints, onSprintsUpdated);
            },
            (error) => {
                logger.error('Erro na subscription de sprints (owner):', error);
            },
            {
                where: [
                    { field: 'ownerId', operator: '==', value: this.currentUser.uid }
                ]
            }
        );
        
        // Query 2: Sprints compartilhadas
        const unsubscribe2 = this.firestoreService.subscribe(
            SPRINT_COLLECTION,
            (sprints) => {
                this.processSprints(sprints, onSprintsUpdated);
            },
            (error) => {
                logger.error('Erro na subscription de sprints (shared):', error);
            },
            {
                where: [
                    { field: 'sharedWithIds', operator: 'array-contains', value: this.currentUser.uid }
                ]
            }
        );
        
        this.unsubscribe1 = unsubscribe1;
        this.unsubscribe2 = unsubscribe2;
        this.unsubscribeSprints = () => {
            if (unsubscribe1) unsubscribe1();
            if (unsubscribe2) unsubscribe2();
        };
    }
    
    /**
     * Subscribe usando Firebase diretamente (fallback)
     * @param {Function} onSprintsUpdated - Callback
     */
    subscribeWithFirebase(onSprintsUpdated) {
        // Query 1: Sprints onde o usuário é owner
        const query1 = query(
            collection(db, SPRINT_COLLECTION),
            where('ownerId', '==', this.currentUser.uid)
        );
        
        // Query 2: Sprints compartilhadas
        const query2 = query(
            collection(db, SPRINT_COLLECTION),
            where('sharedWithIds', 'array-contains', this.currentUser.uid)
        );
        
        let allSprints = [];
        
        const processCombinedResults = () => {
            // Remove duplicatas
            const uniqueSprints = Array.from(
                new Map(allSprints.map(s => [s.id, s])).values()
            );
            this.processSprints(uniqueSprints, onSprintsUpdated);
        };
        
        this.unsubscribe1 = onSnapshot(query1, (snapshot) => {
            const ownerSprints = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            allSprints = allSprints.filter(s => s.ownerId !== this.currentUser.uid);
            allSprints.push(...ownerSprints);
            processCombinedResults();
        }, (error) => {
            logger.error('Erro na subscription de sprints (owner):', error);
        });
        
        this.unsubscribe2 = onSnapshot(query2, (snapshot) => {
            const sharedSprints = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            allSprints = allSprints.filter(s => {
                const sharedIds = s.sharedWithIds || [];
                return !sharedIds.includes(this.currentUser.uid) || s.ownerId === this.currentUser.uid;
            });
            sharedSprints.forEach(s => {
                if (s.ownerId !== this.currentUser.uid) {
                    allSprints.push(s);
                }
            });
            processCombinedResults();
        }, (error) => {
            logger.error('Erro na subscription de sprints (shared):', error);
        });
        
        this.unsubscribeSprints = () => {
            if (this.unsubscribe1) this.unsubscribe1();
            if (this.unsubscribe2) this.unsubscribe2();
        };
    }
    
    /**
     * Processa sprints recebidas
     * @param {Array} sprintsData - Dados das sprints
     * @param {Function} onSprintsUpdated - Callback
     */
    processSprints(sprintsData, onSprintsUpdated) {
        // Valida usuário autenticado
        if (!this.currentUser || !this.currentUser.uid) {
            this.appState.setSprints([]);
            if (this.renderizarUI) {
                this.renderizarUI();
            }
            return;
        }
        
        // Filtra sprints excluídas
        const sprintsAtivas = sprintsData.filter(s => !s.excluida);
        
        // Atualiza AppState
        this.appState.setSprints(sprintsAtivas);
        
        // Callback customizado se fornecido
        if (onSprintsUpdated) {
            onSprintsUpdated(sprintsAtivas);
        } else if (this.renderizarUI) {
            // Renderiza UI apenas se view de editar cenário não estiver aberta
            const viewEditarCenario = document.getElementById('view-editar-cenario');
            const isViewEditarCenarioAberta = viewEditarCenario && 
                !viewEditarCenario.classList.contains('hidden');
            
            if (!isViewEditarCenarioAberta) {
                this.renderizarUI();
            }
        }
    }
    
    /**
     * Cancela subscription
     */
    unsubscribe() {
        if (this.unsubscribeSprints) {
            try {
                this.unsubscribeSprints();
            } catch (e) {
                logger.warn('Erro ao fazer unsubscribe de sprints:', e);
            }
            this.unsubscribeSprints = null;
        }
        
        if (this.unsubscribe1) {
            try {
                this.unsubscribe1();
            } catch (e) {
                // Ignora
            }
            this.unsubscribe1 = null;
        }
        
        if (this.unsubscribe2) {
            try {
                this.unsubscribe2();
            } catch (e) {
                // Ignora
            }
            this.unsubscribe2 = null;
        }
    }
    
    /**
     * Atualiza referência do usuário atual
     * @param {User|null} user - Usuário atual
     */
    setCurrentUser(user) {
        this.currentUser = user;
        
        // Se usuário mudou, recria subscription
        if (user && user.uid) {
            this.subscribe();
        } else {
            this.unsubscribe();
            this.appState.setSprints([]);
        }
    }
}

/**
 * Cria instância de SprintSync
 * @param {Object} dependencies - Dependências
 * @returns {SprintSync} Instância
 */
export function createSprintSync(dependencies) {
    const {
        appState,
        firestoreService,
        currentUser,
        renderizarUI
    } = dependencies;
    
    return new SprintSync(appState, firestoreService, currentUser, renderizarUI);
}

