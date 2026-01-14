// =================================================================
// 1. CONFIGURAÇÃO E INICIALIZAÇÃO DO FIREBASE
// =================================================================

// Importa módulos refatorados (disponibilizados via main.js)
// Estes serviços são inicializados em js/main.js e disponibilizados via window
let appState, firestoreService, authService, sprintService, sharingService;
if (window.appState) {
    appState = window.appState;
    firestoreService = window.firestoreService;
    authService = window.authService;
    sprintService = window.sprintService;
    sharingService = window.sharingService;
}

// Importa constantes e utilitários dos módulos refatorados
import { gerarId, escapeHtml, sanitizeFileName, escapeCsvField, reatribuirIdsCenarios } from './js/utils/helpers.js';
import { validarEmail, validarSenha, validarConfirmacaoEmail, validarConfirmacaoSenha } from './js/utils/validators.js';
import { mostrarModalSucesso, mostrarModalErro, mostrarModalAviso, mostrarModalInfo, fecharModalNotificacao } from './js/utils/notifications.js';
import { showToast } from './js/utils/toast.js';
import { SPRINT_COLLECTION, USERS_COLLECTION, TEAMS_COLLECTION, LOGS_COLLECTION, DOCUMENTS_COLLECTION, BIBLIOTECAS_COLLECTION, TIPTAP_DOCUMENTS_COLLECTION, TIPTAP_FOLDERS_COLLECTION, STATUS_MAP, SUPPORT_EMAIL } from './js/config/constants.js';
// Importa utilitários de performance
import { debounce, throttle, rafThrottle } from './js/utils/performance.js';

// Importa módulos refatorados
import { mostrarView as mostrarViewModule } from './js/modules/ui/index.js';
import { 
    setupLoginListeners as setupLoginListenersModule,
    setupForgotPasswordListeners as setupForgotPasswordListenersModule,
    setupResetPasswordListeners as setupResetPasswordListenersModule
} from './js/modules/auth/index.js';
// Importa error handler e code splitting
import { setupGlobalErrorHandler, handleError, withErrorHandling } from './js/modules/error-handler.js';
import { preloadCriticalModules } from './js/modules/code-splitting.js';
// Importa outras novas implementações
import { initErrorReporting } from './js/utils/error-reporting.js';
import { initHealthChecks } from './js/utils/health-check.js';
import { initPerformanceMetrics } from './js/utils/performance-metrics.js';
import { initUserBehaviorTracking } from './js/utils/user-behavior.js';
import { 
    adicionarSprint as adicionarSprintModule, 
    excluirSprint as excluirSprintModule, 
    restaurarSprint as restaurarSprintModule,
    atualizarTituloSprint as atualizarTituloSprintModule,
    abrirModalSprint as abrirModalSprintModule,
    fecharModalSprint as fecharModalSprintModule,
    setupSprintListeners as setupSprintListenersModule
} from './js/modules/sprints/index.js';
import {
    adicionarTarefa as adicionarTarefaModule,
    excluirTarefa as excluirTarefaModule,
    atualizarTituloTarefa as atualizarTituloTarefaModule,
    abrirModalTarefa as abrirModalTarefaModule,
    fecharModalTarefa as fecharModalTarefaModule
} from './js/modules/tasks/index.js';
import {
    salvarCenario as salvarCenarioModule,
    excluirCenario as excluirCenarioModule,
    abrirModalCenario as abrirModalCenarioModule,
    fecharModalCenario as fecharModalCenarioModule
} from './js/modules/scenarios/index.js';
import {
    renderizarDashboard as renderizarDashboardModule
} from './js/modules/dashboard/index.js';
import {
    adicionarRegistroTempo as adicionarRegistroTempoModule,
    editarRegistroTempo as editarRegistroTempoModule,
    excluirRegistroTempo as excluirRegistroTempoModule,
    renderizarTelaTempoGasto as renderizarTelaTempoGastoModule,
    renderizarListaRegistros as renderizarListaRegistrosModule,
    calcularEstatisticas as calcularEstatisticasModule,
    exportarParaCSV as exportarParaCSVModule,
    exportarParaJSON as exportarParaJSONModule
} from './js/modules/time-tracking/index.js';

// Importa auth e funções do Firestore do módulo de configuração do Firebase (já inicializado)
// db não é mais necessário pois usamos firestoreService (que agora usa Realtime Database)
import { auth, db, getDoc, doc } from './js/config/firebase.js';
// Importa serviço de upload de imagens
import { imageUploadService } from './js/services/ImageUploadService.js';

// Importa funções do Firestore necessárias para queries filtradas
import { 
    collection, 
    query, 
    where, 
    onSnapshot,
    addDoc,
    updateDoc,
    doc as docFn
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Importa funções do Auth
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    fetchSignInMethodsForEmail,
    linkWithCredential,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    updateEmail,
    updatePassword,
    EmailAuthProvider,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    confirmPasswordReset,
    verifyPasswordResetCode
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// =================================================================
// SISTEMA DE DEBUG CONDICIONAL
// =================================================================
// Define modo debug (pode ser controlado via localStorage ou variável de ambiente)
const DEBUG_MODE = localStorage.getItem('controlqa_debug') === 'true' || false;

// Função helper para logs de debug
const debugLog = (...args) => {
    if (DEBUG_MODE) {
        console.log('[DEBUG]', ...args);
    }
};

// Função helper para logs de desenvolvimento (sempre removidos em produção)
const devLog = () => {
    // Função vazia - logs de desenvolvimento devem ser removidos
};

// Suprime erros do console relacionados a domínio não autorizado do Firebase
(function() {
    const originalError = console.error;
    console.error = function(...args) {
        const message = args.join(' ');
        // Suprime erros de domínio não autorizado do Firebase
        if (message.includes('auth/unauthorized-domain') || 
            message.includes('Firebase: Error (auth/unauthorized-domain)') ||
            (args[0] && typeof args[0] === 'string' && args[0].includes('unauthorized-domain'))) {
            // Suprime silenciosamente ou mostra warning menos intrusivo
            console.warn('Firebase OAuth: Domínio não autorizado. Use email/senha para login ou configure o domínio no Firebase Console.');
            return;
        }
        // Suprime erros de Cross-Origin-Opener-Policy do Firebase OAuth
        if (message.includes('Cross-Origin-Opener-Policy') || 
            message.includes('window.closed') ||
            message.includes('policy would block') ||
            (args[0] && typeof args[0] === 'string' && 
             (args[0].includes('popup.ts') || args[0].includes('Cross-Origin')))) {
            // Suprime silenciosamente - é um erro conhecido do Firebase OAuth em alguns ambientes
            return;
        }
        originalError.apply(console, args);
    };
    
    // Intercepta erros não capturados relacionados ao Firebase OAuth
    window.addEventListener('error', function(e) {
        const message = e.message || '';
        const source = e.filename || e.target?.src || '';
        
        // Suprime erros de domínio não autorizado
        if (message.includes('auth/unauthorized-domain') || 
            message.includes('unauthorized-domain')) {
            e.preventDefault();
            e.stopPropagation();
            return true;
        }
        
        // Suprime erros de Cross-Origin-Opener-Policy do Firebase OAuth
        if (message.includes('Cross-Origin-Opener-Policy') || 
            message.includes('window.closed') ||
            message.includes('policy would block') ||
            source.includes('popup.ts') ||
            (source.includes('firebase') && message.includes('Cross-Origin'))) {
            e.preventDefault();
            e.stopPropagation();
            return true;
        }
        
        // Suprime violações de Permissions Policy
        if (message.includes('Permissions policy violation') ||
            message.includes('[Violation] Permissions policy violation')) {
            e.preventDefault();
            e.stopPropagation();
            return true;
        }
    }, true);
    
    // Intercepta promessas rejeitadas relacionadas ao Firebase OAuth
    window.addEventListener('unhandledrejection', function(e) {
        const message = e.reason?.message || String(e.reason || '');
        if (message.includes('Cross-Origin-Opener-Policy') || 
            message.includes('window.closed')) {
            e.preventDefault();
            return true;
        }
    });
    
    // Suprime violações de permissões no console
    const originalWarn = console.warn;
    console.warn = function(...args) {
        const message = args.join(' ');
        // Suprime violações de permissões relacionadas a unload
        if ((message.includes('Permissions policy violation') && 
             message.includes('unload')) ||
            message.includes('[Violation] Permissions policy violation: unload')) {
            // Suprime silenciosamente - já tratado via meta tag
            return;
        }
        // Suprime avisos de Cross-Origin-Opener-Policy do Firebase
        if (message.includes('Cross-Origin-Opener-Policy') ||
            message.includes('window.closed')) {
            // Suprime silenciosamente - é um aviso conhecido do Firebase OAuth
            return;
        }
        originalWarn.apply(console, args);
    };
})();

// Constantes agora importadas de js/config/constants.js
// (SPRINT_COLLECTION, USERS_COLLECTION, TEAMS_COLLECTION, LOGS_COLLECTION, etc.)

// =================================================================
// 2. GERENCIAMENTO DE ESTADO LOCAL E UTILS
// =================================================================

// Usa o estado gerenciado pelo AppState
// Mantém variáveis locais para compatibilidade com código existente
let estado = []; // Array de Sprints sincronizado com o Firestore (alias para appState.sprints)
let sprintsExcluidas = []; // Array de Sprints excluídas (soft delete)
let mostrarLixeira = false; // Controla se está mostrando sprints ativas ou lixeira
let sprintSelecionadaId = null; // Alias para appState.selectedSprintId
let tarefaSelecionadaId = null; // Alias para appState.selectedTarefaId
let currentUser = null; // Alias para appState.currentUser
let currentUserProfile = null; // Alias para appState.currentUserProfile
let chartStatus = null;
let cenarioFormInitialState = null; // Estado inicial do formulário de cenário para detectar mudanças
let chartSprints = null;
let releaseEditor = null; // Instância do Toast UI Editor
let tiptapEditor = null; // Instância do editor TipTap
let tiptapDocumentId = null; // ID do documento sendo editado no TipTap
let tiptapDocumentsList = []; // Lista de documentos TipTap do usuário
let unsubscribeTipTapDocuments = null; // Unsubscribe listener da biblioteca
let tiptapFoldersList = []; // Lista de pastas TipTap do usuário
let unsubscribeTipTapFolders = null; // Unsubscribe listener de pastas
let pastaAtualId = null; // ID da pasta atual sendo visualizada (null = raiz)
let bibliotecas = []; // Lista de bibliotecas do usuário
let unsubscribeBibliotecas = null; // Unsubscribe listener de bibliotecas
let unsubscribeDocumentosBiblioteca = null; // Unsubscribe listener de documentos de uma biblioteca específica

// Funções helper que usam appState internamente
/**
 * Obtém uma sprint pelo ID
 * @param {string} id - ID da sprint
 * @returns {Object|null} Sprint encontrada ou null
 */
const getSprint = (id) => appState.getSprint(id);

/**
 * Obtém uma tarefa pelo ID da sprint e ID da tarefa
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @returns {Object|null} Tarefa encontrada ou null
 */
const getTarefa = (sprintId, tarefaId) => appState.getTarefa(sprintId, tarefaId);

/**
 * Obtém um cenário pelo ID da sprint, ID da tarefa e ID do cenário
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {string} cenarioId - ID do cenário
 * @returns {Object|null} Cenário encontrado ou null
 */
const getCenario = (sprintId, tarefaId, cenarioId) => appState.getCenario(sprintId, tarefaId, cenarioId);

// =================================================================
// 3. FUNÇÕES DE SINCRONIZAÇÃO COM O FIRESTORE
// =================================================================

/**
 * @function subscribeToSprints
 * Configura um listener em tempo real para sincronizar a coleção 'sprints'.
 */
let unsubscribeSprints = null; // Guarda a função de unsubscribe

const subscribeToSprints = () => {
    // Remove listener anterior se existir e aguarda um pouco para garantir que foi limpo
    if (unsubscribeSprints) {
        try {
            unsubscribeSprints();
        } catch (e) {
            // Ignora erros ao fazer unsubscribe
        }
        unsubscribeSprints = null;
    }
    
    // Se não há usuário autenticado, não faz query
    if (!currentUser || !currentUser.uid) {
        estado = [];
        renderizarUI();
        return;
    }
    
    // Pequeno delay para garantir que a subscription anterior foi completamente removida
    setTimeout(() => {
        // Verifica novamente se ainda há usuário autenticado (pode ter mudado durante o delay)
        if (!currentUser || !currentUser.uid) {
            return;
        }
        
        // Query para buscar sprints onde o usuário é owner OU está em sharedWithIds
        // Usamos query simples - as regras de segurança do Firestore já filtram no servidor
        // e fazemos filtro adicional no cliente para garantir
        
        // Callback para processar dados das sprints
        const processSprints = (sprintsData) => {
            // Valida que temos um usuário autenticado
            if (!currentUser || !currentUser.uid) {
                console.warn('[subscribeToSprints] Usuário não autenticado, limpando sprints');
                appState.sprints = [];
                renderizarUI();
                return;
            }
            
            // 1. Separa sprints ativas e excluídas
            // Verifica excluida de forma mais robusta (pode ser true, "true", ou undefined/null)
            let sprintsAtivas = sprintsData.filter(s => !s.excluida || s.excluida === false);
            let sprintsExcluidasTemp = sprintsData.filter(s => s.excluida === true || s.excluida === "true");
            
            // 2. Filtra por permissões (owner ou compartilhado) - para sprints ativas
            // Filtro adicional de segurança no cliente (já filtrado no servidor, mas garantimos aqui)
            sprintsAtivas = sprintsAtivas.filter(s => {
                const ownerId = s.ownerId;
                const sharedWithIds = s.sharedWithIds || [];
                const isOwner = ownerId === currentUser.uid;
                const isShared = Array.isArray(sharedWithIds) && sharedWithIds.includes(currentUser.uid);
                return isOwner || isShared;
            });
            
            // 3. Filtra sprints excluídas por permissões (apenas owner pode ver suas sprints excluídas)
            sprintsExcluidasTemp = sprintsExcluidasTemp.filter(s => {
                return s.ownerId === currentUser.uid;
            });

            // 4. Aplica filtro final por permissões para sprints ativas
            if (currentUserProfile !== null) {
                estado = sprintsAtivas.filter(s => {
                    const isOwner = s.ownerId === currentUser.uid;
                    const isShared = (s.sharedWithIds || []).includes(currentUser.uid);
                    // Inclui se: é owner OU está compartilhada
                    return isOwner || isShared;
                });
                
                // Armazena sprints excluídas na variável global
                sprintsExcluidas = sprintsExcluidasTemp;
            } else {
                // Perfil ainda não carregado - aguarda
                estado = [];
                sprintsExcluidas = [];
                if (appState) {
                    appState.setSprints([]);
                }
                return;
            }
            
            // Atualiza appState com as sprints filtradas (apenas ativas)
            if (appState) {
                appState.setSprints(estado);
            }
            
            // Atualiza badge de contador da lixeira (usa a variável global atualizada)
            const badgeContador = document.getElementById('badge-lixeira-contador');
            const badgeContadorDashboard = document.getElementById('badge-lixeira-contador-dashboard');
            const count = sprintsExcluidas.length;
            
            if (badgeContador) {
                console.log('Atualizando badge com contagem:', count, 'sprints excluídas');
                if (count > 0) {
                    badgeContador.textContent = count > 99 ? '99+' : count;
                    badgeContador.classList.remove('hidden');
                } else {
                    badgeContador.classList.add('hidden');
                }
            }
            
            // Atualiza badge do dashboard também
            if (badgeContadorDashboard) {
                if (count > 0) {
                    badgeContadorDashboard.textContent = count > 99 ? '99+' : count;
                    badgeContadorDashboard.classList.remove('hidden');
                } else {
                    badgeContadorDashboard.classList.add('hidden');
                }
            }
            
            // Se estiver na lixeira, atualiza a renderização
            if (mostrarLixeira) {
                renderizarSprints();
            }
            
            // 3. Garante que a Sprint/Tarefa selecionada ainda exista
            if (sprintSelecionadaId && !getSprint(sprintSelecionadaId)) {
                sprintSelecionadaId = null;
                tarefaSelecionadaId = null;
                if (appState) {
                    appState.selectSprint(null);
                }
            }
            if (sprintSelecionadaId && tarefaSelecionadaId && !getTarefa(sprintSelecionadaId, tarefaSelecionadaId)) {
                tarefaSelecionadaId = null;
                if (appState) {
                    appState.selectTarefa(null);
                }
            }

            // 4. Verifica se a view de editar cenário está aberta antes de re-renderizar
            const viewEditarCenario = document.getElementById('view-editar-cenario');
            const isViewEditarCenarioAberta = viewEditarCenario && !viewEditarCenario.classList.contains('hidden');
            
            // 4.1. Re-renderiza a UI apenas se a view de editar cenário NÃO estiver aberta
            // Isso evita que a view seja fechada automaticamente quando há atualizações via onSnapshot
            if (!isViewEditarCenarioAberta) {
                renderizarUI();
            } else {
                // Se a view de editar cenário está aberta, apenas atualiza o que é necessário
                // sem chamar renderizarUI() que pode fechar a view
                const viewCenarios = document.getElementById('view-cenarios');
                if (viewCenarios && !viewCenarios.classList.contains('hidden')) {
                    // Se estiver na view de cenários, atualiza apenas os cenários
                    renderizarCenarios();
                } else {
                    // Se estiver em outra view, atualiza apenas sprints e tarefas
                    renderizarSprints();
                    renderizarTarefas();
                }
            }
            
            // 4.2. Atualiza o campo cenario-status-view se a view de edição estiver aberta
            atualizarStatusViewSeDadosMudaram();
            
            // 5. Se estiver na view-app, renderiza o dashboard também
            const viewApp = document.getElementById('view-app');
            if (viewApp && !viewApp.classList.contains('hidden')) {
                renderizarSprintsDashboard();
            }
            
            if (!document.getElementById('view-dashboard').classList.contains('hidden')) {
                renderizarDashboard();
            }
        };
        
        // Error callback
        const handleError = (error) => {
            // Trata erros específicos
            if (error.code === 'failed-precondition' || 
                error.message?.includes('Target ID already exists')) {
                // Erro de múltiplas subscriptions - tenta recriar após um delay
                // Log apenas em modo debug (comentado para produção)
                // console.warn('Firestore: Subscription duplicada detectada, recriando...');
                unsubscribeSprints = null;
                setTimeout(() => {
                    if (currentUser && currentUser.uid) {
                        subscribeToSprints();
                    }
                }, 1000);
                return;
            }
            
            // Trata erros offline
            if (error.code === 'unavailable' || 
                error.message?.includes('client is offline') ||
                error.message?.includes('Failed to get document because the client is offline')) {
                // Cliente offline - não é um erro crítico, apenas avisa
                // Log apenas em modo debug (comentado para produção)
                // console.warn('Firestore: Cliente offline. Dados serão sincronizados quando a conexão voltar.');
                return;
            }
            
            // Outros erros são logados apenas se forem críticos
            // Log apenas em modo debug (comentado para produção)
            // console.error("Erro ao sincronizar com Firestore:", error);
        };
        
        try {
            // Usa firestoreService se disponível, senão usa implementação legada
            if (firestoreService && firestoreService.subscribe) {
                // Cria queries separadas para ownerId e sharedWithIds (Firestore não suporta OR diretamente)
                // Query 1: Sprints onde o usuário é owner
                const query1 = query(
                    collection(db, SPRINT_COLLECTION),
                    where('ownerId', '==', currentUser.uid)
                );
                
                // Query 2: Sprints onde o usuário está em sharedWithIds
                const query2 = query(
                    collection(db, SPRINT_COLLECTION),
                    where('sharedWithIds', 'array-contains', currentUser.uid)
                );
                
                // Combina os resultados das duas queries
                let allSprints = [];
                let unsubscribe1 = null;
                let unsubscribe2 = null;
                
                const processCombinedResults = () => {
                    // Remove duplicatas (caso uma sprint tenha o usuário como owner E em sharedWithIds)
                    const uniqueSprints = Array.from(
                        new Map(allSprints.map(s => [s.id, s])).values()
                    );
                    processSprints(uniqueSprints);
                };
                
                unsubscribe1 = onSnapshot(query1, (snapshot) => {
                    const ownerSprints = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    // Atualiza sprints do owner
                    allSprints = allSprints.filter(s => s.ownerId !== currentUser.uid);
                    allSprints.push(...ownerSprints);
                    processCombinedResults();
                }, handleError);
                
                unsubscribe2 = onSnapshot(query2, (snapshot) => {
                    const sharedSprints = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    // Atualiza sprints compartilhadas (remove as antigas e adiciona as novas)
                    allSprints = allSprints.filter(s => {
                        const sharedIds = s.sharedWithIds || [];
                        return !sharedIds.includes(currentUser.uid) || s.ownerId === currentUser.uid;
                    });
                    // Adiciona apenas sprints compartilhadas (não owner)
                    sharedSprints.forEach(s => {
                        if (s.ownerId !== currentUser.uid) {
                            allSprints.push(s);
                        }
                    });
                    processCombinedResults();
                }, handleError);
                
                // Retorna função para cancelar ambas as subscriptions
                unsubscribeSprints = () => {
                    if (unsubscribe1) unsubscribe1();
                    if (unsubscribe2) unsubscribe2();
                };
            } else {
                // Fallback para implementação legada - também filtra por usuário
                // Query 1: Sprints onde o usuário é owner
                const query1 = query(
                    collection(db, SPRINT_COLLECTION),
                    where('ownerId', '==', currentUser.uid)
                );
                
                // Query 2: Sprints onde o usuário está em sharedWithIds
                const query2 = query(
                    collection(db, SPRINT_COLLECTION),
                    where('sharedWithIds', 'array-contains', currentUser.uid)
                );
                
                let allSprints = [];
                let unsubscribe1 = null;
                let unsubscribe2 = null;
                
                const processCombinedResults = () => {
                    // Remove duplicatas
                    const uniqueSprints = Array.from(
                        new Map(allSprints.map(s => [s.id, s])).values()
                    );
                    processSprints(uniqueSprints);
                };
                
                unsubscribe1 = onSnapshot(query1, (snapshot) => {
                    const ownerSprints = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    allSprints = allSprints.filter(s => s.ownerId !== currentUser.uid);
                    allSprints.push(...ownerSprints);
                    processCombinedResults();
                }, handleError);
                
                unsubscribe2 = onSnapshot(query2, (snapshot) => {
                    const sharedSprints = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    allSprints = allSprints.filter(s => {
                        const sharedIds = s.sharedWithIds || [];
                        return !sharedIds.includes(currentUser.uid) || s.ownerId === currentUser.uid;
                    });
                    sharedSprints.forEach(s => {
                        if (s.ownerId !== currentUser.uid) {
                            allSprints.push(s);
                        }
                    });
                    processCombinedResults();
                }, handleError);
                
                unsubscribeSprints = () => {
                    if (unsubscribe1) unsubscribe1();
                    if (unsubscribe2) unsubscribe2();
                };
            }
        } catch (error) {
            // Erro ao criar subscription
            if (error.message?.includes('Target ID already exists')) {
                // Log apenas em modo debug (comentado para produção)
                // console.warn('Firestore: Tentando recriar subscription após erro de ID duplicado...');
                setTimeout(() => {
                    if (currentUser && currentUser.uid) {
                        subscribeToSprints();
                    }
                }, 2000);
            } else {
                // Log apenas erros críticos
                // console.error('Erro ao criar subscription do Firestore:', error);
            }
        }
    }, 100); // Delay de 100ms para garantir que unsubscribe anterior foi processado
};


/**
 * @function adicionarSprint
 * Adiciona uma nova Sprint ao Firestore.
 * Usa módulo refatorado com dependency injection
 */
/**
 * Adiciona uma nova Sprint ao sistema
 * @param {string} nome - Nome da sprint a ser criada
 * @param {boolean} [askUser=true] - Se deve pedir confirmação ao usuário (mantido por compatibilidade)
 * @returns {Promise<void>}
 * @throws {Error} Se houver erro ao criar a sprint
 */
const adicionarSprint = async (nome, askUser = true) => {
    let nomeSprint = nome;
    if (askUser) {
        // Modal passa askUser=false; mantido apenas por compatibilidade
    }
    
    if (!nomeSprint || !nomeSprint.trim()) {
        return;
    }
    
    // Prepara dependências para o módulo
    const dependencies = {
        sprintService,
        firestoreService,
        currentUser,
        mostrarModalAviso,
        mostrarModalErro,
        SPRINT_COLLECTION,
        db,
        addDoc,
        collection
    };
    
    // Chama função do módulo
    await adicionarSprintModule(nomeSprint.trim(), dependencies);
};

/**
 * @function excluirSprint
 * Exclui uma Sprint usando soft delete e cria log da exclusão.
 * Usa módulo refatorado com dependency injection
 */
const excluirSprint = async (sprintId) => {
    // Prepara dependências para o módulo
    const dependencies = {
        getSprint,
        sprintService,
        firestoreService,
        currentUser,
        ehOwnerRecurso,
        atualizarUIOtimista,
        renderizarUI,
        mostrarModalAviso,
        mostrarModalErro,
        SPRINT_COLLECTION,
        LOGS_COLLECTION,
        db,
        updateDoc,
        doc,
        addDoc,
        collection
    };
    
    // Chama função do módulo
    await excluirSprintModule(sprintId, dependencies);
};

/**
 * @function restaurarSprint
 * Restaura uma Sprint excluída (reverte soft delete).
 * Usa módulo refatorado com dependency injection
 */
const restaurarSprint = async (sprintId) => {
    // Prepara dependências para o módulo
    const dependencies = {
        sprintsExcluidas,
        sprintService,
        firestoreService,
        currentUser,
        ehOwnerRecurso,
        atualizarUIOtimista,
        renderizarUI,
        mostrarModalAviso,
        mostrarModalErro,
        SPRINT_COLLECTION,
        db,
        updateDoc,
        doc
    };
    
    // Chama função do módulo
    await restaurarSprintModule(sprintId, dependencies);
};

/**
 * Atualiza o status de uma tarefa específica
 * @param {string} sprintId - ID da sprint que contém a tarefa
 * @param {string} tarefaId - ID da tarefa a ser atualizada
 * @param {string} novoStatus - Novo status ('pendente', 'aprovado', 'falhou')
 * @returns {Promise<void>}
 * @throws {Error} Se o status for inválido ou houver erro ao atualizar
 */
const atualizarStatusTarefa = async (sprintId, tarefaId, novoStatus) => {
    if (!['pendente', 'aprovado', 'falhou'].includes(novoStatus)) {
        console.error('Status inválido:', novoStatus);
        return;
    }
    
    const sprint = getSprint(sprintId);
    if (!sprint || !sprint.tarefas) {
        console.error('Sprint ou tarefas não encontradas');
        return;
    }
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa) {
        console.error('Tarefa não encontrada');
        return;
    }
    
    // Verifica se é apenas visualizador da tarefa (bloqueia edição)
    const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
    if (apenasVisualizadorTarefa) {
        mostrarModalAviso('Você não tem permissão para editar esta Tarefa. Você é apenas visualizador.', 'Permissão negada');
        return;
    }
    
    // Verifica permissões
    if (!podeEditarRecurso(sprint)) {
        mostrarModalAviso('Você não tem permissão para editar esta Sprint.', 'Permissão negada');
        return;
    }
    
    // Encontra a tarefa e atualiza o status
    const tarefasAtualizadas = sprint.tarefas.map(t => {
        if (t.id === tarefaId) {
            return { ...t, status: novoStatus };
        }
        return t;
    });
    
    // Verifica se a tarefa foi encontrada
    const tarefaAtualizada = tarefasAtualizadas.find(t => t.id === tarefaId);
    if (!tarefaAtualizada) {
        console.error('Tarefa não encontrada');
        return;
    }
    
    try {
        await atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
        // A UI será atualizada automaticamente via onSnapshot
    } catch (error) {
        console.error('Erro ao atualizar status da tarefa:', error);
        mostrarModalErro('Não foi possível atualizar o status da tarefa. Verifique a console.');
    }
};

// Torna a função global para ser acessível no HTML
window.atualizarStatusTarefa = atualizarStatusTarefa;

/**
 * Atualiza o status de um cenário específico
 * @param {string} sprintId - ID da sprint que contém a tarefa
 * @param {string} tarefaId - ID da tarefa que contém o cenário
 * @param {string} cenarioId - ID do cenário a ser atualizado
 * @param {string} novoStatus - Novo status ('pendente', 'em-progresso', 'aprovado', 'falhou')
 * @returns {Promise<void>}
 * @throws {Error} Se o status for inválido ou houver erro ao atualizar
 */
const atualizarStatusCenario = async (sprintId, tarefaId, cenarioId, novoStatus) => {
    if (!['pendente', 'em-progresso', 'aprovado', 'falhou'].includes(novoStatus)) {
        console.error('Status inválido:', novoStatus);
        return;
    }
    
    const sprint = getSprint(sprintId);
    if (!sprint || !sprint.tarefas) {
        console.error('Sprint ou tarefas não encontradas');
        return;
    }
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa || !tarefa.cenarios) {
        console.error('Tarefa ou cenários não encontrados');
        return;
    }
    
    // Verifica se é apenas visualizador da tarefa (bloqueia edição)
    const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
    if (apenasVisualizadorTarefa) {
        mostrarModalAviso('Você não tem permissão para editar cenários desta Tarefa. Você é apenas visualizador.', 'Permissão negada');
        return;
    }
    
    // Verifica permissões
    const podeEditar = ehOwnerRecurso(sprint) || 
                       (tarefa.ownerId === currentUser?.uid) || 
                       podeEditarRecurso(sprint);
    
    if (!podeEditar) {
        mostrarModalAviso('Você não tem permissão para editar esta Sprint.', 'Permissão negada');
        return;
    }
    
    // Encontra o cenário específico e atualiza apenas ele
    const cenariosAtualizados = tarefa.cenarios.map(c => {
        if (c.id === cenarioId) {
            return { ...c, status: novoStatus };
        }
        return c;
    });
    
    // Verifica se o cenário foi encontrado
    const cenarioAtualizado = cenariosAtualizados.find(c => c.id === cenarioId);
    if (!cenarioAtualizado) {
        console.error('Cenário não encontrado');
        return;
    }
    
    // Atualiza a tarefa com os cenários atualizados
    const tarefasAtualizadas = sprint.tarefas.map(t => {
        if (t.id === tarefaId) {
            return { ...t, cenarios: cenariosAtualizados };
        }
        return t;
    });
    
    try {
        await atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
        
        // Atualiza o campo cenario-status-view se a view de edição estiver aberta para este cenário
        atualizarStatusViewSeAberto(cenarioId, novoStatus);
        
        // A UI será atualizada automaticamente via onSnapshot
    } catch (error) {
        console.error('Erro ao atualizar status do cenário:', error);
        mostrarModalErro('Não foi possível atualizar o status do cenário. Verifique a console.');
    }
};

/**
 * @function normalizarStatusParaView
 * Normaliza o status para o formato usado na view (primeira letra maiúscula)
 */
const normalizarStatusParaView = (status) => {
    if (!status) return 'Pendente';
    
    // Mapeia o status do formato do Kanban para o formato da view
    const statusMap = {
        'pendente': 'Pendente',
        'em-progresso': 'Em progresso',
        'aprovado': 'Aprovado',
        'falhou': 'Falhou',
        'Pendente': 'Pendente',
        'Em progresso': 'Em progresso',
        'Aprovado': 'Aprovado',
        'Falhou': 'Falhou'
    };
    
    return statusMap[status] || status;
};

/**
 * Atualiza o campo cenario-status-view se a view de edição estiver aberta para o cenário especificado
 * @param {string} cenarioId - ID do cenário
 * @param {string} novoStatus - Novo status a ser exibido
 */
const atualizarStatusViewSeAberto = (cenarioId, novoStatus) => {
    const cenarioStatusView = document.getElementById('cenario-status-view');
    const cenarioIdView = document.getElementById('cenario-id-view');
    const viewEditarCenario = document.getElementById('view-editar-cenario');
    
    // Verifica se a view está aberta e se é o mesmo cenário
    if (cenarioStatusView && cenarioIdView && viewEditarCenario && 
        !viewEditarCenario.classList.contains('hidden') && 
        cenarioIdView.value === cenarioId) {
        
        const statusView = normalizarStatusParaView(novoStatus);
        cenarioStatusView.value = statusView;
        debugLog('Campo cenario-status-view atualizado para:', statusView);
    }
};

/**
 * Atualiza o campo cenario-status-view quando os dados são atualizados via onSnapshot
 * Verifica se a view de edição está aberta e atualiza o status se necessário
 */
const atualizarStatusViewSeDadosMudaram = () => {
    const cenarioStatusView = document.getElementById('cenario-status-view');
    const cenarioIdView = document.getElementById('cenario-id-view');
    const viewEditarCenario = document.getElementById('view-editar-cenario');
    
    // Verifica se a view está aberta e se há um cenário sendo editado
    if (cenarioStatusView && cenarioIdView && viewEditarCenario && 
        !viewEditarCenario.classList.contains('hidden') && 
        cenarioIdView.value && 
        sprintSelecionadaId && tarefaSelecionadaId) {
        
        // Busca o cenário atualizado do estado
        const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioIdView.value);
        if (cenario && cenario.status) {
            const statusView = normalizarStatusParaView(cenario.status);
            // Só atualiza se o valor for diferente para evitar loops
            if (cenarioStatusView.value !== statusView) {
                cenarioStatusView.value = statusView;
                debugLog('Campo cenario-status-view atualizado via onSnapshot para:', statusView);
            }
        }
    }
};

// Torna a função global para ser acessível no HTML
window.atualizarStatusCenario = atualizarStatusCenario;

// ============================================
// FUNÇÕES DE SELEÇÃO MÚLTIPLA E STATUS EM LOTE
// ============================================

// Variável global para controlar o modo de seleção
let modoSelecaoAtivo = false;

/**
 * Atualiza o contador de cenários selecionados e mostra/esconde a barra de ações
 */
const atualizarContadorSelecao = () => {
    const checkboxes = document.querySelectorAll('.checkbox-cenario:checked');
    const contador = document.getElementById('contador-selecionados');
    const barraAcoes = document.getElementById('barra-acoes-selecao');
    const btnAplicar = document.getElementById('btn-aplicar-status-lote');
    const selectStatus = document.getElementById('select-status-lote');
    
    const quantidade = checkboxes.length;
    
    if (contador) {
        contador.textContent = `${quantidade} selecionado${quantidade !== 1 ? 's' : ''}`;
    }
    
    if (barraAcoes) {
        if (quantidade > 0) {
            barraAcoes.classList.remove('hidden');
        } else {
            barraAcoes.classList.add('hidden');
        }
    }
    
    if (btnAplicar && selectStatus) {
        btnAplicar.disabled = quantidade === 0 || !selectStatus.value;
    }
};

/**
 * Alterna o modo de seleção múltipla
 */
const alternarModoSelecao = () => {
    modoSelecaoAtivo = !modoSelecaoAtivo;
    
    // Atualiza todos os checkboxes
    const checkboxes = document.querySelectorAll('.checkbox-cenario');
    checkboxes.forEach(checkbox => {
        const container = checkbox.closest('.mb-2');
        if (container) {
            if (modoSelecaoAtivo) {
                container.classList.remove('hidden');
            } else {
                container.classList.add('hidden');
                checkbox.checked = false; // Desmarca ao desativar
            }
        }
    });
    
    // Atualiza o texto do botão (no header da tela de tarefa)
    const btnModoSelecao = document.getElementById('btn-ativar-selecao');
    const textoModoSelecao = document.getElementById('texto-modo-selecao');
    
    if (btnModoSelecao && textoModoSelecao) {
        if (modoSelecaoAtivo) {
            textoModoSelecao.textContent = 'Desativar Seleção Múltipla';
            btnModoSelecao.style.background = 'var(--color-action-primary)';
            btnModoSelecao.style.background = 'var(--color-action-primary)';
            btnModoSelecao.style.opacity = '0.1';
            btnModoSelecao.style.color = 'var(--color-action-primary)';
            // Atualiza hover para manter a cor azul
            btnModoSelecao.onmouseover = function() { this.style.opacity = '0.15'; };
            btnModoSelecao.onmouseout = function() { this.style.opacity = '0.1'; };
        } else {
            textoModoSelecao.textContent = 'Ativar Seleção Múltipla';
            btnModoSelecao.style.background = 'rgba(55, 53, 47, 0.06)';
            btnModoSelecao.style.color = 'rgb(55, 53, 47)';
            // Restaura hover padrão
            btnModoSelecao.onmouseover = function() { this.style.backgroundColor = 'rgba(55, 53, 47, 0.1)'; };
            btnModoSelecao.onmouseout = function() { this.style.backgroundColor = 'rgba(55, 53, 47, 0.06)'; };
        }
    }
    
    // Limpa seleção e esconde barra de ações
    atualizarContadorSelecao();
    const barraAcoes = document.getElementById('barra-acoes-selecao');
    if (barraAcoes && !modoSelecaoAtivo) {
        barraAcoes.classList.add('hidden');
    }
};

/**
 * Seleciona todos os cenários visíveis
 */
const selecionarTodosCenarios = () => {
    const checkboxes = document.querySelectorAll('.checkbox-cenario');
    checkboxes.forEach(checkbox => {
        checkbox.checked = true;
    });
    atualizarContadorSelecao();
};

/**
 * Desseleciona todos os cenários
 */
const desselecionarTodosCenarios = () => {
    const checkboxes = document.querySelectorAll('.checkbox-cenario');
    checkboxes.forEach(checkbox => {
        checkbox.checked = false;
    });
    atualizarContadorSelecao();
};

/**
 * Atualiza o status de múltiplos cenários selecionados
 */
const atualizarStatusCenariosLote = async () => {
    const selectStatus = document.getElementById('select-status-lote');
    const checkboxes = document.querySelectorAll('.checkbox-cenario:checked');
    
    if (!selectStatus || !selectStatus.value) {
        mostrarModalAviso('Selecione um status para aplicar.', 'Status não selecionado');
        return;
    }
    
    if (checkboxes.length === 0) {
        mostrarModalAviso('Selecione pelo menos um cenário para atualizar.', 'Nenhum cenário selecionado');
        return;
    }
    
    const novoStatus = selectStatus.value;
    const cenarioIds = Array.from(checkboxes).map(cb => cb.dataset.cenarioId);
    
    if (!sprintSelecionadaId || !tarefaSelecionadaId) {
        mostrarModalErro('Sprint ou tarefa não selecionada.');
        return;
    }
    
    const sprint = getSprint(sprintSelecionadaId);
    if (!sprint || !sprint.tarefas) {
        mostrarModalErro('Sprint não encontrada.');
        return;
    }
    
    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
    if (!tarefa || !tarefa.cenarios) {
        mostrarModalErro('Tarefa ou cenários não encontrados.');
        return;
    }
    
    // Verifica permissões
    const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
    if (apenasVisualizadorTarefa) {
        mostrarModalAviso('Você não tem permissão para editar cenários desta Tarefa. Você é apenas visualizador.', 'Permissão negada');
        return;
    }
    
    const podeEditar = ehOwnerRecurso(sprint) || 
                       (tarefa.ownerId === currentUser?.uid) || 
                       podeEditarRecurso(sprint);
    
    if (!podeEditar) {
        mostrarModalAviso('Você não tem permissão para editar esta Sprint.', 'Permissão negada');
        return;
    }
    
    // Confirmação
    const statusNome = {
        'pendente': 'Pendente',
        'em-progresso': 'Em progresso',
        'aprovado': 'Aprovado',
        'falhou': 'Falhou'
    }[novoStatus] || novoStatus;
    
    if (!confirm(`Deseja alterar o status de ${cenarioIds.length} cenário(s) para "${statusNome}"?`)) {
        return;
    }
    
    // Atualiza os cenários
    const cenariosAtualizados = tarefa.cenarios.map(c => {
        if (cenarioIds.includes(c.id)) {
            return { ...c, status: novoStatus };
        }
        return c;
    });
    
    // Atualiza a tarefa
    const tarefasAtualizadas = sprint.tarefas.map(t => {
        if (t.id === tarefaSelecionadaId) {
            return { ...t, cenarios: cenariosAtualizados };
        }
        return t;
    });
    
    try {
        await atualizarTarefasDaSprint(sprintSelecionadaId, tarefasAtualizadas);
        
        // Desseleciona todos após atualização
        desselecionarTodosCenarios();
        
        // Limpa o select
        if (selectStatus) {
            selectStatus.value = '';
        }
        
        mostrarModalSucesso(`${cenarioIds.length} cenário(s) atualizado(s) com sucesso!`, 'Status atualizado');
    } catch (error) {
        console.error('Erro ao atualizar status dos cenários:', error);
        mostrarModalErro('Não foi possível atualizar o status dos cenários. Verifique a console.');
    }
};

// Event listeners para a barra de ações
document.addEventListener('DOMContentLoaded', () => {
    const btnSelecionarTodos = document.getElementById('btn-selecionar-todos');
    const btnDesselecionarTodos = document.getElementById('btn-desselecionar-todos');
    const btnAplicar = document.getElementById('btn-aplicar-status-lote');
    const btnFechar = document.getElementById('btn-fechar-selecao');
    const selectStatus = document.getElementById('select-status-lote');
    
    if (btnSelecionarTodos) {
        btnSelecionarTodos.addEventListener('click', (e) => {
            e.stopPropagation();
            selecionarTodosCenarios();
        });
    }
    
    if (btnDesselecionarTodos) {
        btnDesselecionarTodos.addEventListener('click', (e) => {
            e.stopPropagation();
            desselecionarTodosCenarios();
        });
    }
    
    if (btnAplicar) {
        btnAplicar.addEventListener('click', (e) => {
            e.stopPropagation();
            atualizarStatusCenariosLote();
        });
    }
    
    if (btnFechar) {
        btnFechar.addEventListener('click', (e) => {
            e.stopPropagation();
            desselecionarTodosCenarios();
        });
    }
    
    if (selectStatus) {
        selectStatus.addEventListener('change', () => {
            const checkboxes = document.querySelectorAll('.checkbox-cenario:checked');
            const btnAplicar = document.getElementById('btn-aplicar-status-lote');
            if (btnAplicar) {
                btnAplicar.disabled = checkboxes.length === 0 || !selectStatus.value;
            }
        });
    }
});

// Exporta funções para uso global
window.atualizarContadorSelecao = atualizarContadorSelecao;
window.selecionarTodosCenarios = selecionarTodosCenarios;
window.desselecionarTodosCenarios = desselecionarTodosCenarios;
window.alternarModoSelecao = alternarModoSelecao;
window.atualizarStatusCenariosLote = atualizarStatusCenariosLote;

/**
 * @function atualizarTarefasDaSprint
 * Função genérica para modificar o array de tarefas de uma Sprint e salvar no Firestore.
 */
// Usa sprintService se disponível, senão usa implementação legada
const atualizarTarefasDaSprint = async (sprintId, tarefasAtualizadas) => {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        throw new Error('Sprint não encontrada.');
    }
    
    // Verifica se o usuário pode editar a sprint
    if (!podeEditarRecurso(sprint)) {
        throw new Error('Você não tem permissão para editar esta Sprint.');
    }
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.atualizarTarefas) {
        try {
            await sprintService.atualizarTarefas(sprintId, tarefasAtualizadas);
            // onSnapshot cuidará da atualização da UI
            return;
        } catch (e) {
            console.error("Erro ao atualizar Tarefas da Sprint:", e);
            throw new Error("Não foi possível salvar as alterações. Verifique a console.");
        }
    }
    
    // Fallback para implementação legada
    try {
        // Usa firestoreService mesmo no fallback se disponível
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(SPRINT_COLLECTION, sprintId, {
                tarefas: tarefasAtualizadas
            });
        } else {
            await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), {
                tarefas: tarefasAtualizadas
            });
        }
    } catch (e) {
        console.error("Erro ao atualizar Tarefas da Sprint:", e);
        throw new Error("Não foi possível salvar as alterações. Verifique a console.");
    }
};


/**
 * @function adicionarTarefa
 * Adiciona uma nova Tarefa (objeto) ao array de tarefas da Sprint.
 * Usa módulo refatorado com dependency injection
 */
const adicionarTarefa = async (sprintId, titulo) => {
    // Prepara dependências para o módulo
    const dependencies = {
        getSprint,
        sprintService,
        currentUser,
        podeEditarRecurso,
        gerarId,
        atualizarTarefasDaSprint,
        mostrarModalAviso,
        mostrarModalErro
    };
    
    // Chama função do módulo
    await adicionarTarefaModule(sprintId, titulo, dependencies);
};

/**
 * @function excluirTarefa
 * Remove uma Tarefa do array de tarefas da Sprint.
 * Usa módulo refatorado com dependency injection
 */
const excluirTarefa = async (sprintId, tarefaId) => {
    // Prepara dependências para o módulo
    const dependencies = {
        getSprint,
        getTarefa,
        sprintService,
        currentUser,
        ehOwnerRecurso,
        podeEditarRecurso,
        ehApenasVisualizadorTarefa,
        atualizarUIOtimista,
        renderizarTarefas,
        renderizarCenarios,
        atualizarTarefasDaSprint,
        mostrarModalAviso,
        mostrarModalErro,
        debugLog
    };
    
    // Chama função do módulo
    await excluirTarefaModule(sprintId, tarefaId, dependencies);
};

/**
 * @function atualizarTituloTarefa
 * Atualiza o título de uma Tarefa.
 * Usa módulo refatorado com dependency injection
 * 
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {string} novoTitulo - Novo título da tarefa
 * @throws {Error} Se sprint/tarefa não encontrada, sem permissão, ou erro ao salvar
 */
const atualizarTituloTarefa = async (sprintId, tarefaId, novoTitulo) => {
    // Prepara dependências para o módulo
    const dependencies = {
        getSprint,
        getTarefa,
        sprintService,
        firestoreService,
        SPRINT_COLLECTION,
        currentUser,
        ehOwnerRecurso,
        podeEditarRecurso,
        ehApenasVisualizadorTarefa,
        atualizarTarefasDaSprint,
        mostrarModalErro
    };
    
    // Chama função do módulo
    await atualizarTituloTarefaModule(sprintId, tarefaId, novoTitulo, dependencies);
};

/**
 * @function atualizarTituloSprint
 * Atualiza o título (nome) de uma Sprint.
 * Usa módulo refatorado com dependency injection
 * 
 * @param {string} sprintId - ID da sprint
 * @param {string} novoTitulo - Novo título da sprint
 * @throws {Error} Se sprint não encontrada, sem permissão, ou erro ao salvar
 */
const atualizarTituloSprint = async (sprintId, novoTitulo) => {
    // Prepara dependências para o módulo
    const dependencies = {
        getSprint,
        sprintService,
        firestoreService,
        podeEditarRecurso,
        mostrarModalAviso,
        mostrarModalErro,
        SPRINT_COLLECTION,
        db,
        updateDoc,
        doc
    };
    
    // Chama função do módulo
    await atualizarTituloSprintModule(sprintId, novoTitulo, dependencies);
};

/**
 * @function salvarCenario
 * Salva ou edita um Cenário dentro da Tarefa da Sprint.
 */
const salvarCenario = async (sprintId, tarefaId, dadosCenario) => {
    debugLog('salvarCenario chamado:', { sprintId, tarefaId, cenarioId: dadosCenario.id, titulo: dadosCenario.titulo });
    
    const sprint = getSprint(sprintId);
    if (!sprint) {
        console.error('Sprint não encontrada:', sprintId);
        mostrarModalErro('Sprint não encontrada.', 'Erro');
        throw new Error('Sprint não encontrada');
    }

    if (!tarefaId) {
        console.error('Tarefa ID não informado');
        mostrarModalAviso('Tarefa não selecionada.', 'Atenção');
        throw new Error('Tarefa não selecionada');
    }
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa) {
        console.error('Tarefa não encontrada:', tarefaId, 'na sprint:', sprintId);
        mostrarModalErro('Tarefa não encontrada.', 'Erro');
        throw new Error('Tarefa não encontrada');
    }
    
    debugLog('Tarefa encontrada:', { id: tarefa.id, titulo: tarefa.titulo, cenariosCount: (tarefa.cenarios || []).length });
    
    // Verifica se é apenas visualizador da tarefa (bloqueia qualquer edição)
    const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
    if (apenasVisualizadorTarefa) {
        mostrarModalAviso('Você não tem permissão para criar ou editar cenários nesta Tarefa. Você é apenas visualizador.', 'Permissão negada');
        throw new Error('Sem permissão - apenas visualizador da tarefa');
    }
    
    // Verifica permissões: owner da sprint OU owner da tarefa OU editor da sprint OU editor da tarefa
    const podeEditar = ehOwnerRecurso(sprint) || 
                       (tarefa.ownerId === currentUser?.uid) || 
                       podeEditarRecurso(sprint) ||
                       (tarefa.sharedWith && tarefa.sharedWith[currentUser?.uid] === 'editor');
    
    // Se é edição, verifica também se é owner do cenário
    if (dadosCenario.id) {
        const cenarios = Array.isArray(tarefa.cenarios) ? tarefa.cenarios : [];
        const cenario = cenarios.find(c => c.id === dadosCenario.id);
        if (cenario) {
            const podeEditarCenario = podeEditar || 
                                     (cenario.ownerId === currentUser?.uid) ||
                                     (cenario.sharedWith && cenario.sharedWith[currentUser?.uid] === 'editor');
            if (!podeEditarCenario) {
                mostrarModalAviso('Você não tem permissão para editar este Cenário.', 'Permissão negada');
                throw new Error('Sem permissão para editar cenário');
            }
        }
    } else {
        // Novo cenário: precisa de permissão de edição na tarefa/sprint
        if (!podeEditar) {
            mostrarModalAviso('Você não tem permissão para criar cenários nesta Tarefa.', 'Permissão negada');
            throw new Error('Sem permissão para criar cenário');
        }
    }

    // Usa sprintService se disponível
    if (sprintService && sprintService.salvarCenario) {
        try {
            await sprintService.salvarCenario(sprintId, tarefaId, dadosCenario, currentUser?.uid);
            // onSnapshot cuidará da atualização da UI
        } catch (e) {
            console.error('Erro ao salvar cenário:', e);
            mostrarModalErro('Não foi possível salvar o cenário. Verifique a console para mais detalhes.');
            throw e;
        }
        return;
    }
    
    // Fallback para implementação legada
    try {
        // Coleta IDs existentes apenas da tarefa atual para manter sequência local (CT-000001, CT-000002, ...)
        const idsExistentes = [];
        const tarefaAtual = getTarefa(sprintId, tarefaId);
        if (tarefaAtual && Array.isArray(tarefaAtual.cenarios)) {
            tarefaAtual.cenarios.forEach(c => {
                if (c && typeof c.id === 'string' && c.id.startsWith('CT-')) {
                    idsExistentes.push(c.id);
                }
            });
        }
        
        // Valida que não há IDs duplicados de tarefas
        const tarefaIds = sprint.tarefas.map(t => t.id).filter(Boolean);
        const idsDuplicados = tarefaIds.filter((id, index) => tarefaIds.indexOf(id) !== index);
        if (idsDuplicados.length > 0) {
            console.error('ERRO CRÍTICO: IDs duplicados de tarefas encontrados:', idsDuplicados);
            console.error('Tarefas da sprint:', sprint.tarefas.map(t => ({ id: t.id, titulo: t.titulo })));
        }
        
        // Valida que a tarefa alvo existe e é única
        const tarefasComMesmoId = sprint.tarefas.filter(t => t.id === tarefaId);
        if (tarefasComMesmoId.length === 0) {
            console.error('ERRO: Tarefa não encontrada na sprint:', tarefaId);
            throw new Error(`Tarefa ${tarefaId} não encontrada na sprint ${sprintId}`);
        }
        if (tarefasComMesmoId.length > 1) {
            console.error('ERRO CRÍTICO: Múltiplas tarefas com o mesmo ID:', tarefaId);
            console.error('Tarefas duplicadas:', tarefasComMesmoId.map(t => ({ id: t.id, titulo: t.titulo })));
            throw new Error(`Múltiplas tarefas encontradas com o ID ${tarefaId}`);
        }
        
        const tarefasAtualizadas = sprint.tarefas.map(tarefa => {
            // Retorna a tarefa sem modificação se não for a tarefa alvo
            if (tarefa.id !== tarefaId) {
                debugLog('Pulando tarefa (não é a alvo):', tarefa.id, 'título:', tarefa.titulo);
                return tarefa;
            }

            debugLog('Atualizando cenários da tarefa:', tarefa.id, 'título:', tarefa.titulo, 'cenários atuais:', (tarefa.cenarios || []).length);
            let cenariosAtualizados;
            
            if (dadosCenario.id) {
                const cenarios = Array.isArray(tarefa.cenarios) ? tarefa.cenarios : [];
                cenariosAtualizados = cenarios.map(cenario => {
                    if (cenario.id !== dadosCenario.id) return cenario;
                    const cenarioExistente = cenario;
                    // Remove evidencia antigo e garante que apenas evidencias seja salvo
                    const { evidencia, ...dadosSemEvidenciaAntiga } = dadosCenario;
                    const cenarioAtualizado = {
                        ...dadosSemEvidenciaAntiga,
                        evidencias: dadosCenario.evidencias || normalizarEvidencias(evidencia || []),
                        ownerId: cenarioExistente.ownerId || currentUser?.uid || null,
                        sharedWith: cenarioExistente.sharedWith || {},
                        sharedWithIds: cenarioExistente.sharedWithIds || [],
                        criadoEm: cenarioExistente.criadoEm || new Date().toISOString(), // Preserva data de criação
                        atualizadoEm: new Date().toISOString() // Atualiza data de atualização
                    };
                    
                    // Rastreia mudanças e adiciona ao histórico
                    const entradaHistorico = rastrearMudancasCenario(cenarioExistente, cenarioAtualizado, currentUser?.uid);
                    if (entradaHistorico) {
                        const historico = Array.isArray(cenarioExistente.historico) ? [...cenarioExistente.historico] : [];
                        historico.push(entradaHistorico);
                        cenarioAtualizado.historico = historico;
                    } else {
                        // Preserva histórico existente mesmo se não houver mudanças detectadas
                        cenarioAtualizado.historico = cenarioExistente.historico || [];
                    }
                    
                    return cenarioAtualizado;
                });
            } else {
                if (!currentUser || !currentUser.uid) {
                    mostrarModalAviso("Você precisa estar autenticado para criar um Cenário.", "Autenticação necessária");
                    throw new Error('Usuário não autenticado');
                }
                // Remove evidencia antigo e garante que apenas evidencias seja salvo
                const { evidencia, ...dadosSemEvidenciaAntiga } = dadosCenario;
                const novoCenario = { 
                    ...dadosSemEvidenciaAntiga,
                    evidencias: dadosCenario.evidencias || normalizarEvidencias(evidencia || []),
                    id: gerarId('CT', idsExistentes),
                    ownerId: currentUser.uid,
                    sharedWith: {},
                    sharedWithIds: [],
                    criadoEm: new Date().toISOString(), // Data de criação
                    atualizadoEm: new Date().toISOString() // Data de atualização (igual à criação inicialmente)
                };
                cenariosAtualizados = [...(tarefa.cenarios || []), novoCenario];
            }
            
            const tarefaAtualizada = { ...tarefa, cenarios: cenariosAtualizados };
            debugLog('Tarefa atualizada:', { id: tarefaAtualizada.id, titulo: tarefaAtualizada.titulo, cenariosCount: tarefaAtualizada.cenarios.length });
            return tarefaAtualizada;
        });
        
        // Valida que apenas uma tarefa foi modificada
        const tarefasModificadas = tarefasAtualizadas.filter((t, index) => {
            const original = sprint.tarefas[index];
            return t.id === tarefaId && (!original || JSON.stringify(original.cenarios) !== JSON.stringify(t.cenarios));
        });
        
        if (tarefasModificadas.length !== 1) {
            console.error('ERRO: Número incorreto de tarefas modificadas:', tarefasModificadas.length, 'esperado: 1');
            console.error('Tarefas modificadas:', tarefasModificadas.map(t => ({ id: t.id, titulo: t.titulo })));
        }

        debugLog('Salvando tarefas atualizadas na sprint:', sprintId);
        await atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
        debugLog('Cenário salvo com sucesso na tarefa:', tarefaId);
    } catch (e) {
        console.error('Erro ao salvar cenário:', e);
        mostrarModalErro('Não foi possível salvar o cenário. Verifique a console para mais detalhes.');
        throw e;
    }
};

/**
 * @function excluirCenario
 * Exclui um Cenário da Tarefa.
 * Usa sprintService se disponível, senão usa implementação legada
 */
const excluirCenario = async (cenarioId) => {
    const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
    if (!cenario) return;
    
    const sprint = getSprint(sprintSelecionadaId);
    if (!sprint) return;
    
    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
    if (!tarefa) return;
    
    // Verifica permissões: owner da sprint OU owner da tarefa OU owner do cenário OU editor
    const podeExcluir = ehOwnerRecurso(sprint) || 
                       (tarefa.ownerId === currentUser?.uid) || 
                       (cenario.ownerId === currentUser?.uid) ||
                       podeEditarRecurso(sprint) ||
                       (tarefa.sharedWith && tarefa.sharedWith[currentUser?.uid] === 'editor') ||
                       (cenario.sharedWith && cenario.sharedWith[currentUser?.uid] === 'editor');
    
    if (!podeExcluir) {
        mostrarModalAviso('Você não tem permissão para excluir este Cenário.', 'Permissão negada');
        return;
    }

    if (!confirm(`Tem certeza que deseja EXCLUIR o Cenário: ${cenario.id} - ${cenario.titulo}?`)) {
        return;
    }
    
    // Atualização otimista da UI (antes da chamada ao servidor)
    atualizarUIOtimista('cenario', cenarioId, 'excluir', { 
        sprintId: sprintSelecionadaId, 
        tarefaId: tarefaSelecionadaId 
    });
    
    // Fecha modal/view se estiver aberto
    const modalCenario = document.getElementById('modal-cenario');
    const viewCenario = document.getElementById('view-cenario');
    if (modalCenario && !modalCenario.classList.contains('hidden')) {
        fecharModalCenario();
    }
    if (viewCenario && !viewCenario.classList.contains('hidden')) {
        fecharViewCenario(true); // Fecha sem confirmação
    }
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.excluirCenario) {
        try {
            await sprintService.excluirCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
            // A UI já foi atualizada otimisticamente, o onSnapshot sincronizará quando o Firestore atualizar
        } catch (e) {
            console.error("Erro ao excluir Cenário:", e);
            mostrarModalErro("Não foi possível excluir o Cenário. Verifique a console.");
            // Em caso de erro, força re-renderização para reverter estado otimista
            renderizarCenarios();
        }
        return;
    }
    
    // Fallback para implementação legada
    try {
        const tarefasAtualizadas = sprint.tarefas.map(tarefa => {
            if (tarefa.id !== tarefaSelecionadaId) return tarefa;
            
            return { 
                ...tarefa, 
                cenarios: (Array.isArray(tarefa.cenarios) ? tarefa.cenarios : []).filter(c => c.id !== cenarioId)
            };
        });

        await atualizarTarefasDaSprint(sprintSelecionadaId, tarefasAtualizadas);
        // A UI já foi atualizada otimisticamente
    } catch (e) {
        console.error("Erro ao excluir Cenário:", e);
        mostrarModalErro("Não foi possível excluir o Cenário. Verifique a console.");
        // Em caso de erro, força re-renderização para reverter estado otimista
        renderizarCenarios();
    }
};

// =================================================================
// 4. FUNÇÕES DE RENDERIZAÇÃO E INTERAÇÃO (MANTIDAS/ADAPTADAS)
// =================================================================

// (Funções de UI: getStatusBadge, renderizarSprints, calcularResumoStatus, 
// renderizarGraficoResumo, renderizarTarefas, renderizarCenarios, renderizarUI
// permanecem as mesmas ou com pequenas adaptações para o novo fluxo assíncrono.
// Vou reescrever as que mudam o fluxo de eventos.)

const getStatusBadge = (status) => {
    const map = STATUS_MAP[status] || STATUS_MAP['Pendente'];
    // Usar variáveis CSS de tema para cores de status
    const statusColors = {
        'Pendente': { bg: 'var(--color-status-pendente)', text: 'var(--color-text)' },
        'Aprovado': { bg: 'var(--color-status-aprovado)', text: 'var(--color-text)' },
        'Falhou': { bg: 'var(--color-status-falhou)', text: 'var(--color-text)' }
    };
    const colors = statusColors[status] || statusColors['Pendente'];
    return `<span class="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-medium" style="background: ${colors.bg}; color: ${colors.text};">
                ${map.label}
            </span>`;
};

// ... (Outras funções de renderização omitidas por brevidade, elas não mudam o fluxo assíncrono, só o consumo do 'estado')
const calcularResumoStatus = (cenarios) => {
    const total = cenarios.length;
    const resumo = { total, counts: {}, percents: {} };
    Object.keys(STATUS_MAP).forEach(status => {
        const count = cenarios.filter(c => c.status === status).length;
        resumo.counts[status] = count;
        resumo.percents[status] = total > 0 ? (count / total) * 100 : 0;
    });
    return resumo;
};

const renderizarGraficoResumo = (resumo) => {
    // Atualiza o resumo flutuante
    const resumoFlutuante = document.getElementById('resumo-status-flutuante');
    if (resumoFlutuante) {
        const pendenteEl = document.getElementById('resumo-pendente');
        const aprovadoEl = document.getElementById('resumo-aprovado');
        const falhouEl = document.getElementById('resumo-falhou');
        
        if (pendenteEl) pendenteEl.textContent = resumo.counts?.Pendente || resumo.pendente || 0;
        if (aprovadoEl) aprovadoEl.textContent = resumo.counts?.Aprovado || resumo.aprovado || 0;
        if (falhouEl) falhouEl.textContent = resumo.counts?.Falhou || resumo.falhou || 0;
        
        // Mostra o resumo flutuante se houver uma sprint selecionada
        if (sprintSelecionadaId) {
            resumoFlutuante.classList.remove('hidden');
        } else {
            resumoFlutuante.classList.add('hidden');
        }
    }
    
    // Mantém compatibilidade com o resumo antigo (se ainda existir)
    const container = document.getElementById('resumo-sprint');
    const graficoDiv = document.getElementById('grafico-resumo');
    const legendaDiv = document.getElementById('legenda-resumo');
    
    if (!container || !graficoDiv || !legendaDiv) return;
    
    container.classList.remove('hidden');
    graficoDiv.innerHTML = '';
    legendaDiv.innerHTML = '';

    const totalCenarios = resumo.total;

    if (totalCenarios === 0) {
        graficoDiv.innerHTML = '<div class="w-full flex items-center justify-center text-xs" style="background: var(--color-bg-secondary); color: var(--color-text-tertiary);">Nenhum cenário</div>';
        legendaDiv.innerHTML = '';
        return;
    }

    // Mapear status para cores Notion
    const statusColors = {
        'Pendente': 'rgb(234, 179, 8)',
        'Aprovado': 'rgb(34, 197, 94)',
        'Falhou': 'rgb(239, 68, 68)'
    };

    Object.keys(STATUS_MAP).forEach(status => {
        const map = STATUS_MAP[status];
        const percent = resumo.percents[status];
        const count = resumo.counts[status];
        const color = statusColors[map.label] || map.color;

        // Só adicionar barra se a porcentagem for maior que 0
        if (percent > 0) {
            const bar = document.createElement('div');
            bar.style.width = `${percent}%`;
            bar.style.minWidth = '0';
            bar.style.flexShrink = '0';
            bar.style.background = color;
            bar.style.height = '100%';
            graficoDiv.appendChild(bar);
        }
        
        legendaDiv.innerHTML += `
            <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded" style="background: ${color};"></div>
                <span style="color: var(--color-text-secondary);">${map.label}: <strong style="color: var(--color-text);">${count}</strong></span>
            </div>
        `;
    });
};

const renderizarSprints = () => {
    const lista = document.getElementById('lista-sprints');
    const listaExcluidas = document.getElementById('lista-sprints-excluidas');
    const secaoLixeira = document.getElementById('secao-lixeira');
    const lixeiraVazia = document.getElementById('lixeira-vazia');
    
    if (!lista) return;
    
    // Mostra/oculta seções baseado no toggle
    if (mostrarLixeira) {
        // Oculta lista de sprints ativas (o próprio ul)
        lista.classList.add('hidden');
        
        // Mostra seção de lixeira
        if (secaoLixeira) secaoLixeira.classList.remove('hidden');
        renderizarSprintsExcluidas(listaExcluidas, lixeiraVazia);
        
        // Desabilita botão de adicionar sprint quando na lixeira
        const btnAdicionar = document.getElementById('btn-adicionar-sprint');
        if (btnAdicionar) {
            btnAdicionar.disabled = true;
            btnAdicionar.classList.add('opacity-50', 'cursor-not-allowed');
        }
    } else {
        // Mostra lista de sprints ativas
        lista.classList.remove('hidden');
        
        // Oculta seção de lixeira
        if (secaoLixeira) secaoLixeira.classList.add('hidden');
        renderizarSprintsAtivas(lista);
        
        // Habilita botão de adicionar sprint quando em sprints ativas
        const btnAdicionar = document.getElementById('btn-adicionar-sprint');
        if (btnAdicionar) {
            btnAdicionar.disabled = false;
            btnAdicionar.classList.remove('opacity-50', 'cursor-not-allowed');
        }
    }
    
    // Renderiza também o dashboard de sprints
    renderizarSprintsDashboard();
};

// Função original para renderizar sprints no dashboard (cards)
const _renderizarSprintsDashboardOriginal = async () => {
    const grid = document.getElementById('sprints-grid');
    const mensagem = document.getElementById('mensagem-nenhuma-sprint');
    const dashboardContainer = document.getElementById('dashboard-sprints-container');
    const painelTarefas = document.getElementById('painel-tarefas');
    
    if (!grid) {
        console.warn('sprints-grid não encontrado no DOM');
        return;
    }
    
    // Garante que o estado está sincronizado com appState
    if (appState && appState.sprints) {
        estado = appState.sprints;
    }
    
    // Limpa grid
    grid.innerHTML = '';
    
    // Filtra sprints baseado no modo (ativas ou lixeira)
    // Nota: o estado já contém apenas sprints ativas (filtradas em subscribeToSprints)
    // Para lixeira, precisamos usar sprintsExcluidas
    let sprintsParaRenderizar = [];
    if (mostrarLixeira) {
        // Usa sprintsExcluidas para a lixeira
        sprintsParaRenderizar = sprintsExcluidas || [];
    } else {
        // Para sprints ativas, o estado já está filtrado em subscribeToSprints
        // Mas vamos garantir que todas as sprints no estado sejam incluídas
        // (o estado já contém apenas sprints ativas)
        sprintsParaRenderizar = estado || [];
    }
    
    // Verifica se há sprints
    if (sprintsParaRenderizar.length === 0) {
        grid.classList.add('hidden');
        if (mensagem) {
            mensagem.classList.remove('hidden');
            const tituloMsg = mensagem.querySelector('h3');
            const textoMsg = mensagem.querySelector('p');
            const btnCriarPrimeira = mensagem.querySelector('#btn-criar-primeira-sprint-dashboard');
            
            if (tituloMsg && mostrarLixeira) {
                tituloMsg.textContent = 'Nenhuma sprint excluída';
                if (textoMsg) textoMsg.textContent = 'As sprints excluídas aparecerão aqui.';
                if (btnCriarPrimeira) btnCriarPrimeira.classList.add('hidden');
            } else if (tituloMsg && !mostrarLixeira) {
                tituloMsg.textContent = 'Nenhuma sprint cadastrada';
                if (textoMsg) textoMsg.textContent = 'Crie sua primeira sprint para começar a organizar suas tarefas e cenários de teste.';
                if (btnCriarPrimeira) {
                    btnCriarPrimeira.classList.remove('hidden');
                    // Garante que o event listener está configurado (pode ter sido criado dinamicamente)
                    if (!btnCriarPrimeira.hasAttribute('data-listener-attached')) {
                        btnCriarPrimeira.addEventListener('click', abrirModalSprint);
                        btnCriarPrimeira.setAttribute('data-listener-attached', 'true');
                    }
                }
            }
        }
        return;
    }
    
    // Mostra grid e esconde mensagem (garante que não está oculto)
    grid.classList.remove('hidden');
    if (mensagem) mensagem.classList.add('hidden');
    
    // Garante que o container também está visível
    if (dashboardContainer) dashboardContainer.classList.remove('hidden');
    
    // Desabilita botão de criar sprint quando na lixeira
    const btnCriarNovaSprint = document.getElementById('btn-criar-nova-sprint-dashboard');
    if (btnCriarNovaSprint) {
        if (mostrarLixeira) {
            btnCriarNovaSprint.disabled = true;
            btnCriarNovaSprint.style.opacity = '0.5';
            btnCriarNovaSprint.style.cursor = 'not-allowed';
        } else {
            btnCriarNovaSprint.disabled = false;
            btnCriarNovaSprint.style.opacity = '1';
            btnCriarNovaSprint.style.cursor = 'pointer';
        }
    }
    
    // Ordena sprints por data de criação (mais recente primeiro)
    const sprintsOrdenadas = ordenarSprints(sprintsParaRenderizar, 'data-criacao');
    
    // Renderiza cada sprint
    sprintsOrdenadas.forEach(sprint => {
        const card = document.createElement('div');
        card.className = 'sprint-card bg-white rounded-lg border p-6 cursor-pointer fade-in';
        card.style.borderColor = 'var(--color-action-primary)';
        card.style.backgroundColor = 'var(--color-border)';
        card.setAttribute('data-sprint-id', sprint.id);
        
        // Hover effects - removidos pois já estão no CSS modular
        
        // Verificar permissões e se está na lixeira
        const isOwner = ehOwnerRecurso(sprint);
        // Garante que owner sempre pode editar, mesmo se podeEditarRecurso falhar
        const podeEditar = isOwner || (podeEditarRecurso && podeEditarRecurso(sprint));
        const estaNaLixeira = mostrarLixeira && (sprint.excluida === true || sprint.excluida === "true");
        
        // Click para abrir painel de tarefas (apenas se não estiver na lixeira)
        if (!estaNaLixeira) {
            card.onclick = function() {
                abrirTelaTarefas(sprint);
            };
        } else {
            card.style.cursor = 'default';
        }
        
        // Calcular métricas (exatamente como no exemplo)
        const totalTarefas = sprint.tarefas ? sprint.tarefas.length : 0;
        const totalCenarios = sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios?.length || 0), 0) : 0;
        
        // Calcular taxa de aprovação
        let taxaAprovacao = 0;
        if (totalCenarios > 0) {
            const aprovados = sprint.tarefas ? sprint.tarefas.reduce((acc, t) => {
                return acc + (t.cenarios?.filter(c => {
                    // Normaliza o status para comparação (case-insensitive)
                    const statusNormalizado = (c.status || '').toLowerCase().trim();
                    return statusNormalizado === 'aprovado' || statusNormalizado === 'aprovad';
                }).length || 0);
            }, 0) : 0;
            taxaAprovacao = Math.round((aprovados / totalCenarios) * 100);
        }
        
        // Usar valores diretos se disponíveis (para compatibilidade com exemplo)
        const tarefasCount = sprint.tarefasCount !== undefined ? sprint.tarefasCount : totalTarefas;
        const cenariosCount = sprint.cenariosCount !== undefined ? sprint.cenariosCount : totalCenarios;
        const taxaAprovacaoFinal = sprint.taxaAprovacao !== undefined ? sprint.taxaAprovacao : taxaAprovacao;
        
        // Calcular cores baseadas na taxa de aprovação (exatamente como no exemplo)
        let corTaxa = 'rgb(34, 197, 94)'; // Verde
        let bgTaxa = 'var(--color-status-aprovado)';
        bgTaxa = bgTaxa + ', 0.1)';
        if (taxaAprovacaoFinal < 70) {
            corTaxa = 'var(--color-action-danger)'; // Vermelho
            bgTaxa = 'var(--color-action-danger), 0.1)';
        } else if (taxaAprovacaoFinal < 85) {
            corTaxa = 'var(--color-status-pendente)'; // Amarelo
            bgTaxa = 'var(--color-status-pendente), 0.1)';
        } else {
            corTaxa = 'var(--color-status-aprovado)'; // Verde
            bgTaxa = 'var(--color-status-aprovado), 0.1)';
        }
        
        card.innerHTML = `
            <div class="flex items-start justify-between mb-4">
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-2">
                        <div class="w-8 h-8 rounded flex items-center justify-center flex-shrink-0" style="background: rgba(46, 170, 220, 0.1); opacity: 1; border: none;">
                            <svg class="w-4 h-4" style="color: rgba(52, 193, 254, 1);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                            </svg>
                        </div>
                        <h3 class="text-base font-semibold truncate" style="color: var(--color-bg);">${escapeHtml(sprint.nome)}</h3>
                    </div>
                    ${sprint.descricao ? `
                    <p class="text-sm mt-2 line-clamp-2" style="color: rgba(55, 53, 47, 0.65);">${escapeHtml(sprint.descricao)}</p>
                    ` : ''}
                </div>
                <!-- Menu de ações -->
                <div class="flex items-center gap-1 flex-shrink-0 ml-2" onclick="event.stopPropagation();">
                    ${estaNaLixeira && isOwner ? `
                    <button 
                        class="btn-restaurar-sprint-dashboard p-1.5 rounded transition-colors"
                        data-sprint-id="${sprint.id}"
                        style="color: var(--color-status-aprovado); opacity: 0.8;"
                        onmouseover="this.style.backgroundColor='var(--color-status-aprovado)'; this.style.opacity='1'; this.style.opacity='0.1';"
                        onmouseout="this.style.backgroundColor='transparent'; this.style.opacity='0.8';"
                        title="Restaurar Sprint"
                    >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                        </svg>
                    </button>
                    ` : ''}
                    ${!estaNaLixeira ? `
                    ${podeEditar ? `
                    <button 
                        class="btn-editar-sprint-dashboard p-1.5 rounded transition-colors"
                        data-sprint-id="${sprint.id}"
                        style="color: var(--color-bg-secondary);"
                        onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'; this.style.color='rgb(55, 53, 47)'"
                        onmouseout="this.style.backgroundColor='transparent'; this.style.color='var(--color-bg-secondary)'"
                        title="Editar Sprint"
                    >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    ` : ''}
                    ${isOwner ? `
                    <button 
                        class="btn-compartilhar-sprint-dashboard p-1.5 rounded transition-colors"
                        data-sprint-id="${sprint.id}"
                        style="color: var(--color-bg-secondary);"
                        onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'; this.style.color='rgb(55, 53, 47)'"
                        onmouseout="this.style.backgroundColor='transparent'; this.style.color='var(--color-bg-secondary)'"
                        title="Compartilhar Sprint"
                    >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"></path>
                        </svg>
                    </button>
                    <button 
                        class="btn-excluir-sprint-dashboard p-1.5 rounded transition-colors"
                        data-sprint-id="${sprint.id}"
                        style="color: var(--color-action-danger); opacity: 0.8;"
                        onmouseover="this.style.backgroundColor='var(--color-action-danger)'; this.style.opacity='1'; this.style.opacity='0.1';"
                        onmouseout="this.style.backgroundColor='transparent'; this.style.opacity='0.8';"
                        title="Excluir Sprint"
                    >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                    ` : ''}
                    ` : ''}
                </div>
            </div>
            
            <!-- Métricas -->
            <div class="flex gap-3 mb-4">
                <div class="px-3 py-2 rounded flex-1 min-w-0" style="background: rgba(46, 170, 220, 0.1); opacity: 1; border: 1px solid var(--color-action-primary); border-opacity: 0.3; display: flex; flex-direction: column; justify-content: center;">
                    <div class="flex items-center gap-2 mb-1">
                        <svg width="13.9" height="13.9" style="color: var(--color-action-primary); flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                        </svg>
                        <span class="text-xs font-medium truncate" style="color: var(--color-bg);">Tarefas</span>
                    </div>
                    <div class="text-xl font-semibold truncate" style="color: var(--color-bg);">${tarefasCount}</div>
                </div>
                <div class="px-3 py-2 rounded flex-1 min-w-0" style="background: rgba(34, 197, 94, 0.1); opacity: 1; border: 1px solid rgba(34, 197, 94, 1); border-opacity: 0.3; display: flex; flex-direction: column; justify-content: center;">
                    <div class="flex items-center gap-2 mb-1">
                        <svg width="13.9" height="13.9" style="color: var(--color-status-aprovado); flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                        <span class="text-xs font-medium truncate" style="color: var(--color-bg-elevated);">Cenários</span>
                    </div>
                    <div class="text-xl font-semibold truncate" style="color: var(--color-bg);">${cenariosCount}</div>
                </div>
            </div>
            
            <!-- Taxa de Aprovação -->
            <div class="pt-4 border-t" style="border-color: var(--color-border);">
                <div class="flex items-center justify-between mb-2">
                    <span class="text-xs font-medium" style="color: var(--color-action-primary);">Taxa de Aprovação</span>
                    <span class="text-sm font-semibold" style="color: ${corTaxa};">${taxaAprovacaoFinal}%</span>
                </div>
                <div class="w-full h-2 rounded-full overflow-hidden" style="background: rgba(55, 53, 47, 0.1);">
                    <div class="h-full rounded-full transition-all" style="background: ${corTaxa}; width: ${taxaAprovacaoFinal}%;"></div>
                </div>
            </div>
            
            <!-- Informações Adicionais -->
            <div class="mt-4 pt-4 border-t" style="border-color: var(--color-border);">
                ${sprint.criadaEm ? `
                <div class="flex items-center gap-1.5 mb-3 text-sm" style="color: var(--color-bg);">
                    <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                    </svg>
                    <span>${formatarDataRelativa(sprint.criadaEm?.toDate ? sprint.criadaEm.toDate() : sprint.criadaEm)}</span>
                </div>
                ` : ''}
                ${sprint.sharedWith && Object.keys(sprint.sharedWith).length > 0 ? `
                <div class="space-y-2">
                    <div class="text-xs font-semibold mb-2" style="color: rgba(55, 53, 47, 0.65);">Compartilhado com:</div>
                    <div id="shared-users-${sprint.id}" class="space-y-2">
                        <!-- Usuários compartilhados serão renderizados aqui -->
                    </div>
                </div>
                ` : ''}
            </div>
            
            ${!estaNaLixeira ? `
            <!-- Indicador de clique -->
            <div class="mt-4 pt-4 border-t flex items-center justify-center gap-2 text-xs" style="border-color: rgba(55, 53, 47, 0.09); color: var(--color-bg-secondary);">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"></path>
                </svg>
                Clique para abrir tarefas
            </div>
            ` : `
            <!-- Indicador de lixeira -->
            <div class="mt-4 pt-4 border-t flex items-center justify-center gap-2 text-xs" style="border-color: rgba(55, 53, 47, 0.09); color: rgba(235, 87, 87, 0.6);">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
                Sprint excluída
            </div>
            `}
        `;
        
        // Adicionar event listeners para os botões de ação
        const btnEditar = card.querySelector('.btn-editar-sprint-dashboard');
        if (btnEditar) {
            btnEditar.addEventListener('click', (e) => {
                e.stopPropagation();
                const sprintId = e.currentTarget.getAttribute('data-sprint-id') || sprint.id;
                sprintSelecionadaId = sprintId;
                abrirModalSprint(sprintId); // Passa o sprintId para editar
            });
        }
        
        const btnCompartilhar = card.querySelector('.btn-compartilhar-sprint-dashboard');
        if (btnCompartilhar) {
            btnCompartilhar.addEventListener('click', async (e) => {
                e.stopPropagation();
                const sprintId = e.currentTarget.getAttribute('data-sprint-id');
                const sprintData = getSprint(sprintId);
                if (sprintData) {
                    await abrirModalCompartilhar('sprint', sprintId, sprintData);
                }
            });
        }
        
        const btnExcluir = card.querySelector('.btn-excluir-sprint-dashboard');
        if (btnExcluir) {
            btnExcluir.addEventListener('click', async (e) => {
                e.stopPropagation();
                const sprintId = e.currentTarget.getAttribute('data-sprint-id');
                await excluirSprint(sprintId);
                // Re-renderiza o dashboard após exclusão
                renderizarSprintsDashboard();
            });
        }
        
        const btnRestaurar = card.querySelector('.btn-restaurar-sprint-dashboard');
        if (btnRestaurar) {
            btnRestaurar.addEventListener('click', async (e) => {
                e.stopPropagation();
                const sprintId = e.currentTarget.getAttribute('data-sprint-id');
                await restaurarSprint(sprintId);
                // Re-renderiza o dashboard após restauração
                renderizarSprintsDashboard();
            });
        }
        
        grid.appendChild(card);
    });
    
    // Renderizar usuários compartilhados após todos os cards serem criados
    const promises = estado
        .filter(sprint => sprint.sharedWith && Object.keys(sprint.sharedWith).length > 0)
        .map(sprint => renderizarUsuariosCompartilhadosCard(sprint.id, sprint));
    
    await Promise.all(promises);
};

// Versão otimizada com throttle (300ms) para evitar renderizações excessivas
const renderizarSprintsDashboard = throttle(_renderizarSprintsDashboardOriginal, 300);

// Função para renderizar usuários compartilhados no card
const renderizarUsuariosCompartilhadosCard = async (sprintId, sprint) => {
    const container = document.getElementById(`shared-users-${sprintId}`);
    if (!container) return;
    
    const sharedWith = sprint.sharedWith || {};
    const sharedWithIds = sprint.sharedWithIds || [];
    
    container.innerHTML = '';
    
    // Renderiza cada usuário compartilhado
    for (const userId of sharedWithIds) {
        const role = sharedWith[userId] || 'viewer';
        try {
            // Busca dados do usuário
            let userData = null;
            if (firestoreService && firestoreService.get) {
                try {
                    userData = await firestoreService.get(USERS_COLLECTION, userId);
                } catch (error) {
                    // Se não encontrar, usa o userId como fallback
                    console.warn(`Usuário ${userId} não encontrado:`, error);
                }
            }
            
            const userEmail = userData?.email || userId;
            const userName = userData?.displayName || userEmail;
            const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) || userEmail[0].toUpperCase();
            
            // Determina cor do botão baseado na permissão
            const permissaoTexto = role === 'editor' ? 'Editar' : 'Visualizar';
            
            const userItem = document.createElement('div');
            userItem.className = 'flex flex-wrap items-center gap-2 text-sm';
            userItem.innerHTML = `
                <div class="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style="background: rgba(147, 51, 234, 0.15);">
                    <svg class="w-3.5 h-3.5" style="color: rgba(147, 51, 234, 0.7);" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                    </svg>
                </div>
                <span class="font-semibold" style="color: rgb(55, 53, 47);">${escapeHtml(userEmail)}</span>
                <span class="font-normal" style="color: rgba(55, 53, 47, 0.65);">(${escapeHtml(userEmail)})</span>
                <span class="w-1 h-1 rounded-full flex-shrink-0" style="background: rgba(55, 53, 47, 0.3);"></span>
                <span style="color: rgba(55, 53, 47, 0.65);">Permissão:</span>
                <button 
                    class="px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors flex-shrink-0"
                    style="background: var(--color-action-primary); opacity: 0.15; color: var(--color-action-primary);"
                    onmouseover="this.style.opacity='0.25'"
                    onmouseout="this.style.opacity='0.15'"
                    disabled
                >
                    <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/>
                        <circle cx="12" cy="12" r="2.5" fill="currentColor"/>
                    </svg>
                    ${permissaoTexto}
                </button>
            `;
            
            container.appendChild(userItem);
        } catch (error) {
            console.error(`Erro ao carregar usuário ${userId}:`, error);
        }
    }
};

const renderizarSprintsAtivas = (lista) => {
    // Remove listeners anteriores (usando clonagem para limpar)
    const newList = lista.cloneNode(false);
    lista.parentNode.replaceChild(newList, lista);
    
    // Usa event delegation no novo elemento
    newList.addEventListener('click', (e) => {
        const item = e.target.closest('[data-sprint-id]');
        if (item && item.dataset.sprintId) {
            // Feedback visual imediato
            item.style.transform = 'scale(0.98)';
            setTimeout(() => {
                item.style.transform = '';
            }, 100);
            
            selecionarSprint(item.dataset.sprintId);
        }
    });

    // Suporte para teclado
    newList.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            const item = e.target.closest('[data-sprint-id]');
            if (item && item.dataset.sprintId) {
                e.preventDefault();
                selecionarSprint(item.dataset.sprintId);
            }
        }
    });

    if (estado.length === 0) {
        newList.innerHTML = `
            <li class="py-12 px-4 text-center">
                <div class="w-16 h-16 mx-auto mb-4 rounded flex items-center justify-center" style="background: var(--color-action-primary); opacity: 0.1;">
                    <svg class="w-8 h-8" style="color: var(--color-action-primary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                    </svg>
                </div>
                <p class="text-sm font-semibold mb-1" style="color: rgb(55, 53, 47);">Nenhuma sprint encontrada</p>
                <p class="text-xs mb-4" style="color: rgba(55, 53, 47, 0.65);">Crie sua primeira sprint para começar</p>
                <button 
                    id="btn-criar-primeira-sprint" 
                    class="px-3 py-1.5 rounded text-sm text-white transition-colors" 
                    style="background: var(--color-action-primary);"
                    onmouseover="this.style.opacity='0.9'"
                    onmouseout="this.style.opacity='1'"
                >
                    Criar Sprint
                </button>
            </li>
        `;
        
        // Adicionar event listener para o botão
        setTimeout(() => {
            const btnCriar = document.getElementById('btn-criar-primeira-sprint');
            if (btnCriar) {
                btnCriar.addEventListener('click', () => {
                    const btnAdicionar = document.getElementById('btn-adicionar-sprint');
                    if (btnAdicionar) {
                        btnAdicionar.click();
                    }
                });
            }
        }, 0);
        
        return;
    }

    // Ordena sprints por data de criação (mais recente primeiro)
    const sprintsOrdenadas = ordenarSprints(estado, 'data-criacao');
    
    sprintsOrdenadas.forEach(sprint => {
        const item = document.createElement('li');
        const isSelected = sprint.id === sprintSelecionadaId;
        item.className = `notion-card px-2 py-1.5 rounded mb-0.5 ${isSelected ? 'selected' : ''}`;
        item.setAttribute('data-sprint-id', sprint.id);
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Selecionar sprint ${escapeHtml(sprint.nome)}`);
        
        // Hover effects inline (para garantir funcionamento)
        if (!isSelected) {
            item.onmouseover = function() {
                this.style.backgroundColor = 'rgba(55, 53, 47, 0.03)';
                this.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 1px 2px';
            };
            item.onmouseout = function() {
                this.style.backgroundColor = 'transparent';
                this.style.boxShadow = 'none';
            };
        }
        
        // Calcular métricas
        const totalTarefas = sprint.tarefas ? sprint.tarefas.length : 0;
        const totalCenarios = sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios?.length || 0), 0) : 0;
        
        item.innerHTML = `
            <div class="flex items-center gap-2 ${totalTarefas > 0 || totalCenarios > 0 ? 'mb-1' : ''}">
                <svg class="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: ${isSelected ? 'rgb(46, 170, 220)' : 'rgba(55, 53, 47, 0.4)'};">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                <span class="text-sm font-medium flex-1 truncate sprint-name" style="color: rgb(55, 53, 47);">
                    ${escapeHtml(sprint.nome)}
                </span>
            </div>
            ${totalTarefas > 0 || totalCenarios > 0 ? `
                <div class="flex items-center gap-3 text-xs ml-5" style="color: rgba(55, 53, 47, 0.4);">
                    <span class="flex items-center gap-1 whitespace-nowrap">
                        <svg class="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                        </svg>
                        ${totalTarefas} tarefa${totalTarefas !== 1 ? 's' : ''}
                    </span>
                    <span class="flex items-center gap-1 whitespace-nowrap">
                        <svg class="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                        ${totalCenarios} cenário${totalCenarios !== 1 ? 's' : ''}
                    </span>
                </div>
            ` : ''}
        `;
        newList.appendChild(item);
    });
};

const renderizarSprintsExcluidas = (lista, lixeiraVazia) => {
    if (!lista) {
        console.warn('Lista de sprints excluídas não encontrada');
        return;
    }
    
    // Limpa lista anterior
    lista.innerHTML = '';
    
    // Debug: verifica se há sprints excluídas
    debugLog('Renderizando sprints excluídas. Total:', sprintsExcluidas.length);
    if (sprintsExcluidas.length > 0) {
        debugLog('Primeira sprint excluída:', sprintsExcluidas[0]);
    }
    
    if (sprintsExcluidas.length === 0) {
        if (lixeiraVazia) lixeiraVazia.classList.remove('hidden');
        return;
    }
    
    if (lixeiraVazia) lixeiraVazia.classList.add('hidden');
    
    // Ordena sprints excluídas por data de criação (mais recente primeiro)
    const sprintsExcluidasOrdenadas = ordenarSprints(sprintsExcluidas, 'data-criacao');
    
    sprintsExcluidasOrdenadas.forEach((sprint, index) => {
        if (!sprint || !sprint.id) {
            console.warn('Sprint inválida encontrada:', sprint);
            return;
        }
        
        const item = document.createElement('li');
        const dataExclusao = sprint.excluidaEm ? new Date(sprint.excluidaEm).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }) : 'Data desconhecida';
        
        item.className = 'px-2 py-1.5 rounded mb-0.5 border border-transparent opacity-75';
        item.style.backgroundColor = 'var(--color-bg-secondary)';
        item.style.color = 'var(--color-text-secondary)';
        item.innerHTML = `
            <div class="flex items-start justify-between mb-1">
                <div class="flex items-center flex-1 min-w-0">
                    <svg class="w-3.5 h-3.5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: var(--color-text-tertiary);">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                    <span class="text-sm font-medium truncate">${escapeHtml(sprint.nome || 'Sprint sem nome')}</span>
                </div>
                <button class="btn-restaurar-sprint ml-2 p-1.5 rounded transition flex-shrink-0" 
                        data-sprint-id="${sprint.id}" 
                        title="Restaurar Sprint"
                        style="color: var(--color-status-aprovado);" 
                        onmouseover="this.style.backgroundColor='var(--color-status-aprovado)'; this.style.opacity='0.1'" 
                        onmouseout="this.style.backgroundColor='transparent'">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                    </svg>
                </button>
            </div>
            <div class="text-xs text-gray-500 mt-2 space-y-1">
                <p>Excluída em: ${dataExclusao}</p>
                ${sprint.excluidaPor && sprint.excluidaPor === currentUser?.uid ? '<p class="text-gray-400">Excluída por você</p>' : ''}
            </div>
        `;
        item.dataset.sprintId = sprint.id;
        // Sprints excluídas não são selecionáveis
        item.style.cursor = 'default';
        
        try {
            lista.appendChild(item);
        } catch (error) {
            console.error('Erro ao adicionar sprint excluída à lista:', error, sprint);
        }
    });
    
    debugLog('Total de itens adicionados à lista de excluídas:', lista.children.length);
};

// Função auxiliar para determinar status da tarefa
const determinarStatusTarefa = (tarefa) => {
    // Se a tarefa tem um status definido, usa ele
    if (tarefa.status && ['pendente', 'aprovado', 'falhou'].includes(tarefa.status)) {
        return tarefa.status;
    }
    
    // Caso contrário, calcula baseado nos cenários
    if (!tarefa.cenarios || tarefa.cenarios.length === 0) {
        return 'pendente';
    }
    
    const todosAprovados = tarefa.cenarios.every(c => {
        const status = (c.status || '').toLowerCase().trim();
        return status === 'aprovado' || status === 'aprovad';
    });
    const algumFalhou = tarefa.cenarios.some(c => {
        const status = (c.status || '').toLowerCase().trim();
        return status === 'falhou' || status === 'falh';
    });
    
    if (algumFalhou) return 'falhou';
    if (todosAprovados) return 'aprovado';
    return 'pendente';
};

// Função auxiliar para formatar data relativa
const formatarDataRelativa = (data) => {
    if (!data) return '';
    const agora = new Date();
    const dataObj = data instanceof Date ? data : new Date(data);
    const diffMs = agora - dataObj;
    const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDias === 0) return 'Hoje';
    if (diffDias === 1) return 'Há 1 dia';
    if (diffDias < 7) return `Há ${diffDias} dias`;
    if (diffDias < 30) return `Há ${Math.floor(diffDias / 7)} semanas`;
    return `Há ${Math.floor(diffDias / 30)} meses`;
};

// Função para criar card de tarefa no estilo Kanban
const criarCardTarefaKanban = (tarefa, sprint, apenasVisualizador) => {
    const totalCenarios = tarefa.cenarios ? tarefa.cenarios.length : 0;
    const statusTarefa = determinarStatusTarefa(tarefa);
    
    // Formatar data
    const dataFormatada = tarefa.criadaEm ? formatarDataRelativa(tarefa.criadaEm) : '';
    
    // Botões desabilitados se for apenas visualizador
    const disabledClass = apenasVisualizador ? 'opacity-50 cursor-not-allowed' : '';
    const disabledAttr = apenasVisualizador ? 'disabled' : '';
    
    return `
        <div class="trello-card p-3 cursor-pointer" data-tarefa-id="${tarefa.id}" style="background: var(--color-bg); border-radius: 8px; box-shadow: rgba(15, 15, 15, 0.1) 0px 1px 2px; transition: box-shadow 100ms ease-in 0s; word-wrap: break-word; overflow-wrap: break-word;" onmouseover="this.style.boxShadow='rgba(15, 15, 15, 0.2) 0px 2px 4px'" onmouseout="this.style.boxShadow='rgba(15, 15, 15, 0.1) 0px 1px 2px'">
            <h4 class="text-sm font-medium mb-1.5" style="color: var(--color-text); word-wrap: break-word; overflow-wrap: break-word; line-height: 1.4;">${escapeHtml(tarefa.titulo || tarefa.nome || 'Tarefa sem nome')}</h4>
            ${tarefa.descricao ? `
                <p class="text-xs mb-2" style="color: var(--color-text-secondary); word-wrap: break-word; overflow-wrap: break-word; line-height: 1.4; max-height: 2.8em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">${escapeHtml(tarefa.descricao)}</p>
            ` : ''}
            <div class="flex items-center gap-2 mb-2">
                <span class="text-xs flex items-center gap-1 whitespace-nowrap" style="color: var(--color-text-tertiary);">
                    <svg class="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                    ${totalCenarios} cenário${totalCenarios !== 1 ? 's' : ''}
                </span>
            </div>
            <div class="pt-2 border-t" style="border-color: var(--color-border);">
                <div class="flex items-center gap-2 mb-2">
                    ${!apenasVisualizador ? `
                    <select 
                        data-tarefa-status-id="${tarefa.id}"
                        class="px-2 py-1 rounded text-xs font-medium transition-colors border-none outline-none cursor-pointer flex-shrink-0"
                        style="background-color: ${statusTarefa === 'pendente' ? 'rgba(234, 179, 8, 0.25)' : statusTarefa === 'aprovado' ? 'rgba(34, 197, 94, 0.25)' : 'rgba(239, 68, 68, 0.25)'}; opacity: 1; color: var(--color-text);"
                        onchange="atualizarStatusTarefa('${sprint.id}', '${tarefa.id}', this.value)"
                    >
                        <option value="pendente" ${statusTarefa === 'pendente' ? 'selected' : ''}>Pendente</option>
                        <option value="aprovado" ${statusTarefa === 'aprovado' ? 'selected' : ''}>Aprovado</option>
                        <option value="falhou" ${statusTarefa === 'falhou' ? 'selected' : ''}>Falhou</option>
                    </select>
                    ` : `
                    <span class="px-2 py-1 rounded text-xs font-medium flex-shrink-0" style="background: ${statusTarefa === 'pendente' ? 'var(--color-status-pendente)' : statusTarefa === 'aprovado' ? 'var(--color-status-aprovado)' : 'var(--color-status-falhou)'}; opacity: 0.2; color: var(--color-text);">
                        ${statusTarefa === 'pendente' ? 'Pendente' : statusTarefa === 'aprovado' ? 'Aprovado' : 'Falhou'}
                    </span>
                    `}
                </div>
                <div class="flex items-center gap-1.5 flex-wrap">
                    ${!apenasVisualizador ? `
                    <button 
                        data-mover-tarefa-id="${tarefa.id}"
                        class="px-2 py-1 rounded text-xs font-medium transition-colors flex items-center gap-1 flex-shrink-0"
                        style="background: var(--color-bg-secondary); color: var(--color-text);"
                        onmouseover="this.style.backgroundColor='var(--color-bg-hover)'"
                        onmouseout="this.style.backgroundColor='var(--color-bg-secondary)'"
                        title="Mover Tarefa para outra Sprint"
                        onclick="event.stopPropagation(); abrirModalMudarTarefaSprint('${sprint.id}', '${tarefa.id}')"
                    >
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path>
                        </svg>
                        Mover
                    </button>
                    ` : ''}
                    ${totalCenarios > 0 ? `
                    <button 
                        data-export-azure-tarefa-id="${tarefa.id}"
                        class="px-2 py-1 rounded text-xs font-medium transition-colors flex items-center gap-1 flex-shrink-0 ${disabledClass}"
                        style="background: rgba(46, 170, 220, 0.25); opacity: 1; color: var(--color-action-primary);"
                        onmouseover="if(!this.disabled) this.style.opacity='1'"
                        onmouseout="this.style.opacity='1'"
                        ${disabledAttr}
                        title="Exportar para Azure DevOps (CSV)"
                    >
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                        Azure
                    </button>
                    <button 
                        data-export-tarefa-id="${tarefa.id}"
                        class="px-2 py-1 rounded text-xs font-medium transition-colors flex items-center gap-1 flex-shrink-0 ${disabledClass}"
                        style="background: rgba(46, 170, 220, 0.25); opacity: 1; color: var(--color-action-primary);"
                        onmouseover="if(!this.disabled) this.style.opacity='1'"
                        onmouseout="this.style.opacity='1'"
                        ${disabledAttr}
                        title="Exportar Tarefa (ZIP com PDFs e Evidências)"
                    >
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                        </svg>
                        ZIP
                    </button>
                    ` : ''}
                </div>
            </div>
            ${
                dataFormatada
                    ? `<div class="mt-2 flex"><span class="text-xs whitespace-nowrap" style="color: rgba(55, 53, 47, 0.4);">${dataFormatada}</span></div>`
                    : ''
            }
        </div>
    `;
};

// Função para adicionar event listeners aos cards
const adicionarEventListenersTarefas = () => {
    const cards = document.querySelectorAll('[data-tarefa-id]');
    cards.forEach(card => {
        // Remove listeners anteriores
        const newCard = card.cloneNode(true);
        card.parentNode.replaceChild(newCard, card);
        
        newCard.addEventListener('click', (e) => {
            // Não abrir se clicar em botões de export, mover ou no select de status
            if (e.target.closest('[data-export-tarefa-id], [data-export-azure-tarefa-id], [data-mover-tarefa-id], [data-tarefa-status-id], select')) {
                return;
            }
            const tarefaId = newCard.dataset.tarefaId;
            if (tarefaId) {
                debugLog('Clicou na tarefa:', tarefaId);
                const tarefa = getTarefa(sprintSelecionadaId, tarefaId);
                const titulo = tarefa ? tarefa.titulo : '';
                selecionarTarefa(tarefaId, titulo);
            } else {
                debugLog('Tarefa ID não encontrado no card');
            }
        });
        
        // Event listeners para botões de export
        const btnExport = newCard.querySelector('[data-export-tarefa-id]');
        if (btnExport) {
            btnExport.addEventListener('click', (e) => {
                e.stopPropagation();
                const tarefaId = newCard.dataset.tarefaId;
                if (tarefaId && sprintSelecionadaId) {
                    exportarTarefa(sprintSelecionadaId, tarefaId);
                }
            });
        }
        
        const btnAzure = newCard.querySelector('[data-export-azure-tarefa-id]');
        if (btnAzure) {
            btnAzure.addEventListener('click', (e) => {
                e.stopPropagation();
                const tarefaId = newCard.dataset.tarefaId;
                if (tarefaId && sprintSelecionadaId) {
                    exportarCenariosParaAzureDevOps(sprintSelecionadaId, tarefaId);
                }
            });
        }
    });
};

const renderizarTarefas = () => {
    const kanbanBoard = document.getElementById('kanban-board');
    const titulo = document.getElementById('titulo-sprint-selecionada');
    const btnAddTarefa = document.getElementById('btn-adicionar-tarefa');
    const btnExcluirSprint = document.getElementById('btn-excluir-sprint');
    
    if (!kanbanBoard) {
        console.warn('kanban-board não encontrado');
        return;
    }
    
    kanbanBoard.innerHTML = ''; 

    if (!sprintSelecionadaId) {
        const tituloEl = document.querySelector('#titulo-sprint-selecionada');
        if (tituloEl) {
            tituloEl.textContent = 'Selecione uma Sprint para começar';
            tituloEl.style.wordWrap = 'break-word';
            tituloEl.style.overflowWrap = 'break-word';
        }
        
        btnAddTarefa.disabled = true;
        btnAddTarefa.classList.add('opacity-50');
        btnExcluirSprint.disabled = true;
        btnExcluirSprint.classList.add('opacity-50');
        const btnCompartilharSprint = document.getElementById('btn-compartilhar-sprint');
        if (btnCompartilharSprint) {
            btnCompartilharSprint.disabled = true;
            btnCompartilharSprint.classList.add('opacity-50');
        }
        const resumoSprint = document.getElementById('resumo-sprint');
        if (resumoSprint) resumoSprint.classList.add('hidden');
        const resumoFlutuante = document.getElementById('resumo-status-flutuante');
        if (resumoFlutuante) resumoFlutuante.classList.add('hidden');
        kanbanBoard.innerHTML = `
            <div class="flex-1 flex items-center justify-center">
                <div class="text-center">
                    <svg class="w-20 h-20 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: rgba(55, 53, 47, 0.4);">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                    <p class="text-xl font-semibold mb-2" style="color: rgb(55, 53, 47);">Nenhuma Sprint selecionada</p>
                    <p class="text-sm" style="color: rgba(55, 53, 47, 0.65);">Selecione uma sprint no painel lateral para visualizar as tarefas</p>
                </div>
            </div>
        `;
        return;
    }

    const sprint = getSprint(sprintSelecionadaId);
    if (!sprint) return;

    // Verifica permissões
    const isOwner = sprint.ownerId === currentUser?.uid;
    const podeEditar = podeEditarRecurso(sprint);
    const apenasVisualizador = ehApenasVisualizador(sprint);
    const isShared = !isOwner && (sprint.sharedWithIds || []).includes(currentUser?.uid);

    // Atualiza título e métricas
    const tituloEl = document.querySelector('#titulo-sprint-selecionada');
    if (tituloEl) {
        tituloEl.textContent = sprint.nome || 'Sprint sem nome';
        tituloEl.style.wordWrap = 'break-word';
        tituloEl.style.overflowWrap = 'break-word';
        // Torna clicável se tiver permissão
        if (podeEditar) {
            tituloEl.classList.add('cursor-pointer', 'hover:opacity-80', 'transition-opacity');
            tituloEl.style.color = 'var(--color-text)';
        } else {
            tituloEl.classList.remove('cursor-pointer', 'hover:opacity-80', 'transition-opacity');
            tituloEl.style.color = 'var(--color-text)';
        }
    }
    
    // Atualizar métricas no header
    const sprintMetrics = document.getElementById('sprint-metrics');
    const totalTarefasEl = document.getElementById('total-tarefas');
    const totalCenariosEl = document.getElementById('total-cenarios');
    
    if (sprint && sprintMetrics) {
        const totalTarefas = sprint.tarefas ? sprint.tarefas.length : 0;
        const totalCenarios = sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios?.length || 0), 0) : 0;
        
        sprintMetrics.classList.remove('hidden');
        if (totalTarefasEl) totalTarefasEl.textContent = totalTarefas;
        if (totalCenariosEl) totalCenariosEl.textContent = totalCenarios;
    } else if (sprintMetrics) {
        sprintMetrics.classList.add('hidden');
    }
    
    // Header simplificado - mostra apenas nome da sprint e métricas (estilo Notion)
    
    // Desabilita botões se for apenas visualizador
    if (apenasVisualizador) {
        btnAddTarefa.disabled = true;
        btnAddTarefa.classList.add('opacity-50');
        btnExcluirSprint.disabled = true;
        btnExcluirSprint.classList.add('opacity-50');
    } else {
        // Habilita botões baseado em permissões
        btnAddTarefa.disabled = !podeEditar;
        if (podeEditar) {
            btnAddTarefa.classList.remove('opacity-50');
        } else {
            btnAddTarefa.classList.add('opacity-50');
        }
        
        // Excluir só se for owner
        btnExcluirSprint.disabled = !isOwner;
        if (isOwner) {
            btnExcluirSprint.classList.remove('opacity-50');
        } else {
            btnExcluirSprint.classList.add('opacity-50');
        }
    }
    
    const btnCompartilharSprint = document.getElementById('btn-compartilhar-sprint');
    if (btnCompartilharSprint) {
        // Só habilita se o usuário for o owner da sprint
        btnCompartilharSprint.disabled = !isOwner;
        if (isOwner) {
            btnCompartilharSprint.classList.remove('opacity-50');
        } else {
            btnCompartilharSprint.classList.add('opacity-50');
        }
    }
    
    let cenariosDaSprint = [];
    if (sprint.tarefas && Array.isArray(sprint.tarefas)) {
        sprint.tarefas.forEach(t => {
            if (t.cenarios && Array.isArray(t.cenarios)) {
                cenariosDaSprint.push(...t.cenarios);
            }
        });
    }
    const resumoSprint = calcularResumoStatus(cenariosDaSprint);
    renderizarGraficoResumo(resumoSprint);


    // Criar estrutura de colunas Kanban
    const statuses = [
        { id: 'pendente', nome: 'Pendente', cor: 'rgb(234, 179, 8)' },
        { id: 'aprovado', nome: 'Aprovado', cor: 'rgb(34, 197, 94)' },
        { id: 'falhou', nome: 'Falhou', cor: 'rgb(239, 68, 68)' }
    ];

    if (!sprint.tarefas || !Array.isArray(sprint.tarefas) || sprint.tarefas.length === 0) {
        kanbanBoard.innerHTML = `
            <div class="flex-1 flex items-center justify-center">
                <div class="text-center">
                    <svg class="w-20 h-20 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: rgba(55, 53, 47, 0.4);">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                </svg>
                    <p class="text-xl font-semibold mb-2" style="color: rgb(55, 53, 47);">Nenhuma tarefa nesta Sprint</p>
                    <p class="text-sm" style="color: rgba(55, 53, 47, 0.65);">Clique em "Nova Tarefa" para começar</p>
                </div>
            </div>
        `;
        // Ocultar resumo flutuante quando não há tarefas
        const resumoFlutuante = document.getElementById('resumo-status-flutuante');
        if (resumoFlutuante) {
            resumoFlutuante.classList.add('hidden');
        }
        return;
    }

    // Renderizar colunas Kanban
    kanbanBoard.innerHTML = statuses.map(status => {
        const tarefasStatus = sprint.tarefas.filter(t => {
            const statusTarefa = determinarStatusTarefa(t);
            return statusTarefa === status.id;
        });
        
        return `
            <div class="trello-column flex flex-col flex-shrink-0" data-status="${status.id}" style="background: var(--color-bg-secondary); border-radius: 8px; width: 280px; height: fit-content; max-height: calc(100vh - 180px);">
                <div class="px-3 py-2 flex items-center flex-shrink-0">
                    <div class="flex items-center gap-2 min-w-0">
                        <div class="w-3 h-3 rounded flex-shrink-0" style="background: ${status.cor};"></div>
                        <h3 class="text-sm font-semibold truncate" style="color: rgb(55, 53, 47);">${status.nome}</h3>
                        <span class="px-1.5 py-0.5 text-xs rounded flex-shrink-0 coluna-contador-${status.id}" style="background: rgba(55, 53, 47, 0.06); color: rgba(55, 53, 47, 0.65);">
                            ${tarefasStatus.length}
                        </span>
                    </div>
                </div>
                <div class="flex-1 overflow-y-auto px-2 pb-2 space-y-2 coluna-tarefas-${status.id} kanban-scroll" style="scrollbar-width: thin; min-height: 0;">
                    ${tarefasStatus.map(tarefa => {
                        // Verifica permissões específicas da tarefa
                        const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
                        return criarCardTarefaKanban(tarefa, sprint, apenasVisualizadorTarefa);
                    }).join('')}
                    ${tarefasStatus.length === 0 ? `
                        <div class="text-center py-8 px-4">
                            <p class="text-xs" style="color: rgba(55, 53, 47, 0.4);">${status.id === 'falhou' ? 'Nenhuma tarefa falhou' : `Nenhuma tarefa ${status.id}`}</p>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
    
    // Adicionar event listeners aos cards
    adicionarEventListenersTarefas();
};

// =================================================================
// FUNÇÕES AUXILIARES DO PAINEL-CENARIOS
// =================================================================

/**
 * Obtém referências dos elementos do painel-cenarios (com cache)
 */
const getPainelCenariosElements = () => {
    const cache = getPainelCenariosElements._cache || {};
    if (!cache.painelCenarios) {
        cache.painelCenarios = document.getElementById('view-cenarios');
        cache.listaCenarios = document.getElementById('kanban-cenarios-board'); // Atualizado para Kanban
        cache.btnNovoCenario = document.getElementById('btn-novo-cenario');
        cache.btnExcluirTarefa = document.getElementById('btn-excluir-tarefa');
        cache.btnExportarTarefaPDF = document.getElementById('btn-exportar-tarefa-pdf');
        cache.tituloTarefaEl = document.getElementById('titulo-tarefa-selecionada');
        cache.btnEditarTitulo = document.getElementById('btn-editar-titulo-tarefa');
        getPainelCenariosElements._cache = cache;
    }
    return cache;
};

/**
 * Abre o painel-cenarios de forma segura (agora como view completa)
 */
const abrirPainelCenarios = () => {
    try {
        const viewCenarios = document.getElementById('view-cenarios');
        const viewApp = document.getElementById('view-app');
        
        if (!viewCenarios) {
            console.warn('View-cenarios não encontrada no DOM');
            return false;
        }
        
        // Verifica se a view de editar cenário está aberta - se estiver, não fecha ela
        const editarCenario = document.getElementById('view-editar-cenario');
        const isViewEditarCenarioAberta = editarCenario && !editarCenario.classList.contains('hidden');
        
        // Se a view de editar cenário estiver aberta, não faz nada (não interfere)
        if (isViewEditarCenarioAberta) {
            return false; // Retorna false para indicar que não abriu (já está em outra view)
        }
        
        // Esconde outras views apenas se a view de editar cenário não estiver aberta
        if (viewApp) {
            viewApp.classList.add('hidden');
            viewApp.style.display = 'none';
        }
        const dash = document.getElementById('view-dashboard');
        if (dash) {
            dash.classList.add('hidden');
            dash.style.display = 'none';
        }
        if (editarCenario) {
            editarCenario.classList.add('hidden');
            editarCenario.style.display = 'none';
        }
        const bibliotecaView = document.getElementById('view-biblioteca-documentos');
        if (bibliotecaView) {
            bibliotecaView.classList.add('hidden');
            bibliotecaView.style.setProperty('display', 'none', 'important');
        }
        const editorView = document.getElementById('view-editor-documentos');
        if (editorView) {
            editorView.classList.add('hidden');
            editorView.style.display = 'none';
        }
        
        // Mostra view de cenários - remove qualquer bloqueio
        viewCenarios.classList.remove('hidden');
        viewCenarios.style.removeProperty('display');
        // Garante que está visível
        if (!viewCenarios.style.display) {
            viewCenarios.style.display = 'block';
        }
        
        // Scroll para o topo
        window.scrollTo(0, 0);
        
        return true;
    } catch (error) {
        console.error('Erro ao abrir painel-cenarios:', error);
        return false;
    }
};

/**
 * Fecha o painel-cenarios de forma segura (agora como view completa)
 */
const fecharPainelCenarios = () => {
    try {
        tarefaSelecionadaId = null;
        const viewCenarios = document.getElementById('view-cenarios');
        const viewApp = document.getElementById('view-app');
        const bibliotecaView = document.getElementById('view-biblioteca-documentos');
        const editorView = document.getElementById('view-editor-documentos');
        
        if (!viewCenarios) {
            return false;
        }
        
        // Esconde view de cenários
        viewCenarios.classList.add('hidden');
        viewCenarios.style.setProperty('display', 'none', 'important');
        
        // Garante que a biblioteca está escondida
        if (bibliotecaView) {
            bibliotecaView.classList.add('hidden');
            bibliotecaView.style.setProperty('display', 'none', 'important');
        }
        
        // Garante que o editor está escondido
        if (editorView) {
            editorView.classList.add('hidden');
            editorView.style.setProperty('display', 'none', 'important');
        }
        
        // Volta para view-app
        if (viewApp) {
            viewApp.classList.remove('hidden');
            viewApp.style.removeProperty('display');
            // Garante que está visível
            if (!viewApp.style.display) {
                viewApp.style.display = 'block';
            }
        }
        
        return true;
    } catch (error) {
        console.error('Erro ao fechar painel-cenarios:', error);
        return false;
    }
};

/**
 * Atualiza o estado dos botões baseado em permissões
 */
const atualizarPermissoesBotoes = (elements, apenasVisualizador, podeEditar, podeEditarTarefa, sprint) => {
    try {
        // Botão editar título
        if (elements.btnEditarTitulo && elements.tituloTarefaEl) {
            if (podeEditarTarefa) {
                elements.btnEditarTitulo.classList.remove('cursor-not-allowed');
                elements.btnEditarTitulo.disabled = false;
                // Botão aparece ao passar o mouse sobre o título (via CSS group-hover)
                elements.tituloTarefaEl.parentElement?.parentElement?.classList.add('group');
                elements.tituloTarefaEl.classList.add('cursor-pointer', 'hover:text-indigo-600');
            } else {
                elements.btnEditarTitulo.style.opacity = '0';
                elements.btnEditarTitulo.classList.add('cursor-not-allowed');
                elements.btnEditarTitulo.disabled = true;
                elements.tituloTarefaEl.classList.remove('cursor-pointer', 'hover:text-indigo-600');
            }
        }

        // Botão novo cenário
        if (elements.btnNovoCenario) {
            if (apenasVisualizador) {
                elements.btnNovoCenario.disabled = true;
                elements.btnNovoCenario.classList.add('opacity-50', 'cursor-not-allowed');
            } else {
                elements.btnNovoCenario.disabled = !podeEditar;
                if (podeEditar) {
                    elements.btnNovoCenario.classList.remove('opacity-50', 'cursor-not-allowed');
                } else {
                    elements.btnNovoCenario.classList.add('opacity-50', 'cursor-not-allowed');
                }
            }
        }

        // Botão excluir tarefa
        if (elements.btnExcluirTarefa) {
            if (apenasVisualizador) {
                elements.btnExcluirTarefa.disabled = true;
                elements.btnExcluirTarefa.classList.add('opacity-50', 'cursor-not-allowed');
            } else {
                const isOwner = sprint?.ownerId === currentUser?.uid;
                elements.btnExcluirTarefa.disabled = !isOwner;
                if (isOwner) {
                    elements.btnExcluirTarefa.classList.remove('opacity-50', 'cursor-not-allowed');
                } else {
                    elements.btnExcluirTarefa.classList.add('opacity-50', 'cursor-not-allowed');
                }
            }
        }

        // Botão exportar PDF da tarefa (habilitado se houver cenários)
        if (elements.btnExportarTarefaPDF) {
            const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
            const temCenarios = tarefa?.cenarios && tarefa.cenarios.length > 0;
            elements.btnExportarTarefaPDF.disabled = !temCenarios;
            if (temCenarios) {
                elements.btnExportarTarefaPDF.classList.remove('opacity-50', 'cursor-not-allowed');
            } else {
                elements.btnExportarTarefaPDF.classList.add('opacity-50', 'cursor-not-allowed');
            }
        }
    } catch (error) {
        console.error('Erro ao atualizar permissões dos botões:', error);
    }
};

/**
 * Cria um card de cenário de forma otimizada
 */
// Função auxiliar para obter classe de status
const getStatusClass = (status) => {
    const statusMap = {
        'Pendente': 'status-pendente',
        'Aprovado': 'status-aprovado',
        'Falhou': 'status-falhou'
    };
    return statusMap[status] || 'status-pendente';
};

// Função auxiliar para obter ícone de status
const getStatusIcon = (status) => {
    const statusLower = (status || '').toLowerCase();
    if (statusLower === 'aprovado' || statusLower === 'aprovad') {
        return `<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
        </svg>`;
    } else if (statusLower === 'falhou' || statusLower === 'falh') {
        return `<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>`;
    } else if (statusLower === 'em progresso' || statusLower === 'em-progresso' || statusLower === 'em progress') {
        return `<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
        </svg>`;
    } else {
        return `<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>`;
    }
};

const criarCardCenario = (cenario, apenasVisualizador) => {
    const status = cenario.status || 'Pendente';
    const statusClass = getStatusClass(status);
    const statusIcon = getStatusIcon(status);
    
    // Contar evidências
    const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
    const evidenciasCount = evidencias ? evidencias.length : 0;
    
    // Descrição (usar passos ou resultadoEsperado se não houver descrição)
    const descricao = cenario.descricao || cenario.passos || cenario.resultadoEsperado || 'Sem descrição';
    
    const item = document.createElement('div');
    item.className = 'cenario-card bg-white rounded-lg border p-5 cursor-pointer fade-in';
    item.style.borderColor = 'var(--color-border)';
    item.setAttribute('data-cenario-id', cenario.id);
    
    // Hover effects - removidos pois já estão no CSS modular (cards.css)
    
    item.innerHTML = `
        <div class="mb-3">
            <!-- Primeira linha: ID e Status -->
            <div class="flex items-center justify-between mb-1">
                <span class="text-xs px-1.5 py-0.5 rounded flex-shrink-0" style="background: var(--color-bg-secondary); color: var(--color-text-secondary); font-family: monospace;">${escapeHtml(cenario.id || '')}</span>
                <div class="status-badge ${statusClass} flex items-center gap-1 flex-shrink-0">
                    ${statusIcon}
                    <span>${status}</span>
                </div>
            </div>
            <!-- Segunda linha: Título -->
            <h3 class="text-base font-semibold mb-1 truncate" style="color: rgb(55, 53, 47);">${escapeHtml(cenario.titulo || 'Sem título')}</h3>
            <!-- Funcionalidade -->
            <p class="text-xs mb-2" style="color: var(--color-text-secondary);">${escapeHtml(cenario.funcionalidade || 'Sem funcionalidade especificada')}</p>
        </div>
        
        <p class="text-sm mb-4 line-clamp-2" style="color: var(--color-text-secondary);">
            ${escapeHtml(descricao)}
        </p>
        
        <div class="flex items-center justify-between pt-3 border-t" style="border-color: var(--color-border);">
            <div class="flex items-center gap-1 text-xs" style="color: var(--color-text-secondary);">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                <span>${evidenciasCount} evidência${evidenciasCount !== 1 ? 's' : ''}</span>
            </div>
            <button 
                class="btn-detalhes-cenario px-2 py-1 rounded text-xs transition-colors"
                data-id="${cenario.id}"
                style="color: var(--color-text-secondary); background: var(--color-bg-secondary);"
                onmouseover="this.style.backgroundColor='var(--color-bg-hover)'"
                onmouseout="this.style.backgroundColor='var(--color-bg-secondary)'"
            >
                Editar
            </button>
        </div>
    `;
    
    // Event listeners com tratamento de erros
    try {
        // Click no card abre o modal de edição
        item.addEventListener('click', (e) => {
            // Não abrir se clicar no botão Editar (ele tem seu próprio handler)
            if (e.target.closest('.btn-detalhes-cenario')) {
                return;
            }
            try {
                abrirModalCenario(cenario.id);
            } catch (error) {
                console.error('Erro ao abrir modal de cenário:', error);
            }
        });
        
        // Botão Editar
        const btnDetalhes = item.querySelector('.btn-detalhes-cenario');
        if (btnDetalhes) {
            btnDetalhes.addEventListener('click', (e) => {
                e.stopPropagation();
                try {
                    const cenarioId = e.currentTarget.dataset.id;
                    if (!cenarioId) {
                        console.error('ID do cenário não encontrado no botão');
                        return;
                    }
                    abrirModalCenario(cenarioId);
                } catch (error) {
                    console.error('Erro ao abrir detalhes do cenário:', error);
                }
            });
        }
    } catch (error) {
        console.error('Erro ao configurar event listeners do card:', error);
    }
    
    return item;
};

/**
 * Reordena cenários e atualiza IDs baseado na nova posição
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {string} cenarioId - ID do cenário sendo movido
 * @param {number|null} novaPosicao - Nova posição no array (null = adicionar no final)
 * @param {string} novoStatus - Novo status do cenário
 */
const reordenarCenarios = async (sprintId, tarefaId, cenarioId, novaPosicao, novoStatus) => {
    try {
        // Obter tarefa atual
        const tarefa = getTarefa(sprintId, tarefaId);
        if (!tarefa || !tarefa.cenarios) {
            throw new Error('Tarefa não encontrada ou sem cenários');
        }
        
        // Verificar permissões
        const sprint = getSprint(sprintId);
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        const apenasVisualizador = ehApenasVisualizador(sprint);
        const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
        const apenasVisualizadorFinal = apenasVisualizadorTarefa || apenasVisualizador;
        
        if (apenasVisualizadorFinal) {
            mostrarModalAviso('Você não tem permissão para reordenar cenários.', 'Permissão negada');
            return;
        }
        
        // Criar cópia do array de cenários
        let cenarios = [...tarefa.cenarios];
        
        // Encontrar índice do cenário sendo movido
        const indiceAtual = cenarios.findIndex(c => c.id === cenarioId);
        if (indiceAtual === -1) {
            throw new Error('Cenário não encontrado');
        }
        
        // Remover cenário do array
        const [cenarioMovido] = cenarios.splice(indiceAtual, 1);
        
        // Atualizar status se mudou
        if (novoStatus && novoStatus !== cenarioMovido.status) {
            cenarioMovido.status = novoStatus;
        }
        
        // CRÍTICO: Ajustar novaPosicao APÓS remover o item do array
        // A novaPosicao foi calculada no array original (antes de remover o item)
        // Se arrastou para frente (indiceAtual < novaPosicao), a nova posição precisa ser decrementada
        // porque o item foi removido antes da nova posição, deslocando todos os itens seguintes
        // Exemplo: [A, B, C, D, E] - arrastar A (índice 0) para posição 3
        //   Após remover A: [B, C, D, E] (índices 0-3)
        //   novaPosicao original era 3, mas agora precisa ser 2 para inserir entre C e D
        if (novaPosicao !== null && indiceAtual < novaPosicao) {
            novaPosicao--;
        }
        // Se arrastou para trás (indiceAtual >= novaPosicao), não precisa ajustar
        // porque a novaPosicao já está correta no array após a remoção
        
        // Inserir na nova posição
        if (novaPosicao === null || novaPosicao >= cenarios.length) {
            // Adicionar no final
            cenarios.push(cenarioMovido);
        } else {
            // Inserir na posição especificada (já ajustada)
            cenarios.splice(novaPosicao, 0, cenarioMovido);
        }
        
        // Reatribuir IDs baseado na nova ordem
        const cenariosComNovosIds = reatribuirIdsCenarios(cenarios);
        
        // Atualizar via SprintService
        if (sprintService && sprintService.reordenarCenarios) {
            await sprintService.reordenarCenarios(sprintId, tarefaId, cenariosComNovosIds);
        } else {
            // Fallback: atualizar manualmente
            const tarefas = (sprint.tarefas || []).map(t => 
                t.id === tarefaId ? { ...t, cenarios: cenariosComNovosIds } : t
            );
            
            if (sprintService && sprintService.atualizarTarefas) {
                await sprintService.atualizarTarefas(sprintId, tarefas);
            } else {
                throw new Error('SprintService não disponível');
            }
        }
        
        // A UI será atualizada automaticamente via onSnapshot
    } catch (error) {
        console.error('Erro ao reordenar cenários:', error);
        throw error;
    }
};

const renderizarCenarios = () => {
    try {
        const elements = getPainelCenariosElements();
        const kanbanBoard = document.getElementById('kanban-cenarios-board');
        const mensagemVazia = document.getElementById('mensagem-nenhum-cenario');
        
        if (!kanbanBoard) {
            console.warn('Kanban board de cenários não encontrado no DOM');
            return;
        }

        // Limpa o board
        kanbanBoard.innerHTML = '';

        // Verifica se a view de editar cenário está aberta
        const viewEditarCenario = document.getElementById('view-editar-cenario');
        const isViewEditarCenarioAberta = viewEditarCenario && !viewEditarCenario.classList.contains('hidden');
        
        // Se não há tarefa selecionada, fecha o painel apenas se a view de editar cenário não estiver aberta
        if (!tarefaSelecionadaId) {
            if (!isViewEditarCenarioAberta) {
                fecharPainelCenarios();
            }
            return;
        }
        
        // Abre o painel apenas se a view de editar cenário não estiver aberta
        // Se a view de editar cenário estiver aberta, não interfere com ela
        if (!isViewEditarCenarioAberta) {
            if (!abrirPainelCenarios()) {
                return;
            }
        }

        // Obtém dados da tarefa e sprint
        const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
        const sprint = getSprint(sprintSelecionadaId);

        if (!tarefa || !sprint) {
            console.warn('[renderizarCenarios] Tarefa ou sprint não encontrada', { 
                sprintId: sprintSelecionadaId, 
                tarefaId: tarefaSelecionadaId,
                sprint: sprint ? 'encontrada' : 'não encontrada',
                tarefa: tarefa ? 'encontrada' : 'não encontrada'
            });
            return;
        }
        
        console.log('[renderizarCenarios] Renderizando cenários:', {
            sprint: sprint.nome,
            tarefa: tarefa.titulo,
            totalCenarios: tarefa.cenarios?.length || 0
        });

        // Atualiza o título da tarefa
        if (elements.tituloTarefaEl) {
            elements.tituloTarefaEl.textContent = tarefa.titulo || tarefa.nome || 'Cenários de Teste';
        }
        
        // Atualiza botão exportar PDF (habilitado se houver cenários)
        if (elements.btnExportarTarefaPDF) {
            const temCenarios = tarefa.cenarios && tarefa.cenarios.length > 0;
            elements.btnExportarTarefaPDF.disabled = !temCenarios;
            if (temCenarios) {
                elements.btnExportarTarefaPDF.classList.remove('opacity-50', 'cursor-not-allowed');
            } else {
                elements.btnExportarTarefaPDF.classList.add('opacity-50', 'cursor-not-allowed');
            }
        }
        
        // Atualiza breadcrumb
        const breadcrumbSprint = document.getElementById('breadcrumb-sprint-cenarios');
        const breadcrumbTarefa = document.getElementById('breadcrumb-tarefa-cenarios');
        if (breadcrumbSprint && sprint) {
            breadcrumbSprint.textContent = sprint.nome || 'Sprint';
        }
        if (breadcrumbTarefa && tarefa) {
            breadcrumbTarefa.textContent = tarefa.titulo || 'Tarefa';
        }

        // Verifica permissões (da tarefa primeiro, depois da sprint)
        const apenasVisualizador = ehApenasVisualizador(sprint);
        const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
        // Usa a permissão mais restritiva (se for visualizador da tarefa OU da sprint)
        const apenasVisualizadorFinal = apenasVisualizadorTarefa || apenasVisualizador;
        const podeEditar = podeEditarRecurso(sprint);
        // Verifica permissões da tarefa: owner da tarefa OU editor da tarefa OU owner/editor da sprint
        const podeEditarTarefa = (tarefa.ownerId === currentUser?.uid) ||
                                 (tarefa.sharedWith && tarefa.sharedWith[currentUser?.uid] === 'editor') ||
                                 ehOwnerRecurso(sprint) || 
                                 podeEditar;

        // Atualiza permissões dos botões (usa permissões da tarefa se disponível)
        atualizarPermissoesBotoes(elements, apenasVisualizadorFinal, podeEditar, podeEditarTarefa, sprint);

        // Status disponíveis para Kanban
        const statuses = [
            { id: 'pendente', nome: 'Pendente', cor: 'rgb(234, 179, 8)' },
            { id: 'em-progresso', nome: 'Em progresso', cor: 'rgb(59, 130, 246)' },
            { id: 'aprovado', nome: 'Aprovado', cor: 'rgb(34, 197, 94)' },
            { id: 'falhou', nome: 'Falhou', cor: 'rgb(239, 68, 68)' }
        ];

        // Renderiza estado vazio se não há cenários
        if (!tarefa.cenarios || tarefa.cenarios.length === 0) {
            kanbanBoard.classList.add('hidden');
            if (mensagemVazia) {
                mensagemVazia.classList.remove('hidden');
            }
            // Esconde barra de seleção se não há cenários
            const barraAcoes = document.getElementById('barra-acoes-selecao');
            if (barraAcoes) {
                barraAcoes.classList.add('hidden');
            }
            return;
        }
        
        // Mostra board e esconde mensagem vazia
        kanbanBoard.classList.remove('hidden');
        if (mensagemVazia) {
            mensagemVazia.classList.add('hidden');
        }
        
        // Esconde barra de seleção ao renderizar (será mostrada quando houver seleção)
        const barraAcoes = document.getElementById('barra-acoes-selecao');
        if (barraAcoes) {
            barraAcoes.classList.add('hidden');
        }
        
        // Limpa seleções ao renderizar (se a função estiver disponível)
        if (typeof desselecionarTodosCenarios === 'function') {
            desselecionarTodosCenarios();
        } else {
            // Fallback: limpa checkboxes diretamente
            const checkboxes = document.querySelectorAll('.checkbox-cenario');
            checkboxes.forEach(checkbox => {
                checkbox.checked = false;
            });
        }

        // Função auxiliar para normalizar status
        const normalizarStatus = (status) => {
            if (!status) return 'pendente';
            const statusLower = status.toLowerCase();
            if (statusLower === 'pendente' || statusLower === 'penden') return 'pendente';
            if (statusLower === 'em progresso' || statusLower === 'em-progresso' || statusLower === 'em progress') return 'em-progresso';
            if (statusLower === 'aprovado' || statusLower === 'aprovad') return 'aprovado';
            if (statusLower === 'falhou' || statusLower === 'falh') return 'falhou';
            return 'pendente';
        };

        // Renderiza colunas Kanban
        // Criar mapa de índice para cada cenário na tarefa completa
        const indicesCenarios = new Map();
        (tarefa.cenarios || []).forEach((c, index) => {
            indicesCenarios.set(c.id, index);
        });
        
        kanbanBoard.innerHTML = statuses.map(status => {
            const cenariosStatus = tarefa.cenarios.filter(c => {
                const statusNormalizado = normalizarStatus(c.status);
                return statusNormalizado === status.id;
            });
            
            return `
                <div class="trello-column flex flex-col flex-shrink-0" data-status="${status.id}" style="background: var(--color-bg-secondary); border-radius: 8px; width: 300px; min-width: 300px; max-height: calc(100vh - 200px); margin-right: 12px;">
                    <div class="px-4 py-3 flex items-center justify-between flex-shrink-0 border-b" style="border-color: var(--color-border);">
                        <div class="flex items-center gap-2 min-w-0 flex-1">
                            <div class="w-3 h-3 rounded-full flex-shrink-0" style="background: ${status.cor};"></div>
                            <h3 class="text-sm font-semibold truncate" style="color: var(--color-text);">${status.nome}</h3>
                            <span class="px-2 py-0.5 text-xs font-medium rounded-full flex-shrink-0" style="background: var(--color-bg-secondary); color: var(--color-text-secondary);">
                                ${cenariosStatus.length}
                            </span>
                        </div>
                    </div>
                    <div class="flex-1 overflow-y-auto px-3 py-3 space-y-3 kanban-scroll cenario-drop-zone" data-status="${status.id}" style="scrollbar-width: thin; min-height: 200px;">
                        ${cenariosStatus.map(cenario => {
                            // Usa permissões da tarefa (mais restritivas)
                            const indice = indicesCenarios.get(cenario.id) ?? null;
                            const card = criarCardCenarioKanban(cenario, apenasVisualizadorFinal, sprint.id, tarefa.id, indice);
                            return card.outerHTML;
                        }).join('')}
                        ${cenariosStatus.length === 0 ? `
                            <div class="text-center py-12 px-4">
                                <p class="text-xs" style="color: var(--color-text-tertiary);">Nenhum cenário ${status.id === 'pendente' ? 'pendente' : status.id === 'em-progresso' ? 'em progresso' : status.id === 'aprovado' ? 'aprovado' : 'falhou'}</p>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
        
        // Adiciona event listeners aos cards após renderizar
        setTimeout(() => {
            adicionarEventListenersCenarios();
        }, 0);
    } catch (error) {
        console.error('Erro ao renderizar cenários:', error);
    }
};

// Função para criar card de cenário no estilo Kanban (compacto)
const criarCardCenarioKanban = (cenario, apenasVisualizador, sprintId, tarefaId, indiceCenario = null) => {
    // Normalizar status
    const normalizarStatus = (status) => {
        if (!status) return 'pendente';
        const statusLower = status.toLowerCase();
        if (statusLower === 'pendente' || statusLower === 'penden') return 'pendente';
        if (statusLower === 'em progresso' || statusLower === 'em-progresso' || statusLower === 'em progress') return 'em-progresso';
        if (statusLower === 'aprovado' || statusLower === 'aprovad') return 'aprovado';
        if (statusLower === 'falhou' || statusLower === 'falh') return 'falhou';
        return 'pendente';
    };
    
    const statusNormalizado = normalizarStatus(cenario.status);
    // Função auxiliar para obter cor de status usando variáveis CSS
    const getStatusColor = (status) => {
        switch(status) {
            case 'pendente': return 'var(--color-status-pendente)';
            case 'em-progresso': return 'rgb(59, 130, 246)'; // Manter cor específica para em-progresso
            case 'aprovado': return 'var(--color-status-aprovado)';
            case 'falhou': return 'var(--color-status-falhou)';
            default: return 'var(--color-status-pendente)';
        }
    };
    // Função auxiliar para obter cor de status em rgba com 0.25 de opacidade para background
    const getStatusColorRgba = (status) => {
        switch(status) {
            case 'pendente': return 'rgba(234, 179, 8, 0.25)';
            case 'em-progresso': return 'rgba(59, 130, 246, 0.25)';
            case 'aprovado': return 'rgba(34, 197, 94, 0.25)';
            case 'falhou': return 'rgba(239, 68, 68, 0.25)';
            default: return 'rgba(234, 179, 8, 0.25)';
        }
    };
    const statuses = [
        { id: 'pendente', nome: 'Pendente', cor: getStatusColor('pendente') },
        { id: 'em-progresso', nome: 'Em progresso', cor: getStatusColor('em-progresso') },
        { id: 'aprovado', nome: 'Aprovado', cor: getStatusColor('aprovado') },
        { id: 'falhou', nome: 'Falhou', cor: getStatusColor('falhou') }
    ];
    const statusInfo = statuses.find(s => s.id === statusNormalizado) || statuses[0];
    const statusIcon = getStatusIcon(cenario.status || 'Pendente');
    
    // Contar evidências
    const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
    const evidenciasCount = evidencias ? evidencias.length : 0;
    
    // Descrição (usar passos ou resultadoEsperado se não houver descrição)
    const descricao = cenario.descricao || cenario.passos || cenario.resultadoEsperado || 'Sem descrição';
    
    const item = document.createElement('div');
    // Adicionar cursor-pointer apenas se não for draggable (apenas visualizador)
    // Se for draggable, o CSS .draggable-cenario já define cursor: grab
    if (apenasVisualizador) {
        item.className = 'cenario-card cursor-pointer fade-in';
    } else {
        item.className = 'cenario-card fade-in';
    }
    item.style.background = 'var(--color-bg)';
    item.style.borderRadius = '8px';
    item.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 1px 2px';
    item.style.transition = 'box-shadow 100ms ease-in 0s, transform 100ms ease-in 0s, opacity 200ms ease-in 0s';
    item.style.wordWrap = 'break-word';
    item.style.overflowWrap = 'break-word';
    item.style.padding = '12px';
    item.style.marginBottom = '0';
    item.setAttribute('data-cenario-id', cenario.id);
    item.setAttribute('data-sprint-id', sprintId);
    item.setAttribute('data-tarefa-id', tarefaId);
    item.setAttribute('data-status', statusNormalizado);
    
    // Adicionar atributos draggable apenas se não for apenas visualizador
    if (!apenasVisualizador) {
        item.setAttribute('draggable', 'true');
        item.classList.add('draggable-cenario');
        if (indiceCenario !== null) {
            item.setAttribute('data-cenario-index', indiceCenario);
        }
    } else {
        item.setAttribute('draggable', 'false');
    }
    
    // Hover effects
    item.onmouseover = function() {
        this.style.boxShadow = 'rgba(15, 15, 15, 0.2) 0px 2px 8px';
        this.style.transform = 'translateY(-2px)';
    };
    item.onmouseout = function() {
        this.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 1px 2px';
        this.style.transform = 'translateY(0)';
    };
    
    item.innerHTML = `
        <div class="mb-2">
            ${!apenasVisualizador ? `
            <div class="mb-2 ${modoSelecaoAtivo ? '' : 'hidden'}">
                <input 
                    type="checkbox" 
                    class="checkbox-cenario cursor-pointer" 
                    data-cenario-id="${cenario.id}"
                    onclick="event.stopPropagation(); atualizarContadorSelecao()"
                    style="width: 16px; height: 16px; accent-color: var(--color-action-primary);"
                />
            </div>
            ` : ''}
            <!-- Primeira linha: ID e Status -->
            <div class="flex items-center justify-between mb-1">
                <span class="text-xs px-1.5 py-0.5 rounded flex-shrink-0" style="background: var(--color-bg-secondary); color: var(--color-text-secondary); font-family: monospace;">${escapeHtml(cenario.id || '')}</span>
                <div class="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium flex-shrink-0" 
                     style="background: ${statusInfo.cor.includes('var(') ? statusInfo.cor.replace('var(--color-status-', 'var(--color-status-').replace(')', '), 0.2)') : statusInfo.cor.replace('rgb', 'rgba').replace(')', ', 0.2)')}; color: ${statusInfo.cor};">
                    ${statusIcon}
                    <span>${statusInfo.nome}</span>
                </div>
            </div>
            <!-- Segunda linha: Título -->
            <h3 class="text-sm font-semibold mb-1 truncate" style="color: var(--color-text);">${escapeHtml(cenario.titulo || 'Sem título')}</h3>
            <!-- Funcionalidade -->
            <p class="text-xs mb-2" style="color: var(--color-text-secondary);">${escapeHtml(cenario.funcionalidade || 'Sem funcionalidade especificada')}</p>
        </div>
        
        <p class="text-xs mb-3 line-clamp-2" style="color: var(--color-text-secondary);">
            ${escapeHtml(descricao)}
        </p>
        
        <div class="flex items-center justify-between pt-3 border-t" style="border-color: var(--color-border);">
            <div class="flex items-center gap-1 text-xs" style="color: var(--color-text-secondary);">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                <span>${evidenciasCount} evidência${evidenciasCount !== 1 ? 's' : ''}</span>
            </div>
            ${!apenasVisualizador ? `
            <select 
                data-cenario-status-id="${cenario.id}"
                class="px-2 py-1 rounded text-xs font-medium transition-colors border-none outline-none cursor-pointer"
                style="background-color: ${getStatusColorRgba(statusNormalizado)}; opacity: 1; color: var(--color-text);"
                onchange="atualizarStatusCenario('${sprintId}', '${tarefaId}', '${cenario.id}', this.value)"
                onclick="event.stopPropagation()"
            >
                <option value="pendente" ${statusNormalizado === 'pendente' ? 'selected' : ''}>Pendente</option>
                <option value="em-progresso" ${statusNormalizado === 'em-progresso' ? 'selected' : ''}>Em progresso</option>
                <option value="aprovado" ${statusNormalizado === 'aprovado' ? 'selected' : ''}>Aprovado</option>
                <option value="falhou" ${statusNormalizado === 'falhou' ? 'selected' : ''}>Falhou</option>
            </select>
            ` : `
            <span class="px-2 py-1 rounded text-xs font-medium" style="background: ${getStatusColor(statusNormalizado)}; opacity: 0.2; color: var(--color-text);">
                ${statusInfo.nome}
            </span>
            `}
        </div>
    `;
    
    return item;
};

// Variáveis globais para rastrear estado do drag and drop
let draggedCenarioElement = null;
let draggedCenarioData = null;
let dragOverElement = null;

// Variáveis para rastrear movimento do mouse e distinguir clique de drag
let dragStartPos = null;
let hasMoved = false;
let isDragging = false;

/**
 * Handler para mousedown - inicia rastreamento de movimento
 */
const handleMouseDown = (e) => {
    const card = e.target.closest('.cenario-card');
    if (!card || card.getAttribute('draggable') !== 'true') {
        return;
    }
    
    // Não rastrear se clicar em elementos interativos
    const interactiveElements = ['select', 'button', 'input', 'a'];
    if (interactiveElements.includes(e.target.tagName.toLowerCase()) || 
        e.target.closest('select, button, input, a')) {
        return;
    }
    
    // Inicializar rastreamento
    dragStartPos = { x: e.clientX, y: e.clientY };
    hasMoved = false;
    isDragging = false;
    
    // Adicionar listener temporário para mousemove
    const handleMouseMove = (moveEvent) => {
        if (!dragStartPos) return;
        
        const deltaX = Math.abs(moveEvent.clientX - dragStartPos.x);
        const deltaY = Math.abs(moveEvent.clientY - dragStartPos.y);
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        // Se moveu mais de 5px, considera como drag
        if (distance > 5) {
            hasMoved = true;
            isDragging = true;
        }
    };
    
    // Adicionar listener temporário para mouseup
    const handleMouseUp = (upEvent) => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        
        // Se não houve movimento, resetar imediatamente para permitir click
        if (!hasMoved) {
            dragStartPos = null;
            hasMoved = false;
            isDragging = false;
        } else {
            // Se houve movimento, resetar flags globais imediatamente
            // para não afetar outros cards. O handleDragEnd fará o reset final
            // mas não devemos esperar por ele para não bloquear outros cards
            dragStartPos = null;
            // hasMoved e isDragging serão resetados no handleDragEnd imediatamente
            // Não usar delay aqui para não bloquear cliques em outros cards
        }
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp, { once: true });
};

/**
 * Handler para início do drag
 */
const handleDragStart = (e) => {
    draggedCenarioElement = e.target.closest('.cenario-card');
    if (!draggedCenarioElement) {
        e.preventDefault();
        return false;
    }
    
    // Verificar permissões - apenas editores podem arrastar
    const isDraggable = draggedCenarioElement.getAttribute('draggable') === 'true';
    if (!isDraggable) {
        e.preventDefault();
        return false;
    }
    
    // Não permitir drag se clicar em elementos interativos
    const interactiveElements = ['select', 'button', 'input', 'a'];
    if (interactiveElements.includes(e.target.tagName.toLowerCase()) || 
        e.target.closest('select, button, input, a')) {
        e.preventDefault();
        return false;
    }
    
    // CRÍTICO: Verificar se houve movimento antes de permitir drag
    // Usar apenas a propriedade do elemento específico, não flags globais
    // que podem estar true de outro card sendo arrastado
    const cardWasDragged = draggedCenarioElement._cardWasDragged === true;
    
    // Se não houve movimento detectado neste card específico, cancelar o drag
    // para permitir que o click funcione
    if (!cardWasDragged) {
        // Resetar flag do card para garantir que o click funcione
        draggedCenarioElement._cardWasDragged = false;
        e.preventDefault();
        draggedCenarioElement = null;
        // Resetar flags globais imediatamente para não afetar outros cards
        hasMoved = false;
        isDragging = false;
        return false;
    }
    
    // Marcar que está arrastando (apenas para rastreamento interno, não usado em click handler)
    isDragging = true;
    
    // Armazenar dados do cenário sendo arrastado
    draggedCenarioData = {
        cenarioId: draggedCenarioElement.getAttribute('data-cenario-id'),
        sprintId: draggedCenarioElement.getAttribute('data-sprint-id'),
        tarefaId: draggedCenarioElement.getAttribute('data-tarefa-id'),
        statusAtual: draggedCenarioElement.getAttribute('data-status'),
        indice: draggedCenarioElement.getAttribute('data-cenario-index')
    };
    
    // Adicionar classe visual
    draggedCenarioElement.classList.add('dragging');
    draggedCenarioElement.style.opacity = '0.5';
    
    // Definir dados de transferência
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', draggedCenarioElement.outerHTML);
    
    return true;
};

/**
 * Handler para drag over (quando arrasta sobre um elemento)
 */
const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const dropZone = e.target.closest('.cenario-drop-zone');
    const cenarioCard = e.target.closest('.cenario-card');
    
    // Remover classe de drag-over anterior
    if (dragOverElement && dragOverElement !== e.target) {
        dragOverElement.classList.remove('drag-over');
    }
    
    // Adicionar feedback visual na zona de drop ou no card
    if (dropZone) {
        dropZone.classList.add('drag-over');
        dragOverElement = dropZone;
    } else if (cenarioCard && cenarioCard !== draggedCenarioElement) {
        cenarioCard.classList.add('drag-over');
        dragOverElement = cenarioCard;
    }
    
    return false;
};

/**
 * Handler para drag leave (quando sai de um elemento)
 */
const handleDragLeave = (e) => {
    const dropZone = e.target.closest('.cenario-drop-zone');
    const cenarioCard = e.target.closest('.cenario-card');
    
    if (dropZone) {
        dropZone.classList.remove('drag-over');
    }
    if (cenarioCard) {
        cenarioCard.classList.remove('drag-over');
    }
};

/**
 * Handler para drop (quando solta o elemento)
 */
const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!draggedCenarioData || !draggedCenarioElement) {
        return false;
    }
    
    // Remover classes de feedback visual
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    
    const dropZone = e.target.closest('.cenario-drop-zone');
    const targetCard = e.target.closest('.cenario-card');
    
    if (!dropZone) {
        return false;
    }
    
    // Obter novo status da zona de drop
    const novoStatus = dropZone.getAttribute('data-status');
    
    // Calcular nova posição
    let novaPosicao = null;
    
    // Obter tarefa para calcular posição correta
    const tarefa = getTarefa(draggedCenarioData.sprintId, draggedCenarioData.tarefaId);
    if (!tarefa || !tarefa.cenarios) {
        return false;
    }
    
    // Se soltou sobre um card específico, usar a posição desse card
    if (targetCard && targetCard !== draggedCenarioElement) {
        const targetIndex = targetCard.getAttribute('data-cenario-index');
        if (targetIndex !== null) {
            novaPosicao = parseInt(targetIndex, 10);
            // Se arrastou para baixo, incrementar posição
            const rect = targetCard.getBoundingClientRect();
            const dropY = e.clientY;
            const cardCenterY = rect.top + rect.height / 2;
            if (dropY > cardCenterY) {
                novaPosicao++;
            }
            // Garantir que não exceda o tamanho do array
            if (novaPosicao > tarefa.cenarios.length) {
                novaPosicao = tarefa.cenarios.length;
            }
        }
    } else {
        // Se soltou na zona vazia, calcular posição baseada nos cenários do mesmo status
        const cenariosMesmoStatus = tarefa.cenarios.filter(c => {
            const statusNormalizado = (c.status || '').toLowerCase();
            if (novoStatus === 'pendente') return statusNormalizado === 'pendente' || statusNormalizado === 'penden';
            if (novoStatus === 'em-progresso') return statusNormalizado === 'em-progresso' || statusNormalizado.includes('progresso');
            if (novoStatus === 'aprovado') return statusNormalizado === 'aprovado' || statusNormalizado === 'aprovad';
            if (novoStatus === 'falhou') return statusNormalizado === 'falhou' || statusNormalizado === 'falh';
            return false;
        });
        
        // Se há cenários do mesmo status, adicionar após o último
        if (cenariosMesmoStatus.length > 0) {
            const ultimoCenario = cenariosMesmoStatus[cenariosMesmoStatus.length - 1];
            const ultimoIndice = tarefa.cenarios.findIndex(c => c.id === ultimoCenario.id);
            novaPosicao = ultimoIndice + 1;
        } else {
            // Se não há cenários do mesmo status, adicionar no final
            novaPosicao = tarefa.cenarios.length;
        }
    }
    
    // Chamar função de reordenação
    try {
        await reordenarCenarios(
            draggedCenarioData.sprintId,
            draggedCenarioData.tarefaId,
            draggedCenarioData.cenarioId,
            novaPosicao,
            novoStatus
        );
    } catch (error) {
        console.error('Erro ao reordenar cenários:', error);
        mostrarModalErro('Não foi possível reordenar o cenário. Tente novamente.');
    }
    
    return false;
};

/**
 * Handler para fim do drag
 */
const handleDragEnd = (e) => {
    // Remover classes visuais
    if (draggedCenarioElement) {
        draggedCenarioElement.classList.remove('dragging');
        draggedCenarioElement.style.opacity = '';
        
        // Limpar timeout de dragstart se existir
        if (draggedCenarioElement._dragStartTimeout) {
            clearTimeout(draggedCenarioElement._dragStartTimeout);
            draggedCenarioElement._dragStartTimeout = null;
        }
        
        // Resetar flag _cardWasDragged já que o drag foi completado
        draggedCenarioElement._cardWasDragged = false;
        
        // Marcar que o drag foi completado para prevenir click neste card específico
        draggedCenarioElement._dragCompleted = true;
        
        // Resetar flag após um delay para permitir próximo drag/click neste card
        setTimeout(() => {
            if (draggedCenarioElement) {
                draggedCenarioElement._dragCompleted = false;
            }
        }, 200);
    }
    
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    
    // CRÍTICO: Resetar flags globais IMEDIATAMENTE para não afetar outros cards
    // Não usar delay aqui, pois isso bloqueia cliques em outros cards
    draggedCenarioElement = null;
    draggedCenarioData = null;
    dragOverElement = null;
    dragStartPos = null;
    hasMoved = false;
    isDragging = false;
};

// Função unificada para adicionar todos os event listeners aos cards de cenários
const adicionarEventListenersCenarios = () => {
    const cards = document.querySelectorAll('[data-cenario-id]');
    
    // Clonar cards uma única vez para remover listeners anteriores
    cards.forEach(card => {
        const newCard = card.cloneNode(true);
        card.parentNode.replaceChild(newCard, card);
        
        // Verificar se o card é draggable
        const isDraggable = newCard.getAttribute('draggable') === 'true';
        
        // Usar propriedades no elemento para rastrear estado de drag
        // Isso persiste entre eventos e é acessível em todos os handlers
        newCard._cardWasDragged = false;
        newCard._dragCompleted = false;
        
        // Adicionar listener de click (só funciona se não houver drag)
        newCard.addEventListener('click', (e) => {
            // Verificar primeiro se drag foi completado neste card específico
            // Usar apenas propriedades do card, não flags globais que afetam outros cards
            if (newCard._dragCompleted) {
                newCard._dragCompleted = false;
                return;
            }
            
            // Verificar se houve movimento significativo neste card específico
            // NÃO usar hasMoved ou isDragging globais, pois podem estar true de outro card
            if (newCard._cardWasDragged) {
                newCard._cardWasDragged = false;
                return;
            }
            
            // Não abrir se clicar no botão Editar, no select de status ou no checkbox
            if (e.target.closest('.btn-detalhes-cenario, select, [data-cenario-status-id], .checkbox-cenario')) {
                return;
            }
            
            const cenarioId = newCard.dataset.cenarioId;
            debugLog('Clique no card de cenário:', cenarioId);
            if (cenarioId) {
                try {
                    debugLog('Chamando abrirModalCenario com ID:', cenarioId);
                    abrirModalCenario(cenarioId);
                } catch (error) {
                    console.error('Erro ao abrir modal de cenário:', error);
                }
            } else {
                debugLog('Cenário ID não encontrado no card');
            }
        });
        
        // Adicionar listeners de drag apenas se o card for draggable
        if (isDraggable) {
            // Listener de mousedown para rastrear movimento e prevenir click se houver drag
            newCard.addEventListener('mousedown', (e) => {
                // Não rastrear se clicar em elementos interativos
                const interactiveElements = ['select', 'button', 'input', 'a'];
                if (interactiveElements.includes(e.target.tagName.toLowerCase()) || 
                    e.target.closest('select, button, input, a')) {
                    return;
                }
                
                // Inicializar rastreamento
                dragStartPos = { x: e.clientX, y: e.clientY };
                hasMoved = false;
                isDragging = false;
                newCard._cardWasDragged = false;
                
                // Adicionar listener temporário para mousemove
                const handleMouseMove = (moveEvent) => {
                    if (!dragStartPos) return;
                    
                    const deltaX = Math.abs(moveEvent.clientX - dragStartPos.x);
                    const deltaY = Math.abs(moveEvent.clientY - dragStartPos.y);
                    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
                    
                    // Se moveu mais de 5px, considera como drag
                    if (distance > 5) {
                        hasMoved = true;
                        isDragging = true;
                        newCard._cardWasDragged = true;
                    }
                };
                
                // Adicionar listener temporário para mouseup
                const handleMouseUp = () => {
                    document.removeEventListener('mousemove', handleMouseMove);
                    document.removeEventListener('mouseup', handleMouseUp);
                    
                    // Se não houve movimento, resetar imediatamente para permitir click
                    if (!hasMoved) {
                        dragStartPos = null;
                        hasMoved = false;
                        isDragging = false;
                        newCard._cardWasDragged = false;
                    } else {
                        // Se houve movimento, resetar flags globais imediatamente
                        // para não afetar outros cards
                        dragStartPos = null;
                        // hasMoved e isDragging serão resetados no handleDragEnd
                        
                        // CRÍTICO: Resetar _cardWasDragged após um delay se o dragstart não foi chamado
                        // Isso previne que a flag permaneça true se o usuário soltar antes do dragstart disparar
                        // O dragstart normalmente dispara imediatamente após mousemove detectar movimento,
                        // mas se o usuário soltar muito rápido, pode não disparar
                        const dragStartTimeout = setTimeout(() => {
                            // Se chegou aqui após 300ms e isDragging ainda é false,
                            // significa que o dragstart nunca foi chamado
                            // Resetar a flag para permitir cliques futuros
                            if (newCard._cardWasDragged && !isDragging) {
                                newCard._cardWasDragged = false;
                            }
                        }, 300);
                        
                        // Armazenar timeout no card para poder cancelar se necessário
                        newCard._dragStartTimeout = dragStartTimeout;
                        
                        // Se o dragstart for chamado, o handleDragEnd vai resetar a flag
                        // e limpar o timeout
                    }
                };
                
                document.addEventListener('mousemove', handleMouseMove);
                document.addEventListener('mouseup', handleMouseUp, { once: true });
            });
            
            // Listeners de drag
            newCard.addEventListener('dragstart', handleDragStart);
            newCard.addEventListener('dragend', handleDragEnd);
        }
        
        // Event listener para checkbox
        const checkbox = newCard.querySelector('.checkbox-cenario');
        if (checkbox) {
            checkbox.addEventListener('change', () => {
                atualizarContadorSelecao();
            });
        }
        
        // Botão Editar (opcional - nem todos os cards têm esse botão)
        const btnDetalhes = newCard.querySelector('.btn-detalhes-cenario');
        if (btnDetalhes) {
            btnDetalhes.addEventListener('click', (e) => {
                e.stopPropagation();
                try {
                    const cenarioId = e.currentTarget.dataset.id || newCard.dataset.cenarioId;
                    debugLog('Clique no botão Editar, cenarioId:', cenarioId);
                    if (!cenarioId) {
                        console.error('ID do cenário não encontrado no botão');
                        return;
                    }
                    debugLog('Chamando abrirModalCenario com ID:', cenarioId);
                    abrirModalCenario(cenarioId);
                } catch (error) {
                    console.error('Erro ao abrir detalhes do cenário:', error);
                }
            });
        }
        // Nota: Nem todos os cards de cenário têm botão "Editar" (ex: cards no dashboard)
        // Por isso não avisamos quando o botão não é encontrado
    });
    
    // Configurar zonas de drop (apenas uma vez, não precisa clonar)
    const dropZones = document.querySelectorAll('.cenario-drop-zone');
    dropZones.forEach(zone => {
        // Remover listeners anteriores se existirem
        const newZone = zone.cloneNode(true);
        zone.parentNode.replaceChild(newZone, zone);
        
        newZone.addEventListener('dragover', handleDragOver);
        newZone.addEventListener('dragleave', handleDragLeave);
        newZone.addEventListener('drop', handleDrop);
    });
};


/**
 * @function atualizarUIOtimista
 * Atualiza a UI imediatamente após exclusão ou restauração, antes da sincronização do Firestore
 * @param {string} tipo - Tipo de item: 'sprint', 'tarefa', 'cenario'
 * @param {string} itemId - ID do item
 * @param {string} acao - Ação realizada: 'excluir' ou 'restaurar'
 * @param {Object} opcoes - Opções adicionais (sprintId, tarefaId, etc)
 */
const atualizarUIOtimista = (tipo, itemId, acao, opcoes = {}) => {
    const { sprintId, tarefaId } = opcoes;
    
    // Atualiza estado local baseado no tipo
    if (tipo === 'sprint') {
        if (acao === 'excluir') {
            // Remove da lista de sprints ativas
            if (appState) {
                const sprints = appState.sprints || [];
                const sprintsAtualizadas = sprints.filter(s => s.id !== itemId);
                appState.setSprints(sprintsAtualizadas);
                estado = sprintsAtualizadas;
            }
            
            // Limpa seleção se a sprint excluída estava selecionada
            if (sprintSelecionadaId === itemId) {
                sprintSelecionadaId = null;
                tarefaSelecionadaId = null;
                if (appState) {
                    appState.selectSprint(null);
                    appState.selectTarefa(null);
                }
            }
            
            // Adiciona animação de fade-out no elemento se existir
            const elemento = document.querySelector(`[data-sprint-id="${itemId}"]`);
            if (elemento) {
                elemento.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
                elemento.style.opacity = '0';
                elemento.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    if (elemento.parentNode) {
                        elemento.remove();
                    }
                }, 300);
            }
            
            // Atualiza UI
            renderizarSprints();
            renderizarTarefas(); // Limpa área de tarefas se estava visualizando
            renderizarCenarios(); // Limpa área de cenários se estava visualizando
            
            // Atualiza dashboard se estiver visível
            const viewDashboard = document.getElementById('view-dashboard');
            if (viewDashboard && !viewDashboard.classList.contains('hidden')) {
                renderizarDashboard();
            }
            
        } else if (acao === 'restaurar') {
            // Remove da lista de excluídas e adiciona às ativas
            const sprintRestaurada = sprintsExcluidas.find(s => s.id === itemId);
            if (sprintRestaurada) {
                sprintsExcluidas = sprintsExcluidas.filter(s => s.id !== itemId);
                
                // Adiciona às sprints ativas
                const sprintAtiva = { ...sprintRestaurada, excluida: false, excluidaEm: null, excluidaPor: null };
                if (appState) {
                    const sprints = appState.sprints || [];
                    appState.setSprints([...sprints, sprintAtiva]);
                    estado = [...estado, sprintAtiva];
                }
                
                // Atualiza badge de contador
                const badgeContador = document.getElementById('badge-lixeira-contador');
                if (badgeContador) {
                    const count = sprintsExcluidas.length;
                    if (count > 0) {
                        badgeContador.textContent = count > 99 ? '99+' : count;
                        badgeContador.classList.remove('hidden');
                    } else {
                        badgeContador.classList.add('hidden');
                    }
                }
                
                // Se a lixeira ficou vazia e estamos nela, volta para sprints ativas
                if (mostrarLixeira && sprintsExcluidas.length === 0) {
                    mostrarLixeira = false;
                    const btnToggleAtivas = document.getElementById('btn-toggle-ativas');
                    const btnToggleLixeira = document.getElementById('btn-toggle-lixeira');
                    if (btnToggleAtivas && btnToggleLixeira) {
                        btnToggleAtivas.style.background = 'var(--color-bg)';
                        btnToggleAtivas.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 1px 2px';
                        btnToggleAtivas.style.color = 'var(--color-text)';
                        btnToggleLixeira.style.background = 'transparent';
                        btnToggleLixeira.style.boxShadow = 'none';
                        btnToggleLixeira.style.color = 'var(--color-text-secondary)';
                    }
                }
            }
            
            // Atualiza UI
            renderizarSprints();
            
            // Atualiza dashboard se estiver visível
            const viewDashboard = document.getElementById('view-dashboard');
            if (viewDashboard && !viewDashboard.classList.contains('hidden')) {
                renderizarDashboard();
            }
        }
        
    } else if (tipo === 'tarefa' && sprintId) {
        if (acao === 'excluir') {
            // Remove tarefa do estado local
            if (appState) {
                const sprint = appState.getSprint(sprintId);
                if (sprint) {
                    const tarefasAtualizadas = (sprint.tarefas || []).filter(t => t.id !== itemId);
                    sprint.tarefas = tarefasAtualizadas;
                    appState.setSprints([...appState.sprints]);
                }
            }
            
            // Limpa seleção se a tarefa excluída estava selecionada
            if (tarefaSelecionadaId === itemId) {
                tarefaSelecionadaId = null;
                if (appState) {
                    appState.selectTarefa(null);
                }
            }
            
            // Adiciona animação de fade-out no elemento se existir
            const elemento = document.querySelector(`[data-tarefa-id="${itemId}"]`);
            if (elemento) {
                elemento.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
                elemento.style.opacity = '0';
                elemento.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    if (elemento.parentNode) {
                        elemento.remove();
                    }
                }, 300);
            }
            
            // Atualiza UI
            renderizarTarefas();
            renderizarCenarios(); // Limpa cenários da tarefa excluída
        }
        
    } else if (tipo === 'cenario' && sprintId && tarefaId) {
        if (acao === 'excluir') {
            // Remove cenário do estado local
            if (appState) {
                const sprint = appState.getSprint(sprintId);
                if (sprint) {
                    const tarefa = appState.getTarefa(sprintId, tarefaId);
                    if (tarefa) {
                        const cenariosAtualizados = (tarefa.cenarios || []).filter(c => c.id !== itemId);
                        tarefa.cenarios = cenariosAtualizados;
                        const tarefasAtualizadas = (sprint.tarefas || []).map(t => 
                            t.id === tarefaId ? tarefa : t
                        );
                        sprint.tarefas = tarefasAtualizadas;
                        appState.setSprints([...appState.sprints]);
                    }
                }
            }
            
            // Adiciona animação de fade-out no elemento se existir
            const elemento = document.querySelector(`[data-cenario-id="${itemId}"]`);
            if (elemento) {
                elemento.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
                elemento.style.opacity = '0';
                elemento.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    if (elemento.parentNode) {
                        elemento.remove();
                    }
                }, 300);
            }
            
            // Atualiza UI
            renderizarCenarios();
        }
    }
};

// Função original de renderização
const _renderizarUIOriginal = () => {
    renderizarSprints();
    renderizarTarefas();
    renderizarCenarios();
};

// Versão otimizada com debounce (300ms) para evitar renderizações excessivas
const renderizarUI = debounce(_renderizarUIOriginal, 300);

// Versão imediata para casos onde é necessário renderizar imediatamente
const renderizarUIImediato = () => {
    _renderizarUIOriginal();
};

// =================================================================
// FUNÇÕES DE COMPARTILHAMENTO
// =================================================================

// Variável para armazenar o contexto atual de compartilhamento (sprint, tarefa, etc.)
let compartilhamentoContexto = null; // { tipo: 'sprint' | 'tarefa' | 'cenario' | 'documento', id: string, dados: object }

/**
 * Verifica se o usuário atual pode ler um recurso
 */
const podeLerRecurso = (recurso) => {
    if (!currentUser || !currentUser.uid) return false;
    if (!recurso) return false;
    
    const ownerId = recurso.ownerId;
    const sharedWithIds = recurso.sharedWithIds || [];
    
    return ownerId === currentUser.uid || sharedWithIds.includes(currentUser.uid);
};

/**
 * Verifica se o usuário atual pode editar um recurso
 */
// Usa sharingService se disponível, senão usa implementação legada
const podeEditarRecurso = (recurso) => {
    if (!currentUser || !currentUser.uid) return false;
    if (!recurso) return false;
    
    // Usa sharingService se disponível
    if (sharingService && sharingService.podeEditar) {
        return sharingService.podeEditar(recurso, currentUser.uid);
    }
    
    // Fallback para implementação legada
    const ownerId = recurso.ownerId;
    const sharedWith = recurso.sharedWith || {};
    
    if (ownerId === currentUser.uid) return true;
    return sharedWith[currentUser.uid] === 'editor';
};

/**
 * Verifica se o usuário atual é apenas visualizador (não pode editar)
 */
const ehApenasVisualizador = (recurso) => {
    if (!currentUser || !currentUser.uid) return false;
    if (!recurso) return false;
    
    // Se é owner, não é apenas visualizador
    if (recurso.ownerId === currentUser.uid) return false;
    
    // Se pode editar, não é apenas visualizador
    if (podeEditarRecurso(recurso)) return false;
    
    // Se está compartilhado, verifica se é viewer
    const sharedWith = recurso.sharedWith || {};
    const sharedWithIds = recurso.sharedWithIds || [];
    
    // Se está na lista de compartilhados mas não é editor, é apenas visualizador
    if (sharedWithIds.includes(currentUser.uid)) {
        return sharedWith[currentUser.uid] === 'viewer' || !sharedWith[currentUser.uid];
    }
    
    return false;
};

/**
 * Verifica se o usuário atual é apenas visualizador de uma tarefa específica
 * Considera tanto as permissões da tarefa quanto da sprint
 * IMPORTANTE: Se a sprint está compartilhada como viewer, a tarefa também é apenas visualização
 */
const ehApenasVisualizadorTarefa = (tarefa, sprint) => {
    if (!currentUser || !currentUser.uid) return false;
    if (!tarefa) return false;
    
    // Se é owner da tarefa, não é apenas visualizador
    if (tarefa.ownerId === currentUser.uid) return false;
    
    // PRIMEIRO: Verifica se a tarefa está compartilhada diretamente
    const tarefaSharedWith = tarefa.sharedWith || {};
    const tarefaSharedWithIds = tarefa.sharedWithIds || [];
    
    if (tarefaSharedWithIds.includes(currentUser.uid)) {
        // Se é editor da tarefa, não é apenas visualizador
        if (tarefaSharedWith[currentUser.uid] === 'editor') return false;
        // Se é viewer da tarefa OU não tem role definida, é apenas visualizador
        if (tarefaSharedWith[currentUser.uid] === 'viewer' || !tarefaSharedWith[currentUser.uid]) {
            return true; // É apenas visualizador da tarefa
        }
    }
    
    // SEGUNDO: Se a tarefa não está compartilhada diretamente, verifica permissões da sprint
    // Se a sprint está compartilhada como viewer, a tarefa também é apenas visualização
    if (sprint) {
        const sprintSharedWith = sprint.sharedWith || {};
        const sprintSharedWithIds = sprint.sharedWithIds || [];
        
        // Se está compartilhado na sprint
        if (sprintSharedWithIds.includes(currentUser.uid)) {
            // Se é editor da sprint, pode editar tarefas (a menos que a tarefa tenha restrição própria)
            if (sprintSharedWith[currentUser.uid] === 'editor') {
                return false; // Pode editar porque é editor da sprint
            }
            // Se é viewer da sprint OU não tem role definida, é apenas visualizador
            if (sprintSharedWith[currentUser.uid] === 'viewer' || !sprintSharedWith[currentUser.uid]) {
                return true; // É apenas visualizador porque a sprint é apenas visualização
            }
        }
        
        // Se não está compartilhado na sprint, verifica se é owner
        if (sprint.ownerId === currentUser.uid) {
            return false; // Owner da sprint pode editar tarefas
        }
        
        // Se não está compartilhado e não é owner, não tem acesso (mas isso não deveria acontecer)
        // Por segurança, retorna true (apenas visualização)
        return true;
    }
    
    // Se não há sprint, por segurança retorna true (apenas visualização)
    return true;
};

/**
 * Verifica se o usuário atual é o owner de um recurso
 */
const ehOwnerRecurso = (recurso) => {
    if (!currentUser || !currentUser.uid) return false;
    if (!recurso) return false;
    
    return recurso.ownerId === currentUser.uid;
};

/**
 * Resolve email para UID consultando a coleção de usuários
 * Usa authService se disponível, senão usa implementação legada
 */
const resolverEmailParaUid = async (email) => {
    // Usa authService se disponível (método correto: resolverEmailParaUid)
    if (authService && authService.resolverEmailParaUid) {
        return await authService.resolverEmailParaUid(email);
    }
    
    // Fallback: usa firestoreService (que agora usa Realtime Database)
    if (firestoreService && firestoreService.getAll) {
        if (!email || !email.trim()) {
            throw new Error('Email não fornecido');
        }
        
        const normalizedEmail = email.trim().toLowerCase();
        
        try {
            // Busca com email normalizado
            let users = await firestoreService.getAll(USERS_COLLECTION, [
                { field: 'email', operator: '==', value: normalizedEmail }
            ]);
            
            // Se não encontrou, tenta com email original
            if (users.length === 0) {
                users = await firestoreService.getAll(USERS_COLLECTION, [
                    { field: 'email', operator: '==', value: email.trim() }
                ]);
                
                // Se encontrou com email original, normaliza
                if (users.length > 0) {
                    const userData = users[0];
                    if (userData.email && userData.email !== userData.email.toLowerCase()) {
                        await firestoreService.update(USERS_COLLECTION, userData.id, {
                            email: normalizedEmail
                        });
                        userData.email = normalizedEmail;
                    }
                }
            }
            
            if (users.length > 0) {
                const userData = users[0];
                return {
                    uid: userData.uid || userData.id,
                    email: userData.email || normalizedEmail,
                    displayName: userData.displayName || email
                };
            }
            
            // Se não encontrou no banco, verifica no Firebase Auth
            try {
                const signInMethods = await fetchSignInMethodsForEmail(auth, normalizedEmail);
                if (signInMethods && signInMethods.length > 0) {
                    throw new Error(`O email ${normalizedEmail} existe no sistema, mas o perfil ainda não foi criado. O usuário precisa fazer login pelo menos uma vez para que o perfil seja criado automaticamente.`);
                } else {
                    throw new Error(`Usuário não encontrado com este email (${normalizedEmail}). Certifique-se de que o usuário já criou uma conta no sistema e fez login pelo menos uma vez.`);
                }
            } catch (authError) {
                if (authError.message.includes('existe no sistema') || authError.message.includes('não encontrado')) {
                    throw authError;
                }
                throw new Error(`Usuário não encontrado com este email (${normalizedEmail}). Certifique-se de que o usuário já criou uma conta e fez login pelo menos uma vez.`);
            }
        } catch (error) {
            if (!error.message.includes('não encontrado') && !error.message.includes('existe no sistema')) {
                console.error('[DEBUG] Erro ao resolver email para UID:', error);
            }
            throw error;
        }
    }
    
    // Se não há authService nem firestoreService, lança erro
    throw new Error('Serviços de autenticação não disponíveis. Não é possível resolver email para UID.');
};

/**
 * Abre o modal de compartilhamento para um recurso (sprint, tarefa, etc.)
 */
const abrirModalCompartilhar = async (tipo, id, dados) => {
    compartilhamentoContexto = { tipo, id, dados };
    
    const modal = document.getElementById('modal-compartilhar');
    const titulo = document.getElementById('modal-compartilhar-titulo');
    const emailInput = document.getElementById('compartilhar-email-input');
    const roleSelect = document.getElementById('compartilhar-role-select');
    const listaUsuarios = document.getElementById('compartilhar-lista-usuarios');
    const listaVazia = document.getElementById('compartilhar-lista-vazia');
    const proprietarioInfo = document.getElementById('compartilhar-proprietario-nome');
    const transferirSection = document.getElementById('compartilhar-transferir-section');
    const transferirEmail = document.getElementById('compartilhar-transferir-email');
    
    if (!modal || !titulo) return;
    
    // Define título baseado no tipo
    const titulos = {
        sprint: 'Compartilhar Sprint',
        tarefa: 'Compartilhar Tarefa',
        cenario: 'Compartilhar Cenário',
        documento: 'Compartilhar Documento'
    };
    titulo.textContent = titulos[tipo] || 'Compartilhar';
    
    // Limpa campos
    if (emailInput) emailInput.value = '';
    if (roleSelect) roleSelect.value = 'viewer';
    if (transferirEmail) transferirEmail.value = '';
    
    // Carrega informações do proprietário
    if (dados && dados.ownerId) {
        try {
            // Usa firestoreService se disponível
            let ownerData = null;
            if (firestoreService && firestoreService.get) {
                ownerData = await firestoreService.get(USERS_COLLECTION, dados.ownerId);
            } else {
                // Se não há firestoreService, retorna null
                ownerData = null;
            }
            
            if (ownerData) {
                const ownerName = ownerData.displayName || ownerData.email || dados.ownerId;
                const ownerEmail = ownerData.email || 'Email não disponível';
                if (proprietarioInfo) {
                    proprietarioInfo.textContent = `${ownerName} (${ownerEmail})`;
                }
            } else {
                if (proprietarioInfo) {
                    proprietarioInfo.textContent = `Usuário ID: ${dados.ownerId}`;
                }
            }
        } catch (error) {
            // Não loga como erro se for problema de conexão offline
            if (error.code === 'unavailable' || 
                error.message?.includes('client is offline') ||
                error.message?.includes('Failed to get document because the client is offline')) {
                console.warn('Firestore: Cliente offline ao carregar informações do proprietário');
            } else {
                console.error('Erro ao carregar informações do proprietário:', error);
            }
            if (proprietarioInfo) {
                proprietarioInfo.textContent = `Usuário ID: ${dados.ownerId}`;
            }
        }
    } else {
        if (proprietarioInfo) {
            proprietarioInfo.textContent = 'Proprietário não definido';
        }
    }
    
    // Mostra/oculta seção de transferir propriedade (apenas se for owner)
    const isOwner = dados && dados.ownerId === currentUser?.uid;
    if (transferirSection) {
        transferirSection.style.display = isOwner ? 'block' : 'none';
    }
    
    // Carrega lista de usuários compartilhados
    await renderizarListaCompartilhamento(listaUsuarios, listaVazia, dados);
    
    modal.classList.remove('hidden');
};

/**
 * Renderiza a lista de usuários compartilhados
 */
const renderizarListaCompartilhamento = async (listaContainer, listaVazia, dados) => {
    if (!listaContainer) return;
    
    listaContainer.innerHTML = '';
    
    const sharedWith = dados?.sharedWith || {};
    const sharedWithIds = dados?.sharedWithIds || [];
    
    if (Object.keys(sharedWith).length === 0) {
        if (listaVazia) listaVazia.classList.remove('hidden');
        return;
    }
    
    if (listaVazia) listaVazia.classList.add('hidden');
    
    // Busca informações dos usuários compartilhados
    for (const userId of sharedWithIds) {
        const role = sharedWith[userId] || 'viewer';
        try {
            // Usa firestoreService se disponível
            let userData = null;
            if (firestoreService && firestoreService.get) {
                userData = await firestoreService.get(USERS_COLLECTION, userId);
            } else {
                // Se não há firestoreService, retorna null
                userData = null;
            }
            const userEmail = userData?.email || userId;
            const userName = userData?.displayName || userEmail;
            
            const item = document.createElement('div');
            item.className = 'flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200';
            item.innerHTML = `
                <div class="flex-1">
                    <p class="font-medium text-gray-800">${userName}</p>
                    <p class="text-xs text-gray-500">${userEmail}</p>
                </div>
                <div class="flex items-center gap-3">
                    <select class="compartilhar-role-select-user border border-gray-300 rounded px-2 py-1 text-sm" data-user-id="${userId}">
                        <option value="viewer" ${role === 'viewer' ? 'selected' : ''}>Visualizador</option>
                        <option value="editor" ${role === 'editor' ? 'selected' : ''}>Editor</option>
                    </select>
                    <button class="btn-remover-compartilhamento text-red-500 hover:text-red-700 p-1" data-user-id="${userId}" title="Remover acesso">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>
            `;
            
            // Event listeners
            const roleSelect = item.querySelector('.compartilhar-role-select-user');
            roleSelect.addEventListener('change', async (e) => {
                await atualizarRoleCompartilhamento(userId, e.target.value);
            });
            
            const btnRemover = item.querySelector('.btn-remover-compartilhamento');
            btnRemover.addEventListener('click', async () => {
                await removerCompartilhamento(userId);
            });
            
            listaContainer.appendChild(item);
        } catch (error) {
            // Não loga como erro se for problema de conexão offline
            if (error.code === 'unavailable' || 
                error.message?.includes('client is offline') ||
                error.message?.includes('Failed to get document because the client is offline')) {
                console.warn(`Firestore: Cliente offline ao carregar usuário ${userId}`);
            } else {
                console.error(`Erro ao carregar usuário ${userId}:`, error);
            }
        }
    }
};

/**
 * Adiciona um novo compartilhamento
 */
const adicionarCompartilhamento = async () => {
    if (!compartilhamentoContexto) return;
    
    const emailInput = document.getElementById('compartilhar-email-input');
    const roleSelect = document.getElementById('compartilhar-role-select');
    const errorDiv = document.getElementById('compartilhar-email-error');
    const btnAdicionar = document.getElementById('btn-adicionar-compartilhamento');
    
    if (!emailInput || !roleSelect) return;
    
    const email = emailInput.value.trim();
    const role = roleSelect.value;
    
    // Validação
    if (!email) {
        if (errorDiv) {
            errorDiv.textContent = 'Por favor, digite um email.';
            errorDiv.classList.remove('hidden');
        }
        return;
    }
    
    // Limpa erro anterior
    if (errorDiv) errorDiv.classList.add('hidden');
    
    // Verifica se não é o próprio usuário
    if (email.toLowerCase() === currentUser?.email?.toLowerCase()) {
        if (errorDiv) {
            errorDiv.textContent = 'Você não pode compartilhar com você mesmo.';
            errorDiv.classList.remove('hidden');
        }
        return;
    }
    
    try {
        btnAdicionar.disabled = true;
        btnAdicionar.textContent = 'Adicionando...';
        
        // Resolve email para UID
        const userInfo = await resolverEmailParaUid(email);
        
        // Atualiza o recurso com o novo compartilhamento
        await atualizarCompartilhamentoRecurso(compartilhamentoContexto, userInfo.uid, role, 'add');
        
        // Atualiza a lista
        const listaUsuarios = document.getElementById('compartilhar-lista-usuarios');
        const listaVazia = document.getElementById('compartilhar-lista-vazia');
        const dadosAtualizados = await obterDadosRecurso(compartilhamentoContexto);
        await renderizarListaCompartilhamento(listaUsuarios, listaVazia, dadosAtualizados);
        
        // Limpa campo
        emailInput.value = '';
        
        // Atualiza contexto
        compartilhamentoContexto.dados = dadosAtualizados;
        
    } catch (error) {
        // Não loga como erro no console se for erro esperado (usuário não encontrado)
        // Apenas mostra mensagem amigável ao usuário
        const isExpectedError = error.message && error.message.includes('não encontrado');
        if (!isExpectedError) {
            console.error('Erro ao adicionar compartilhamento:', error);
        }
        if (errorDiv) {
            errorDiv.textContent = error.message || 'Erro ao adicionar compartilhamento.';
            errorDiv.classList.remove('hidden');
        }
    } finally {
        btnAdicionar.disabled = false;
        btnAdicionar.textContent = 'Adicionar';
    }
};

/**
 * Remove um compartilhamento
 */
const removerCompartilhamento = async (userId) => {
    if (!compartilhamentoContexto) return;
    
    if (!confirm('Tem certeza que deseja remover o acesso deste usuário?')) {
        return;
    }
    
    try {
        await atualizarCompartilhamentoRecurso(compartilhamentoContexto, userId, null, 'remove');
        
        // Atualiza a lista
        const listaUsuarios = document.getElementById('compartilhar-lista-usuarios');
        const listaVazia = document.getElementById('compartilhar-lista-vazia');
        const dadosAtualizados = await obterDadosRecurso(compartilhamentoContexto);
        await renderizarListaCompartilhamento(listaUsuarios, listaVazia, dadosAtualizados);
        
        // Atualiza contexto
        compartilhamentoContexto.dados = dadosAtualizados;
    } catch (error) {
        console.error('Erro ao remover compartilhamento:', error);
        mostrarModalErro('Erro ao remover compartilhamento. Tente novamente.');
    }
};

/**
 * Atualiza o role de um compartilhamento
 */
const atualizarRoleCompartilhamento = async (userId, newRole) => {
    if (!compartilhamentoContexto) return;
    
    try {
        await atualizarCompartilhamentoRecurso(compartilhamentoContexto, userId, newRole, 'update');
        
        // Atualiza contexto
        const dadosAtualizados = await obterDadosRecurso(compartilhamentoContexto);
        compartilhamentoContexto.dados = dadosAtualizados;
    } catch (error) {
        console.error('Erro ao atualizar role:', error);
        mostrarModalErro('Erro ao atualizar permissão. Tente novamente.');
    }
};

/**
 * Atualiza o recurso no Firestore com as mudanças de compartilhamento
 */
// Usa sharingService se disponível, senão usa implementação legada
const atualizarCompartilhamentoRecurso = async (contexto, userId, role, action) => {
    const { tipo, id } = contexto;
    
    if (!currentUser || !currentUser.uid) {
        throw new Error('Usuário não autenticado');
    }
    
    // Usa sharingService se disponível
    if (sharingService && tipo === 'sprint') {
        try {
            if (action === 'add') {
                await sharingService.adicionarCompartilhamento(tipo, id, userId, role, currentUser.uid);
            } else if (action === 'remove') {
                await sharingService.removerCompartilhamento(tipo, id, userId, currentUser.uid);
            } else if (action === 'update') {
                await sharingService.atualizarRoleCompartilhamento(tipo, id, userId, role, currentUser.uid);
            }
            return;
        } catch (e) {
            throw e;
        }
    }
    
    // Fallback para implementação legada usando firestoreService (Realtime Database)
    if (tipo === 'sprint') {
        // Busca sprint usando firestoreService
        let sprintData = null;
        if (firestoreService && firestoreService.get) {
            sprintData = await firestoreService.get(SPRINT_COLLECTION, id);
        } else {
            throw new Error('Serviço de banco de dados não disponível');
        }
        
        if (!sprintData) {
            throw new Error('Sprint não encontrada');
        }
        
        if (sprintData.ownerId !== currentUser.uid) {
            throw new Error('Apenas o proprietário pode gerenciar compartilhamentos');
        }
        
        const sharedWith = { ...(sprintData.sharedWith || {}) };
        let sharedWithIds = [...(sprintData.sharedWithIds || [])];
        
        if (action === 'add') {
            if (userId === sprintData.ownerId) {
                throw new Error('O proprietário já tem acesso total');
            }
            sharedWith[userId] = role;
            if (!sharedWithIds.includes(userId)) {
                sharedWithIds.push(userId);
            }
        } else if (action === 'remove') {
            delete sharedWith[userId];
            sharedWithIds = sharedWithIds.filter(uid => uid !== userId);
        } else if (action === 'update') {
            sharedWith[userId] = role;
        }
        
        // Atualiza usando firestoreService
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(SPRINT_COLLECTION, id, {
                sharedWith,
                sharedWithIds,
                updatedAt: new Date().toISOString(),
                updatedBy: currentUser.uid
            });
        } else {
            throw new Error('Serviço de banco de dados não disponível');
        }
    }
};

/**
 * Transfere a propriedade de um recurso para outro usuário
 */
// Usa sharingService se disponível, senão usa implementação legada
const transferirPropriedade = async (tipo, id, novoOwnerEmail) => {
    if (!currentUser || !currentUser.uid) {
        throw new Error('Usuário não autenticado');
    }
    
    // Resolve email para UID
    const userInfo = await resolverEmailParaUid(novoOwnerEmail);
    const novoOwnerId = userInfo.uid;
    
    if (novoOwnerId === currentUser.uid) {
        throw new Error('Você já é o proprietário deste recurso');
    }
    
    // Confirmação adicional
    if (!confirm(`Tem certeza que deseja transferir a propriedade desta Sprint para ${userInfo.displayName} (${userInfo.email})?\n\nVocê perderá o acesso como proprietário e se tornará um editor.`)) {
        return;
    }
    
    // Usa sharingService se disponível
    if (sharingService && sharingService.transferirPropriedade && tipo === 'sprint') {
        try {
            await sharingService.transferirPropriedade(tipo, id, novoOwnerId, currentUser.uid);
            mostrarModalSucesso(`Propriedade transferida com sucesso para ${userInfo.displayName}!`);
            return;
        } catch (e) {
            throw e;
        }
    }
    
    // Fallback para implementação legada usando firestoreService (Realtime Database)
    if (tipo === 'sprint') {
        // Busca sprint usando firestoreService
        let sprintData = null;
        if (firestoreService && firestoreService.get) {
            sprintData = await firestoreService.get(SPRINT_COLLECTION, id);
        } else {
            throw new Error('Serviço de banco de dados não disponível');
        }
        
        if (!sprintData) {
            throw new Error('Sprint não encontrada');
        }
        
        if (sprintData.ownerId !== currentUser.uid) {
            throw new Error('Apenas o proprietário pode transferir a propriedade');
        }
        
        // Garante que sharedWith e sharedWithIds sejam objetos/arrays válidos
        let sharedWith = sprintData.sharedWith;
        if (!sharedWith || typeof sharedWith !== 'object' || Array.isArray(sharedWith)) {
            sharedWith = {};
        } else {
            sharedWith = { ...sharedWith };
        }
        
        let sharedWithIds = sprintData.sharedWithIds;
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
        
        delete sharedWith[currentUser.uid];
        sharedWithIds = sharedWithIds.filter(uid => uid !== currentUser.uid && uid !== null && uid !== undefined);
        
        sharedWith[currentUser.uid] = 'editor';
        if (!sharedWithIds.includes(currentUser.uid)) {
            sharedWithIds.push(currentUser.uid);
        }
        
        // Atualiza usando firestoreService
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(SPRINT_COLLECTION, id, {
                ownerId: novoOwnerId,
                sharedWith: sharedWith,
                sharedWithIds: sharedWithIds.length > 0 ? sharedWithIds : [],
                updatedAt: new Date().toISOString(),
                updatedBy: currentUser.uid
            });
        } else {
            throw new Error('Serviço de banco de dados não disponível');
        }
        
        mostrarModalSucesso(`Propriedade transferida com sucesso para ${userInfo.displayName}!`);
    }
};

/**
 * Obtém os dados atualizados do recurso
 * Tenta usar dados do estado primeiro (mais rápido), senão busca no Firestore
 */
const obterDadosRecurso = async (contexto) => {
    const { tipo, id } = contexto;
    
    if (tipo === 'sprint') {
        // Primeiro tenta obter do estado (já está sincronizado via onSnapshot)
        if (appState) {
            const sprint = appState.getSprint(id);
            if (sprint) {
                return sprint;
            }
        }
        
        // Fallback: busca diretamente do estado local
        const sprintLocal = estado.find(s => s.id === id);
        if (sprintLocal) {
            return sprintLocal;
        }
        
        // Último recurso: busca no Realtime Database (apenas se não estiver no estado)
        // Isso pode acontecer se a sprint foi excluída ou não está mais acessível
        if (firestoreService && firestoreService.get) {
            try {
                const data = await firestoreService.get(SPRINT_COLLECTION, id);
                return data;
            } catch (e) {
                console.error('Erro ao obter dados do recurso:', e);
                return null;
            }
        }
        
        return null;
    }
    // Adicionar outros tipos conforme necessário
    
    return null;
};

/**
 * Migra dados existentes para o sistema de compartilhamento
 * Adiciona ownerId, sharedWith e sharedWithIds em recursos que não os possuem
 */
const migrarDadosParaSistemaCompartilhamento = async (user) => {
    if (!user || !user.uid) return;
    
    try {
        // Verifica se já executou a migração (marca no perfil do usuário)
        let userProfile = null;
        if (firestoreService && firestoreService.get) {
            userProfile = await firestoreService.get(USERS_COLLECTION, user.uid);
        } else {
            const userProfileRef = doc(db, USERS_COLLECTION, user.uid);
            const userProfileDoc = await getDoc(userProfileRef);
            userProfile = userProfileDoc.exists() ? userProfileDoc.data() : null;
        }
        
        // Se já migrou, não executa novamente
        if (userProfile?.migracaoCompartilhamentoExecutada) {
            return;
        }
        
        debugLog('Iniciando migração de dados para sistema de compartilhamento...');
        
        // 1. Migrar Sprints
        let sprintsSnapshot;
        if (firestoreService && firestoreService.getAll) {
            const sprints = await firestoreService.getAll(SPRINT_COLLECTION);
            sprintsSnapshot = { docs: sprints.map(s => ({ id: s.id, data: () => ({ ...s, id: undefined }) })) };
        } else {
            const sprintsQuery = query(collection(db, SPRINT_COLLECTION));
            sprintsSnapshot = await getDocs(sprintsQuery);
        }
        let sprintsMigradas = 0;
        
        for (const sprintDoc of sprintsSnapshot.docs) {
            const sprintData = sprintDoc.data();
            
            // Se já tem ownerId, pula
            if (sprintData.ownerId) continue;
            
            // Determina ownerId: usa excluidaPor, criadoPor (se existir), ou usuário atual
            let ownerId = sprintData.excluidaPor || sprintData.criadoPor || user.uid;
            
            // Se não tem sharedWith ou sharedWithIds, inicializa
            const sharedWith = sprintData.sharedWith || {};
            const sharedWithIds = sprintData.sharedWithIds || [];
            
            try {
                const sprintId = sprintDoc.id;
                if (firestoreService && firestoreService.update) {
                    await firestoreService.update(SPRINT_COLLECTION, sprintId, {
                        ownerId: ownerId,
                        sharedWith: sharedWith,
                        sharedWithIds: sharedWithIds
                    });
                } else {
                    await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), {
                        ownerId: ownerId,
                        sharedWith: sharedWith,
                        sharedWithIds: sharedWithIds
                    });
                }
                sprintsMigradas++;
            } catch (error) {
                console.error(`Erro ao migrar sprint ${sprintDoc.id}:`, error);
            }
        }
        
        // 2. Migrar tarefas dentro das sprints (atualiza tarefas que não têm ownerId)
        for (const sprintDoc of sprintsSnapshot.docs) {
            const sprintData = sprintDoc.data();
            const tarefas = sprintData.tarefas || [];
            let tarefasAtualizadas = false;
            
            const tarefasMigradas = tarefas.map(tarefa => {
                // Se já tem ownerId, mantém
                if (tarefa.ownerId) return tarefa;
                
                tarefasAtualizadas = true;
                const ownerIdTarefa = tarefa.criadoPor || sprintData.ownerId || user.uid;
                
                // Migra também os cenários dentro da tarefa
                const cenariosMigrados = (tarefa.cenarios || []).map(cenario => {
                    if (cenario.ownerId) return cenario;
                    return {
                        ...cenario,
                        ownerId: cenario.criadoPor || ownerIdTarefa,
                        sharedWith: cenario.sharedWith || {},
                        sharedWithIds: cenario.sharedWithIds || []
                    };
                });
                
                return {
                    ...tarefa,
                    ownerId: ownerIdTarefa,
                    sharedWith: tarefa.sharedWith || {},
                    sharedWithIds: tarefa.sharedWithIds || [],
                    cenarios: cenariosMigrados
                };
            });
            
            if (tarefasAtualizadas) {
                try {
                    const sprintId = sprintDoc.id;
                    // Verifica se o usuário tem permissão para atualizar esta sprint
                    // Se a sprint já tem ownerId e o usuário não é o owner, pula
                    if (sprintData.ownerId && sprintData.ownerId !== user.uid) {
                        console.log(`Pulando migração de tarefas da sprint ${sprintId}: usuário não é owner`);
                        continue;
                    }
                    
                    if (firestoreService && firestoreService.update) {
                        await firestoreService.update(SPRINT_COLLECTION, sprintId, {
                            tarefas: tarefasMigradas
                        });
                    } else {
                        await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), {
                            tarefas: tarefasMigradas
                        });
                    }
                } catch (error) {
                    // Ignora erros de permissão durante migração (pode ser que outro usuário já migrou)
                    if (error.code === 'permission-denied' || error.code === 'PERMISSION_DENIED') {
                        console.log(`Permissão negada ao migrar tarefas da sprint ${sprintDoc.id} (pode já ter sido migrada por outro usuário)`);
                    } else {
                        console.error(`Erro ao migrar tarefas da sprint ${sprintDoc.id}:`, error);
                    }
                }
            }
        }
        
        // 3-6. Migrar outros recursos (Documentos, TipTap, Pastas, Bibliotecas)
        const collectionsToMigrate = [
            { name: DOCUMENTS_COLLECTION, label: 'documentos' },
            { name: TIPTAP_DOCUMENTS_COLLECTION, label: 'documentos TipTap' },
            { name: TIPTAP_FOLDERS_COLLECTION, label: 'pastas' },
            { name: BIBLIOTECAS_COLLECTION, label: 'bibliotecas' }
        ];
        
        const migrationResults = {};
        
        for (const collectionInfo of collectionsToMigrate) {
            let snapshot;
            if (firestoreService && firestoreService.getAll) {
                const docs = await firestoreService.getAll(collectionInfo.name);
                snapshot = { docs: docs.map(d => ({ id: d.id, data: () => ({ ...d, id: undefined }) })) };
            } else {
                const queryRef = query(collection(db, collectionInfo.name));
                snapshot = await getDocs(queryRef);
            }
            
            let migrated = 0;
            
            for (const docSnap of snapshot.docs) {
                const docData = docSnap.data();
                const docId = docSnap.id;
                
                if (docData.ownerId) continue;
                
                const ownerId = docData.criadoPor || user.uid;
                const sharedWith = docData.sharedWith || {};
                const sharedWithIds = docData.sharedWithIds || [];
                
                try {
                    if (firestoreService && firestoreService.update) {
                        await firestoreService.update(collectionInfo.name, docId, {
                            ownerId: ownerId,
                            sharedWith: sharedWith,
                            sharedWithIds: sharedWithIds
                        });
                    } else {
                        await updateDoc(doc(db, collectionInfo.name, docId), {
                            ownerId: ownerId,
                            sharedWith: sharedWith,
                            sharedWithIds: sharedWithIds
                        });
                    }
                    migrated++;
                } catch (error) {
                    console.error(`Erro ao migrar ${collectionInfo.label} ${docId}:`, error);
                }
            }
            
            migrationResults[collectionInfo.label] = migrated;
        }
        
        // Marca migração como executada no perfil do usuário
        const migrationData = {
            migracaoCompartilhamentoExecutada: true,
            migracaoCompartilhamentoData: new Date().toISOString()
        };
        
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(USERS_COLLECTION, user.uid, migrationData);
        } else {
            const userProfileRef = doc(db, USERS_COLLECTION, user.uid);
            await updateDoc(userProfileRef, migrationData);
        }
        
        debugLog(`Migração concluída: ${sprintsMigradas} sprints, ${migrationResults['documentos']} documentos, ${migrationResults['documentos TipTap']} documentos TipTap, ${migrationResults['pastas']} pastas, ${migrationResults['bibliotecas']} bibliotecas`);
        
    } catch (error) {
        console.error('Erro durante migração de dados:', error);
        // Não bloqueia o login se a migração falhar
    }
};

// ===============================
// Dashboard
// ===============================

// Variáveis globais para gráficos do dashboard
let chartSprintsTaxaAprovacao = null;
let chartTarefasStatus = null;
let chartCenariosDistribuicao = null;

// Variáveis para filtros
let dashboardFiltros = {
    sprintId: '',
    status: '',
    ordenarPor: 'data-criacao'
};

// Função original de renderização do dashboard
const _renderizarDashboardOriginal = () => {
    const elSprints = document.getElementById('db-total-sprints');
    const elTarefas = document.getElementById('db-total-tarefas');
    const elCenarios = document.getElementById('db-total-cenarios');
    const elAprovacao = document.getElementById('db-taxa-aprovacao');
    const list = document.getElementById('db-sprints-list');
    if (!elSprints || !list) return;

    // Filtra apenas sprints ativas (não excluídas)
    const sprintsAtivas = estado.filter(s => !s.excluida);

    let totalTarefas = 0; let totalCenarios = 0; let aprovados = 0;
    let totalAprovados = 0, totalFalhados = 0, totalPendentes = 0;
    
    sprintsAtivas.forEach(s => {
        totalTarefas += (s.tarefas || []).length;
        (s.tarefas || []).forEach(t => {
            totalCenarios += (t.cenarios || []).length;
            (t.cenarios || []).forEach(c => {
                // Normaliza o status para comparação (case-insensitive)
                const statusNormalizado = (c.status || '').toLowerCase().trim();
                if (statusNormalizado === 'aprovado' || statusNormalizado === 'aprovad') { 
                    totalAprovados++; 
                    aprovados++; 
                } else if (statusNormalizado === 'falhou' || statusNormalizado === 'falh') {
                    totalFalhados++;
                } else {
                    totalPendentes++;
                }
            });
        });
    });

    const taxa = totalCenarios > 0 ? Math.round((aprovados / totalCenarios) * 100) : 0;
    elSprints.textContent = sprintsAtivas.length;
    elTarefas.textContent = totalTarefas;
    elCenarios.textContent = totalCenarios;
    elAprovacao.textContent = `${taxa}%`;

    // Atualiza contadores nas seções
    const dbSprintsCount = document.getElementById('db-sprints-count');
    const dbTarefasCount = document.getElementById('db-tarefas-count');
    const dbCenariosCount = document.getElementById('db-cenarios-count');
    if (dbSprintsCount) dbSprintsCount.textContent = `${sprintsAtivas.length} sprint${sprintsAtivas.length !== 1 ? 's' : ''}`;
    if (dbTarefasCount) dbTarefasCount.textContent = `${totalTarefas} tarefa${totalTarefas !== 1 ? 's' : ''}`;
    if (dbCenariosCount) dbCenariosCount.textContent = `${totalCenarios} cenário${totalCenarios !== 1 ? 's' : ''}`;

    // Renderiza gráficos
    renderizarGraficosDashboard(totalAprovados, totalFalhados, totalPendentes, sprintsAtivas);

    // Atualiza filtro de sprints
    atualizarFiltroSprints(sprintsAtivas);
    
    // Renderiza detalhes por sprint, tarefa e cenário (com filtros aplicados)
    aplicarFiltrosDashboard();

    list.innerHTML = '';
    if (sprintsAtivas.length === 0) {
        list.innerHTML = `
            <div class="py-8 text-center" style="color: var(--color-text-tertiary);">
                <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                <p class="text-sm font-medium mb-1" style="color: var(--color-text);">Nenhuma sprint ativa</p>
                <p class="text-xs" style="color: var(--color-text-secondary);">Crie uma nova sprint no App para começar</p>
            </div>
        `;
        return;
    }
    sprintsAtivas.forEach(s => {
        let cenTotal = 0, cenOk = 0, cenFail = 0, cenPend = 0;
        (s.tarefas || []).forEach(t => {
            (t.cenarios || []).forEach(c => {
                cenTotal += 1;
                // Normaliza o status para comparação (case-insensitive)
                const statusNormalizado = (c.status || '').toLowerCase().trim();
                if (statusNormalizado === 'aprovado' || statusNormalizado === 'aprovad') {
                    cenOk += 1;
                } else if (statusNormalizado === 'falhou' || statusNormalizado === 'falh') {
                    cenFail += 1;
                } else {
                    cenPend += 1;
                }
            });
        });
        
        const taxaAprovacao = cenTotal > 0 ? Math.round((cenOk / cenTotal) * 100) : 0;
        
        const card = document.createElement('div');
        card.className = 'bg-white rounded-lg border p-4 transition-all';
        card.style.borderColor = 'var(--color-border)';
        card.onmouseover = function() { this.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 2px 4px'; };
        card.onmouseout = function() { this.style.boxShadow = 'none'; };
        
        card.innerHTML = `
            <div class="flex items-start justify-between mb-3">
                <div class="flex-1 min-w-0">
                    <h4 class="text-base font-semibold mb-2 truncate" style="color: var(--color-text);">${escapeHtml(s.nome)}</h4>
                    <div class="flex items-center gap-4 text-xs" style="color: var(--color-text-secondary);">
                        <span class="flex items-center gap-1">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                            </svg>
                            ${(s.tarefas||[]).length} Tarefas
                        </span>
                        <span class="flex items-center gap-1">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                            ${cenTotal} Cenários
                        </span>
                    </div>
                </div>
                <div class="px-2 py-1 rounded text-xs font-semibold ml-3 flex-shrink-0" style="background: var(--color-status-aprovado); opacity: 0.1; color: var(--color-status-aprovado);">
                    ${taxaAprovacao}%
                </div>
            </div>
            <div class="flex items-center gap-4 mb-3 text-xs">
                <div class="flex items-center gap-1.5">
                    <div class="w-2.5 h-2.5 rounded-full" style="background: var(--color-status-aprovado);"></div>
                    <span style="color: var(--color-text-secondary);">Aprovados: <strong style="color: var(--color-text);">${cenOk}</strong></span>
                </div>
                <div class="flex items-center gap-1.5">
                    <div class="w-2.5 h-2.5 rounded-full" style="background: var(--color-action-danger);"></div>
                    <span style="color: var(--color-text-secondary);">Falhas: <strong style="color: var(--color-text);">${cenFail}</strong></span>
                </div>
                <div class="flex items-center gap-1.5">
                    <div class="w-2.5 h-2.5 rounded-full" style="background: var(--color-text-tertiary);"></div>
                    <span style="color: var(--color-text-secondary);">Pendentes: <strong style="color: var(--color-text);">${cenPend}</strong></span>
                </div>
            </div>
            ${cenTotal > 0 ? `
            <div class="pt-3 border-t" style="border-color: var(--color-border);">
                <button class="px-3 py-1.5 rounded text-xs text-white flex items-center gap-1.5 transition-colors" style="background: var(--color-action-primary);" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'" data-export-azure-sprint-id="${s.id}" title="Exportar todos os cenários para Azure DevOps">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                    Exportar para Azure DevOps
                </button>
            </div>
            ` : ''}
        `;
        const btnAzureSprint = card.querySelector('[data-export-azure-sprint-id]');
        if (btnAzureSprint) {
            btnAzureSprint.addEventListener('click', (e) => {
                e.stopPropagation();
                exportarTodosCenariosSprint(s.id);
            });
        }
        list.appendChild(card);
    });
};

// Versão otimizada com throttle (300ms) para evitar renderizações excessivas
const renderizarDashboard = throttle(_renderizarDashboardOriginal, 300);

/**
 * Calcula taxa de aprovação de uma sprint
 */
const calcularTaxaAprovacaoSprint = (sprint) => {
    let totalCenarios = 0;
    let aprovados = 0;
    
    (sprint.tarefas || []).forEach(tarefa => {
        (tarefa.cenarios || []).forEach(cenario => {
            totalCenarios++;
            const status = (cenario.status || '').toLowerCase().trim();
            if (status === 'aprovado' || status === 'aprovad') {
                aprovados++;
            }
        });
    });
    
    return totalCenarios > 0 ? Math.round((aprovados / totalCenarios) * 100) : 0;
};

/**
 * Ordena sprints baseado no critério selecionado
 */
const ordenarSprints = (sprints, criterio) => {
    const sprintsOrdenadas = [...sprints];
    
    switch (criterio) {
        case 'data-criacao':
            sprintsOrdenadas.sort((a, b) => {
                // Ordena por data de criação (mais recente primeiro)
                const dataA = a.criadaEm ? new Date(a.criadaEm).getTime() : 0;
                const dataB = b.criadaEm ? new Date(b.criadaEm).getTime() : 0;
                return dataB - dataA; // Mais recente primeiro (descendente)
            });
            break;
        case 'taxa-aprovacao':
            sprintsOrdenadas.sort((a, b) => {
                const taxaA = calcularTaxaAprovacaoSprint(a);
                const taxaB = calcularTaxaAprovacaoSprint(b);
                return taxaB - taxaA; // Maior para menor
            });
            break;
        case 'total-cenarios':
            sprintsOrdenadas.sort((a, b) => {
                const totalA = (a.tarefas || []).reduce((acc, t) => acc + (t.cenarios || []).length, 0);
                const totalB = (b.tarefas || []).reduce((acc, t) => acc + (t.cenarios || []).length, 0);
                return totalB - totalA; // Maior para menor
            });
            break;
        case 'total-tarefas':
            sprintsOrdenadas.sort((a, b) => {
                const totalA = (a.tarefas || []).length;
                const totalB = (b.tarefas || []).length;
                return totalB - totalA; // Maior para menor
            });
            break;
        case 'nome':
            sprintsOrdenadas.sort((a, b) => {
                const nomeA = (a.nome || '').toLowerCase();
                const nomeB = (b.nome || '').toLowerCase();
                return nomeA.localeCompare(nomeB);
            });
            break;
        default:
            // Por padrão, ordena por data de criação (mais recente primeiro)
            sprintsOrdenadas.sort((a, b) => {
                const dataA = a.criadaEm ? new Date(a.criadaEm).getTime() : 0;
                const dataB = b.criadaEm ? new Date(b.criadaEm).getTime() : 0;
                return dataB - dataA; // Mais recente primeiro (descendente)
            });
            break;
    }
    
    return sprintsOrdenadas;
};

/**
 * Renderiza gráficos para as seções detalhadas
 */
const renderizarGraficosDetalhes = (sprintsFiltradas) => {
    if (!window.Chart) return;
    
    // Gráfico de Taxa de Aprovação por Sprint
    const ctxSprintsTaxa = document.getElementById('chart-sprints-taxa-aprovacao');
    if (ctxSprintsTaxa) {
        if (chartSprintsTaxaAprovacao) chartSprintsTaxaAprovacao.destroy();
        
        const sprintNomes = sprintsFiltradas.map(s => s.nome.length > 20 ? s.nome.substring(0, 20) + '...' : s.nome);
        const taxasAprovacao = sprintsFiltradas.map(s => calcularTaxaAprovacaoSprint(s));
        
        chartSprintsTaxaAprovacao = new Chart(ctxSprintsTaxa, {
            type: 'bar',
            data: {
                labels: sprintNomes,
                datasets: [{
                    label: 'Taxa de Aprovação (%)',
                    data: taxasAprovacao,
                    backgroundColor: taxasAprovacao.map(taxa => 
                        taxa >= 85 ? 'rgba(34, 197, 94, 0.8)' : 
                        taxa >= 70 ? 'rgba(251, 191, 36, 0.8)' : 
                        'rgba(235, 87, 87, 0.8)'
                    ),
                    borderColor: taxasAprovacao.map(taxa => 
                        taxa >= 85 ? 'rgb(34, 197, 94)' : 
                        taxa >= 70 ? 'rgb(251, 191, 36)' : 
                        'rgb(235, 87, 87)'
                    ),
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return 'Taxa de Aprovação: ' + context.parsed.y + '%';
                            }
                        }
                    }
                }
            }
        });
    }
    
    // Gráfico de Status das Tarefas
    const ctxTarefasStatus = document.getElementById('chart-tarefas-status');
    if (ctxTarefasStatus) {
        if (chartTarefasStatus) chartTarefasStatus.destroy();
        
        let tarefasAprovadas = 0, tarefasFalhadas = 0, tarefasPendentes = 0;
        
        sprintsFiltradas.forEach(sprint => {
            (sprint.tarefas || []).forEach(tarefa => {
                const status = determinarStatusTarefa(tarefa);
                if (status === 'aprovado') tarefasAprovadas++;
                else if (status === 'falhou') tarefasFalhadas++;
                else tarefasPendentes++;
            });
        });
        
        chartTarefasStatus = new Chart(ctxTarefasStatus, {
            type: 'doughnut',
            data: {
                labels: ['Aprovadas', 'Falhadas', 'Pendentes'],
                datasets: [{
                    data: [tarefasAprovadas, tarefasFalhadas, tarefasPendentes],
                    backgroundColor: ['rgb(34, 197, 94)', 'rgb(235, 87, 87)', 'rgb(234, 179, 8)'],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
    
    // Gráfico de Distribuição de Cenários
    const ctxCenariosDist = document.getElementById('chart-cenarios-distribuicao');
    if (ctxCenariosDist) {
        if (chartCenariosDistribuicao) chartCenariosDistribuicao.destroy();
        
        let cenariosAprovados = 0, cenariosEmProgresso = 0, cenariosFalhados = 0, cenariosPendentes = 0;
        
        sprintsFiltradas.forEach(sprint => {
            (sprint.tarefas || []).forEach(tarefa => {
                (tarefa.cenarios || []).forEach(cenario => {
                    const status = (cenario.status || '').toLowerCase().trim();
                    if (status === 'aprovado' || status === 'aprovad') {
                        cenariosAprovados++;
                    } else if (status.includes('progresso') || status.includes('em-progresso')) {
                        cenariosEmProgresso++;
                    } else if (status === 'falhou' || status === 'falh') {
                        cenariosFalhados++;
                    } else {
                        cenariosPendentes++;
                    }
                });
            });
        });
        
        chartCenariosDistribuicao = new Chart(ctxCenariosDist, {
            type: 'pie',
            data: {
                labels: ['Aprovados', 'Em Progresso', 'Falhados', 'Pendentes'],
                datasets: [{
                    data: [cenariosAprovados, cenariosEmProgresso, cenariosFalhados, cenariosPendentes],
                    backgroundColor: [
                        'rgb(34, 197, 94)',
                        'rgb(59, 130, 246)',
                        'rgb(235, 87, 87)',
                        'rgb(234, 179, 8)'
                    ],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
};

/**
 * Atualiza contador de itens filtrados
 */
const atualizarContadorFiltros = (sprintsFiltradas, filtroStatus) => {
    const contador = document.getElementById('db-filtros-contador');
    if (!contador) return;
    
    let totalSprints = sprintsFiltradas.length;
    let totalTarefas = 0;
    let totalCenarios = 0;
    
    sprintsFiltradas.forEach(sprint => {
        totalTarefas += (sprint.tarefas || []).length;
        (sprint.tarefas || []).forEach(tarefa => {
            if (filtroStatus) {
                const cenariosFiltrados = (tarefa.cenarios || []).filter(c => {
                    const status = (c.status || '').toLowerCase().trim();
                    if (filtroStatus === 'aprovado') return status === 'aprovado' || status === 'aprovad';
                    if (filtroStatus === 'em-progresso') return status.includes('progresso') || status.includes('em-progresso');
                    if (filtroStatus === 'falhou') return status === 'falhou' || status === 'falh';
                    if (filtroStatus === 'pendente') return !(status === 'aprovado' || status === 'aprovad' || status === 'falhou' || status === 'falh' || status.includes('progresso'));
                    return true;
                });
                totalCenarios += cenariosFiltrados.length;
            } else {
                totalCenarios += (tarefa.cenarios || []).length;
            }
        });
    });
    
    let texto = '';
    if (dashboardFiltros.sprintId || dashboardFiltros.status) {
        texto = `Mostrando ${totalSprints} sprint${totalSprints !== 1 ? 's' : ''}, ${totalTarefas} tarefa${totalTarefas !== 1 ? 's' : ''}, ${totalCenarios} cenário${totalCenarios !== 1 ? 's' : ''}`;
    } else {
        texto = 'Mostrando todos os itens';
    }
    
    contador.textContent = texto;
};

/**
 * Atualiza o select de filtro de sprints
 */
const atualizarFiltroSprints = (sprintsAtivas) => {
    const select = document.getElementById('db-filtro-sprint');
    if (!select) return;
    
    const sprintIdAtual = select.value;
    select.innerHTML = '<option value="">Todas as Sprints</option>';
    
    sprintsAtivas.forEach(sprint => {
        const option = document.createElement('option');
        option.value = sprint.id;
        option.textContent = sprint.nome;
        select.appendChild(option);
    });
    
    // Restaura seleção anterior se ainda existir
    if (sprintIdAtual) {
        select.value = sprintIdAtual;
    }
};

/**
 * Aplica filtros ao dashboard
 */
const aplicarFiltrosDashboard = () => {
    const filtroSprint = document.getElementById('db-filtro-sprint')?.value || '';
    const filtroStatus = document.getElementById('db-filtro-status')?.value || '';
    const ordenarPor = document.getElementById('db-ordenar-por')?.value || 'data-criacao';
    
    dashboardFiltros = {
        sprintId: filtroSprint,
        status: filtroStatus,
        ordenarPor: ordenarPor
    };
    
    // Filtra sprints ativas
    let sprintsFiltradas = estado.filter(s => !s.excluida);
    
    // Aplica filtro de sprint
    if (filtroSprint) {
        sprintsFiltradas = sprintsFiltradas.filter(s => s.id === filtroSprint);
    }
    
    // Ordena sprints
    sprintsFiltradas = ordenarSprints(sprintsFiltradas, ordenarPor);
    
    // Renderiza com filtros aplicados
    renderizarDetalhesSprints(sprintsFiltradas, filtroStatus);
    renderizarDetalhesTarefas(sprintsFiltradas, filtroStatus);
    renderizarDetalhesCenarios(sprintsFiltradas, filtroStatus);
    
    // Atualiza gráficos
    renderizarGraficosDetalhes(sprintsFiltradas);
    
    // Atualiza contador
    atualizarContadorFiltros(sprintsFiltradas, filtroStatus);
};

/**
 * Limpa todos os filtros do dashboard
 */
const limparFiltrosDashboard = () => {
    const filtroSprint = document.getElementById('db-filtro-sprint');
    const filtroStatus = document.getElementById('db-filtro-status');
    const ordenarPor = document.getElementById('db-ordenar-por');
    
    if (filtroSprint) filtroSprint.value = '';
    if (filtroStatus) filtroStatus.value = '';
    if (ordenarPor) ordenarPor.value = 'data-criacao';
    
    dashboardFiltros = {
        sprintId: '',
        status: '',
        ordenarPor: 'data-criacao'
    };
    
    aplicarFiltrosDashboard();
};

// Expor funções globalmente para uso em onclick/onchange no HTML
window.aplicarFiltrosDashboard = aplicarFiltrosDashboard;
window.limparFiltrosDashboard = limparFiltrosDashboard;

/**
 * Renderiza detalhes expandidos por Sprint
 */
const renderizarDetalhesSprints = (sprintsAtivas, filtroStatus = '') => {
    const container = document.getElementById('db-sprints-list');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (sprintsAtivas.length === 0) {
        container.innerHTML = `
            <div class="py-8 text-center" style="color: var(--color-text-tertiary);">
                <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                <p class="text-sm font-medium mb-1" style="color: var(--color-text);">Nenhuma sprint ativa</p>
                <p class="text-xs" style="color: var(--color-text-secondary);">Crie uma nova sprint no App para começar</p>
            </div>
        `;
        return;
    }
    
    sprintsAtivas.forEach(sprint => {
        let totalTarefas = (sprint.tarefas || []).length;
        let totalCenarios = 0;
        let cenAprovados = 0, cenFalhados = 0, cenPendentes = 0, cenEmProgresso = 0;
        
        (sprint.tarefas || []).forEach(tarefa => {
            totalCenarios += (tarefa.cenarios || []).length;
            (tarefa.cenarios || []).forEach(cenario => {
                const statusNormalizado = (cenario.status || '').toLowerCase().trim();
                if (statusNormalizado === 'aprovado' || statusNormalizado === 'aprovad') {
                    cenAprovados++;
                } else if (statusNormalizado === 'falhou' || statusNormalizado === 'falh') {
                    cenFalhados++;
                } else if (statusNormalizado.includes('progresso') || statusNormalizado.includes('em-progresso')) {
                    cenEmProgresso++;
                } else {
                    cenPendentes++;
                }
            });
        });
        
        const taxaAprovacao = totalCenarios > 0 ? Math.round((cenAprovados / totalCenarios) * 100) : 0;
        const corTaxa = taxaAprovacao >= 85 ? 'rgb(34, 197, 94)' : taxaAprovacao >= 70 ? 'rgb(251, 191, 36)' : 'rgb(235, 87, 87)';
        
        const card = document.createElement('div');
        card.className = 'bg-white rounded-lg border p-4 transition-all';
        card.style.borderColor = 'var(--color-border)';
        card.onmouseover = function() { this.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 2px 4px'; };
        card.onmouseout = function() { this.style.boxShadow = 'none'; };
        
        card.innerHTML = `
            <div class="flex items-start justify-between mb-3">
                <div class="flex-1 min-w-0">
                    <h4 class="text-base font-semibold mb-2 truncate" style="color: var(--color-text);">${escapeHtml(sprint.nome)}</h4>
                    <div class="flex items-center gap-4 text-xs mb-2" style="color: var(--color-text-secondary);">
                        <span class="flex items-center gap-1">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                            </svg>
                            ${totalTarefas} Tarefa${totalTarefas !== 1 ? 's' : ''}
                        </span>
                        <span class="flex items-center gap-1">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                            ${totalCenarios} Cenário${totalCenarios !== 1 ? 's' : ''}
                        </span>
                    </div>
                </div>
                <div class="px-3 py-1 rounded text-xs font-semibold ml-3 flex-shrink-0" style="background: ${corTaxa === 'rgb(34, 197, 94)' ? 'rgba(34, 197, 94, 0.1)' : corTaxa === 'rgb(251, 191, 36)' ? 'rgba(251, 191, 36, 0.1)' : 'rgba(235, 87, 87, 0.1)'}; color: ${corTaxa};">
                    ${taxaAprovacao}%
                </div>
            </div>
            <div class="flex items-center gap-4 mb-3 text-xs flex-wrap">
                <div class="flex items-center gap-1.5">
                    <div class="w-2.5 h-2.5 rounded-full" style="background: var(--color-status-aprovado);"></div>
                    <span style="color: var(--color-text-secondary);">Aprovados: <strong style="color: var(--color-text);">${cenAprovados}</strong></span>
                </div>
                <div class="flex items-center gap-1.5">
                    <div class="w-2.5 h-2.5 rounded-full" style="background: rgb(59, 130, 246);"></div>
                    <span style="color: var(--color-text-secondary);">Em Progresso: <strong style="color: var(--color-text);">${cenEmProgresso}</strong></span>
                </div>
                <div class="flex items-center gap-1.5">
                    <div class="w-2.5 h-2.5 rounded-full" style="background: var(--color-action-danger);"></div>
                    <span style="color: var(--color-text-secondary);">Falhas: <strong style="color: var(--color-text);">${cenFalhados}</strong></span>
                </div>
                <div class="flex items-center gap-1.5">
                    <div class="w-2.5 h-2.5 rounded-full" style="background: var(--color-text-tertiary);"></div>
                    <span style="color: var(--color-text-secondary);">Pendentes: <strong style="color: var(--color-text);">${cenPendentes}</strong></span>
                </div>
            </div>
            ${totalCenarios > 0 ? `
            <div class="pt-3 border-t flex items-center justify-between" style="border-color: var(--color-border);">
                <div class="w-full h-2 rounded-full overflow-hidden mr-3" style="background: var(--color-bg-secondary);">
                    <div class="h-full rounded-full transition-all flex">
                        ${cenAprovados > 0 ? `<div style="background: rgb(34, 197, 94); width: ${(cenAprovados / totalCenarios) * 100}%;"></div>` : ''}
                        ${cenEmProgresso > 0 ? `<div style="background: rgb(59, 130, 246); width: ${(cenEmProgresso / totalCenarios) * 100}%;"></div>` : ''}
                        ${cenFalhados > 0 ? `<div style="background: rgb(235, 87, 87); width: ${(cenFalhados / totalCenarios) * 100}%;"></div>` : ''}
                        ${cenPendentes > 0 ? `<div style="background: var(--color-text-tertiary); width: ${(cenPendentes / totalCenarios) * 100}%;"></div>` : ''}
                    </div>
                </div>
                <button class="px-3 py-1.5 rounded text-xs text-white flex items-center gap-1.5 transition-colors flex-shrink-0" style="background: var(--color-action-primary);" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'" data-export-azure-sprint-id="${sprint.id}" title="Exportar todos os cenários para Azure DevOps">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                    Exportar
                </button>
            </div>
            ` : ''}
        `;
        
        const btnAzureSprint = card.querySelector('[data-export-azure-sprint-id]');
        if (btnAzureSprint) {
            btnAzureSprint.addEventListener('click', (e) => {
                e.stopPropagation();
                exportarTodosCenariosSprint(sprint.id);
            });
        }
        
        container.appendChild(card);
    });
};

/**
 * Renderiza detalhes expandidos por Tarefa
 */
const renderizarDetalhesTarefas = (sprintsAtivas, filtroStatus = '') => {
    const container = document.getElementById('db-tarefas-list');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Coleta todas as tarefas de todas as sprints (com filtro de status se aplicável)
    const todasTarefas = [];
    sprintsAtivas.forEach(sprint => {
        (sprint.tarefas || []).forEach(tarefa => {
            // Se há filtro de status, verifica se a tarefa tem cenários com esse status
            if (filtroStatus) {
                const temCenariosComStatus = (tarefa.cenarios || []).some(cenario => {
                    const status = (cenario.status || '').toLowerCase().trim();
                    if (filtroStatus === 'aprovado') return status === 'aprovado' || status === 'aprovad';
                    if (filtroStatus === 'em-progresso') return status.includes('progresso') || status.includes('em-progresso');
                    if (filtroStatus === 'falhou') return status === 'falhou' || status === 'falh';
                    if (filtroStatus === 'pendente') return !(status === 'aprovado' || status === 'aprovad' || status === 'falhou' || status === 'falh' || status.includes('progresso'));
                    return true;
                });
                if (!temCenariosComStatus) return; // Pula tarefas sem cenários com o status filtrado
            }
            todasTarefas.push({ ...tarefa, sprintNome: sprint.nome, sprintId: sprint.id });
        });
    });
    
    if (todasTarefas.length === 0) {
        container.innerHTML = `
            <div class="py-8 text-center" style="color: var(--color-text-tertiary);">
                <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                </svg>
                <p class="text-sm font-medium mb-1" style="color: var(--color-text);">Nenhuma tarefa encontrada</p>
                <p class="text-xs" style="color: var(--color-text-secondary);">Crie tarefas nas sprints para começar</p>
            </div>
        `;
        return;
    }
    
    todasTarefas.forEach(tarefa => {
        const totalCenarios = (tarefa.cenarios || []).length;
        let cenAprovados = 0, cenFalhados = 0, cenPendentes = 0, cenEmProgresso = 0;
        
        (tarefa.cenarios || []).forEach(cenario => {
            const statusNormalizado = (cenario.status || '').toLowerCase().trim();
            if (statusNormalizado === 'aprovado' || statusNormalizado === 'aprovad') {
                cenAprovados++;
            } else if (statusNormalizado === 'falhou' || statusNormalizado === 'falh') {
                cenFalhados++;
            } else if (statusNormalizado.includes('progresso') || statusNormalizado.includes('em-progresso')) {
                cenEmProgresso++;
            } else {
                cenPendentes++;
            }
        });
        
        const taxaAprovacao = totalCenarios > 0 ? Math.round((cenAprovados / totalCenarios) * 100) : 0;
        const statusTarefa = determinarStatusTarefa(tarefa);
        const corStatus = statusTarefa === 'aprovado' ? 'rgb(34, 197, 94)' : statusTarefa === 'falhou' ? 'rgb(235, 87, 87)' : 'rgb(234, 179, 8)';
        
        const card = document.createElement('div');
        card.className = 'bg-white rounded-lg border p-4 transition-all';
        card.style.borderColor = 'var(--color-border)';
        card.onmouseover = function() { this.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 2px 4px'; };
        card.onmouseout = function() { this.style.boxShadow = 'none'; };
        
        card.innerHTML = `
            <div class="flex items-start justify-between mb-3">
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-1">
                        <h5 class="text-sm font-semibold truncate" style="color: var(--color-text);">${escapeHtml(tarefa.titulo || tarefa.nome || 'Tarefa sem título')}</h5>
                        <span class="px-2 py-0.5 rounded text-xs font-medium flex-shrink-0" style="background: ${corStatus === 'rgb(34, 197, 94)' ? 'rgba(34, 197, 94, 0.1)' : corStatus === 'rgb(235, 87, 87)' ? 'rgba(235, 87, 87, 0.1)' : 'rgba(234, 179, 8, 0.1)'}; color: ${corStatus};">
                            ${statusTarefa === 'aprovado' ? 'Aprovado' : statusTarefa === 'falhou' ? 'Falhou' : 'Pendente'}
                        </span>
                    </div>
                    <p class="text-xs mb-2" style="color: var(--color-text-secondary);">
                        <span class="font-medium">Sprint:</span> ${escapeHtml(tarefa.sprintNome || 'N/A')}
                    </p>
                    <div class="flex items-center gap-3 text-xs" style="color: var(--color-text-secondary);">
                        <span class="flex items-center gap-1">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                            ${totalCenarios} Cenário${totalCenarios !== 1 ? 's' : ''}
                        </span>
                        ${totalCenarios > 0 ? `
                        <span class="px-2 py-0.5 rounded text-xs font-medium" style="background: ${taxaAprovacao >= 85 ? 'rgba(34, 197, 94, 0.1)' : taxaAprovacao >= 70 ? 'rgba(251, 191, 36, 0.1)' : 'rgba(235, 87, 87, 0.1)'}; color: ${taxaAprovacao >= 85 ? 'rgb(34, 197, 94)' : taxaAprovacao >= 70 ? 'rgb(251, 191, 36)' : 'rgb(235, 87, 87)'};">
                            ${taxaAprovacao}% Aprovado
                        </span>
                        ` : ''}
                    </div>
                </div>
            </div>
            ${totalCenarios > 0 ? `
            <div class="flex items-center gap-3 mb-3 text-xs flex-wrap">
                <div class="flex items-center gap-1.5">
                    <div class="w-2 h-2 rounded-full" style="background: rgb(34, 197, 94);"></div>
                    <span style="color: var(--color-text-secondary);">Aprovados: <strong style="color: var(--color-text);">${cenAprovados}</strong></span>
                </div>
                <div class="flex items-center gap-1.5">
                    <div class="w-2 h-2 rounded-full" style="background: rgb(59, 130, 246);"></div>
                    <span style="color: var(--color-text-secondary);">Em Progresso: <strong style="color: var(--color-text);">${cenEmProgresso}</strong></span>
                </div>
                <div class="flex items-center gap-1.5">
                    <div class="w-2 h-2 rounded-full" style="background: rgb(235, 87, 87);"></div>
                    <span style="color: var(--color-text-secondary);">Falhas: <strong style="color: var(--color-text);">${cenFalhados}</strong></span>
                </div>
                <div class="flex items-center gap-1.5">
                    <div class="w-2 h-2 rounded-full" style="background: var(--color-text-tertiary);"></div>
                    <span style="color: var(--color-text-secondary);">Pendentes: <strong style="color: var(--color-text);">${cenPendentes}</strong></span>
                </div>
            </div>
            ` : `
            <div class="text-xs" style="color: var(--color-text-tertiary);">Nenhum cenário nesta tarefa</div>
            `}
        `;
        
        container.appendChild(card);
    });
};

/**
 * Renderiza detalhes expandidos por Cenário
 */
const renderizarDetalhesCenarios = (sprintsAtivas, filtroStatus = '') => {
    const container = document.getElementById('db-cenarios-list');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Coleta todos os cenários de todas as sprints e tarefas (com filtro de status se aplicável)
    const todosCenarios = [];
    sprintsAtivas.forEach(sprint => {
        (sprint.tarefas || []).forEach(tarefa => {
            (tarefa.cenarios || []).forEach(cenario => {
                // Aplica filtro de status se especificado
                if (filtroStatus) {
                    const status = (cenario.status || '').toLowerCase().trim();
                    if (filtroStatus === 'aprovado' && !(status === 'aprovado' || status === 'aprovad')) return;
                    if (filtroStatus === 'em-progresso' && !(status.includes('progresso') || status.includes('em-progresso'))) return;
                    if (filtroStatus === 'falhou' && !(status === 'falhou' || status === 'falh')) return;
                    if (filtroStatus === 'pendente' && (status === 'aprovado' || status === 'aprovad' || status === 'falhou' || status === 'falh' || status.includes('progresso'))) return;
                }
                
                todosCenarios.push({
                    ...cenario,
                    sprintNome: sprint.nome,
                    sprintId: sprint.id,
                    tarefaNome: tarefa.titulo || tarefa.nome,
                    tarefaId: tarefa.id
                });
            });
        });
    });
    
    if (todosCenarios.length === 0) {
        container.innerHTML = `
            <div class="py-8 text-center" style="color: var(--color-text-tertiary);">
                <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <p class="text-sm font-medium mb-1" style="color: var(--color-text);">Nenhum cenário encontrado</p>
                <p class="text-xs" style="color: var(--color-text-secondary);">Crie cenários nas tarefas para começar</p>
            </div>
        `;
        return;
    }
    
    // Agrupa cenários por status para melhor organização
    const cenariosPorStatus = {
        aprovados: todosCenarios.filter(c => {
            const status = (c.status || '').toLowerCase().trim();
            return status === 'aprovado' || status === 'aprovad';
        }),
        emProgresso: todosCenarios.filter(c => {
            const status = (c.status || '').toLowerCase().trim();
            return status.includes('progresso') || status.includes('em-progresso');
        }),
        falhados: todosCenarios.filter(c => {
            const status = (c.status || '').toLowerCase().trim();
            return status === 'falhou' || status === 'falh';
        }),
        pendentes: todosCenarios.filter(c => {
            const status = (c.status || '').toLowerCase().trim();
            return !(status === 'aprovado' || status === 'aprovad' || status === 'falhou' || status === 'falh' || status.includes('progresso'));
        })
    };
    
    // Renderiza por status
    const statusGroups = [
        { key: 'aprovados', label: 'Aprovados', cor: 'rgb(34, 197, 94)', bg: 'rgba(34, 197, 94, 0.1)' },
        { key: 'emProgresso', label: 'Em Progresso', cor: 'rgb(59, 130, 246)', bg: 'rgba(59, 130, 246, 0.1)' },
        { key: 'falhados', label: 'Falhados', cor: 'rgb(235, 87, 87)', bg: 'rgba(235, 87, 87, 0.1)' },
        { key: 'pendentes', label: 'Pendentes', cor: 'var(--color-text-tertiary)', bg: 'var(--color-bg-secondary)' }
    ];
    
    statusGroups.forEach(group => {
        const cenarios = cenariosPorStatus[group.key];
        if (cenarios.length === 0) return;
        
        const groupHeader = document.createElement('div');
        groupHeader.className = 'mb-3 mt-4 first:mt-0';
        groupHeader.innerHTML = `
            <div class="flex items-center gap-2">
                <div class="w-2 h-2 rounded-full" style="background: ${group.cor};"></div>
                <span class="text-xs font-semibold" style="color: var(--color-text);">${group.label} (${cenarios.length})</span>
            </div>
        `;
        container.appendChild(groupHeader);
        
        cenarios.forEach(cenario => {
            const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
            const evidenciasCount = evidencias ? evidencias.length : 0;
            
            const card = document.createElement('div');
            card.className = 'bg-white rounded-lg border p-3 mb-2 transition-all';
            card.style.borderColor = 'var(--color-border)';
            card.onmouseover = function() { this.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 2px 4px'; };
            card.onmouseout = function() { this.style.boxShadow = 'none'; };
            
            card.innerHTML = `
                <div class="flex items-start justify-between mb-2">
                    <div class="flex-1 min-w-0">
                        <h6 class="text-sm font-medium mb-1 truncate" style="color: var(--color-text);">${escapeHtml(cenario.titulo || 'Cenário sem título')}</h6>
                        <p class="text-xs mb-1" style="color: var(--color-text-secondary);">
                            <span class="font-medium">Sprint:</span> ${escapeHtml(cenario.sprintNome || 'N/A')} 
                            <span class="mx-1">•</span>
                            <span class="font-medium">Tarefa:</span> ${escapeHtml(cenario.tarefaNome || 'N/A')}
                        </p>
                        ${cenario.funcionalidade ? `
                        <p class="text-xs" style="color: var(--color-text-tertiary);">
                            <span class="font-medium">Funcionalidade:</span> ${escapeHtml(cenario.funcionalidade)}
                        </p>
                        ` : ''}
                    </div>
                    <span class="px-2 py-0.5 rounded text-xs font-medium ml-2 flex-shrink-0" style="background: ${group.bg}; color: ${group.cor};">
                        ${group.label}
                    </span>
                </div>
                <div class="flex items-center gap-3 text-xs" style="color: var(--color-text-secondary);">
                    <span class="flex items-center gap-1">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                        </svg>
                        ID: ${escapeHtml(cenario.id || 'N/A')}
                    </span>
                    ${evidenciasCount > 0 ? `
                    <span class="flex items-center gap-1">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                        </svg>
                        ${evidenciasCount} Evidência${evidenciasCount !== 1 ? 's' : ''}
                    </span>
                    ` : ''}
                </div>
            `;
            
            container.appendChild(card);
        });
    });
};

/**
 * Função para alternar seções do dashboard (colapsar/expandir)
 */
const toggleDashboardSection = (section) => {
    const content = document.getElementById(`db-${section}-details`);
    const icon = document.querySelector(`.db-section-icon-${section}`);
    
    if (!content) return;
    
    // Usa a classe 'collapsed' do CSS ao invés de 'hidden'
    if (content.classList.contains('collapsed')) {
        content.classList.remove('collapsed');
        if (icon) icon.style.transform = 'rotate(0deg)';
    } else {
        content.classList.add('collapsed');
        if (icon) icon.style.transform = 'rotate(-90deg)';
    }
};

// Expor função globalmente
window.toggleDashboardSection = toggleDashboardSection;

const renderizarGraficosDashboard = (aprovados, falhados, pendentes, sprints) => {
    if (!window.Chart) return;

    const ctxStatus = document.getElementById('chart-status');
    const ctxSprints = document.getElementById('chart-sprints');
    if (!ctxStatus || !ctxSprints) return;

    // Destrói gráficos anteriores se existirem
    if (chartStatus) chartStatus.destroy();
    if (chartSprints) chartSprints.destroy();

    // Gráfico de Pizza - Distribuição de Status (Cores Notion)
    chartStatus = new Chart(ctxStatus, {
        type: 'pie',
        data: {
            labels: ['Aprovados', 'Falhados', 'Pendentes'],
            datasets: [{
                data: [aprovados, falhados, pendentes],
                backgroundColor: ['rgb(34, 197, 94)', 'rgb(239, 68, 68)', 'rgb(234, 179, 8)'],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });

    // Gráfico de Barras - Cenários por Sprint
    const sprintNomes = sprints.map(s => s.nome.length > 15 ? s.nome.substring(0, 15) + '...' : s.nome);
    const cenariosPorSprint = sprints.map(s => {
        let total = 0;
        (s.tarefas || []).forEach(t => {
            total += (t.cenarios || []).length;
        });
        return total;
    });

    chartSprints = new Chart(ctxSprints, {
        type: 'bar',
        data: {
            labels: sprintNomes,
            datasets: [{
                label: 'Cenários',
                data: cenariosPorSprint,
                backgroundColor: 'var(--color-action-primary)',
                borderColor: 'var(--color-action-primary)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
};

// ===============================
// Editor TipTap - Funções
// ===============================

// Comandos da toolbar do TipTap
const tiptapCommands = [
    {
        label: 'H1',
        command: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
        isActive: (editor) => editor.isActive('heading', { level: 1 })
    },
    {
        label: 'H2',
        command: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        isActive: (editor) => editor.isActive('heading', { level: 2 })
    },
    {
        label: 'P',
        command: (editor) => editor.chain().focus().setParagraph().run(),
        isActive: (editor) => editor.isActive('paragraph')
    },
    {
        label: 'B',
        command: (editor) => editor.chain().focus().toggleBold().run(),
        isActive: (editor) => editor.isActive('bold'),
        tailwindClass: 'font-bold'
    },
    {
        label: 'I',
        command: (editor) => editor.chain().focus().toggleItalic().run(),
        isActive: (editor) => editor.isActive('italic'),
        tailwindClass: 'italic'
    },
    {
        label: 'S',
        command: (editor) => editor.chain().focus().toggleStrike().run(),
        isActive: (editor) => editor.isActive('strike'),
        tailwindClass: 'line-through'
    },
    {
        label: 'UL',
        command: (editor) => editor.chain().focus().toggleBulletList().run(),
        isActive: (editor) => editor.isActive('bulletList')
    },
    {
        label: 'OL',
        command: (editor) => editor.chain().focus().toggleOrderedList().run(),
        isActive: (editor) => editor.isActive('orderedList')
    },
    {
        label: 'Quote',
        command: (editor) => editor.chain().focus().toggleBlockquote().run(),
        isActive: (editor) => editor.isActive('blockquote')
    },
    {
        label: 'Code',
        command: (editor) => editor.chain().focus().toggleCodeBlock().run(),
        isActive: (editor) => editor.isActive('codeBlock')
    },
    {
        label: 'Clear',
        command: (editor) => editor.chain().focus().clearNodes().unsetAllMarks().run(),
        isActive: () => false
    }
];

// Cria botão na toolbar do TipTap
function createToolbarButton(command, editorInstance) {
    const button = document.createElement('button');
    button.textContent = command.label;
    button.className = 'px-2 py-1 rounded text-sm transition-colors';
    button.style.color = 'var(--color-text)';
    button.style.backgroundColor = 'transparent';
    button.setAttribute('onmouseover', "this.style.backgroundColor='var(--color-bg-hover)'");
    button.setAttribute('onmouseout', "if (!this.classList.contains('is-active')) { this.style.backgroundColor='transparent'; }");
    
    button.addEventListener('click', (e) => {
        e.preventDefault();
        command.command(editorInstance);
    });

    const updateState = () => {
        if (command.isActive(editorInstance)) {
            button.classList.add('is-active');
            button.style.backgroundColor = 'var(--color-action-primary)';
            button.style.opacity = '0.25';
            button.style.color = 'var(--color-action-primary)';
            button.setAttribute('onmouseover', "this.style.opacity='1';");
            button.setAttribute('onmouseout', "this.style.opacity='0.1'; this.style.color='var(--color-action-primary)';");
        } else {
            button.classList.remove('is-active');
            button.style.backgroundColor = 'transparent';
            button.style.color = 'var(--color-text)';
            button.setAttribute('onmouseover', "this.style.backgroundColor='var(--color-bg-hover)'");
            button.setAttribute('onmouseout', "this.style.backgroundColor='transparent';");
        }
    };
    
    updateState();
    editorInstance.on('update', updateState);
    editorInstance.on('selectionUpdate', updateState);

    return button;
}

// Inicializa o editor TipTap
function initializeTipTapEditor(documentId = null, title = 'Novo Documento TipTap', content = null) {
    debugLog('initializeTipTapEditor chamado com:', { documentId, title, hasContent: !!content });
    
    if (!window.TipTap || !window.TipTap.Editor || !window.TipTap.StarterKit) {
        console.error('TipTap não está disponível. Aguarde o carregamento.');
        debugLog('window.TipTap:', window.TipTap);
        
        // Tenta aguardar um pouco e tentar novamente
        setTimeout(() => {
            if (window.TipTap && window.TipTap.Editor && window.TipTap.StarterKit) {
                debugLog('TipTap carregado após espera, tentando novamente...');
                initializeTipTapEditor(documentId, title, content);
            } else {
                mostrarModalErro('Editor TipTap não está disponível. Por favor, recarregue a página.', 'Editor indisponível');
            }
        }, 1000);
        return;
    }

    const container = document.getElementById('editor-container');
    const toolbar = document.getElementById('editor-toolbar');
    const titleInput = document.getElementById('document-title-input');
    
    if (!container || !toolbar || !titleInput) {
        console.error('Elementos do editor não encontrados');
        return;
    }

    // Destrói editor anterior se existir
    if (tiptapEditor) {
        tiptapEditor.destroy();
        tiptapEditor = null;
    }

    // Limpa toolbar
    toolbar.innerHTML = '';

    // Define título
    titleInput.value = title;
    tiptapDocumentId = documentId;

    // Conteúdo inicial
    const initialContent = content || `
        <h1>Bem-vindo ao Editor Avançado!</h1>
        <p>Este editor utiliza <strong>TipTap</strong> e <em>Tailwind CSS</em> para oferecer uma experiência de edição de texto rico.</p>
        <h2>Recursos</h2>
        <ul>
            <li>Tipografia rica (H1, H2, Parágrafo)</li>
            <li>Formatação de texto (Negrito, Itálico, Riscado)</li>
            <li>Listas Ordenadas e Não-Ordenadas</li>
            <li>Citações e Blocos de Código</li>
        </ul>
        <blockquote>
            Use os botões na barra de ferramentas para aplicar diferentes estilos. O layout é totalmente responsivo graças ao Tailwind CSS!
        </blockquote>
        <pre><code>// Exemplo de Bloco de Código
function saveDocument() {
    debugLog('Documento Salvo!');
}</code></pre>
        <p>Foque no editor para começar a digitar.</p>
    `;

    // Inicializa editor
    const { Editor } = window.TipTap;
    const { StarterKit } = window.TipTap;
    const { Blockquote } = window.TipTap;
    const { CodeBlock } = window.TipTap;

    tiptapEditor = new Editor({
        element: container,
        extensions: [
            StarterKit.configure({
                bulletList: { keepMarks: true, keepAttributes: false },
                orderedList: { keepMarks: true, keepAttributes: false },
                blockquote: false,
                codeBlock: false,
            }),
            Blockquote,
            CodeBlock,
        ],
        content: initialContent,
        onUpdate: ({ editor }) => {
            // Auto-save pode ser implementado aqui
        }
    });

    // Cria e adiciona botões na toolbar
    tiptapCommands.forEach(cmd => {
        const button = createToolbarButton(cmd, tiptapEditor);
        toolbar.appendChild(button);
    });
}

// Salva documento no Firestore
// Usa firestoreService se disponível, senão usa implementação legada
async function salvarTipTapDocumento() {
    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso('Você precisa estar autenticado para salvar documentos.', 'Autenticação necessária');
        return;
    }

    if (!tiptapEditor) {
        mostrarModalAviso('Editor não está inicializado.', 'Atenção');
        return;
    }

    const titleInput = document.getElementById('document-title-input');
    const title = titleInput ? titleInput.value.trim() || "Sem Título" : "Sem Título";
    const jsonContent = tiptapEditor.getJSON();
    const htmlContent = tiptapEditor.getHTML();

    try {
        // Obtém pastaId do seletor (se existir)
        const pastaSelect = document.getElementById('document-pasta-select');
        const pastaId = pastaSelect && pastaSelect.value ? (pastaSelect.value === 'root' ? null : pastaSelect.value) : null;
        
        if (tiptapDocumentId) {
            // Atualiza documento existente
            const dadosDocumento = {
                titulo: title,
                conteudoJSON: jsonContent,
                conteudoHTML: htmlContent,
                pastaId: pastaId,
                atualizadoEm: new Date().toISOString()
            };
            
            // Usa firestoreService se disponível
            const firestoreSvc = window.firestoreService || firestoreService;
            if (firestoreSvc && firestoreSvc.update) {
                await firestoreSvc.update(TIPTAP_DOCUMENTS_COLLECTION, tiptapDocumentId, dadosDocumento);
            } else {
                // Fallback para implementação legada
                const docRef = doc(db, TIPTAP_DOCUMENTS_COLLECTION, tiptapDocumentId);
                await updateDoc(docRef, dadosDocumento);
            }
            mostrarModalSucesso(`Documento "${title}" atualizado com sucesso!`);
            
            // Fecha o editor após salvar com sucesso e volta para a biblioteca
            setTimeout(() => {
                fecharEditorTipTap(true);
            }, 500);
        } else {
            // Cria novo documento
            const dadosDocumento = {
                titulo: title,
                conteudoJSON: jsonContent,
                conteudoHTML: htmlContent,
                criadoPor: currentUser.uid,
                ownerId: currentUser.uid,
                sharedWith: {},
                sharedWithIds: [],
                pastaId: pastaId,
                criadoEm: new Date().toISOString(),
                atualizadoEm: new Date().toISOString()
            };
            
            // Usa firestoreService se disponível
            const firestoreSvc = window.firestoreService || firestoreService;
            if (firestoreSvc && firestoreSvc.add) {
                const docId = await firestoreSvc.add(TIPTAP_DOCUMENTS_COLLECTION, dadosDocumento);
                tiptapDocumentId = docId;
            } else {
                // Fallback para implementação legada
                const docRef = await addDoc(collection(db, TIPTAP_DOCUMENTS_COLLECTION), dadosDocumento);
                tiptapDocumentId = docRef.id;
            }
            mostrarModalSucesso(`Documento "${title}" salvo com sucesso!`);
            
            // Fecha o editor após salvar com sucesso e volta para a biblioteca
            setTimeout(() => {
                fecharEditorTipTap(true);
            }, 500);
        }
    } catch (error) {
        console.error('Erro ao salvar documento:', error);
        mostrarModalErro('Erro ao salvar documento. Tente novamente.');
    }
}

// Exporta documento atual do TipTap como PDF (mantendo formatação)
function exportarDocumentoPDF() {
    if (!tiptapEditor) {
        mostrarModalAviso('Editor não está inicializado.', 'Atenção');
        return;
    }
    const titleInput = document.getElementById('document-title-input');
    const title = (titleInput ? titleInput.value.trim() : '') || 'Sem Titulo';
    const htmlContent = tiptapEditor.getHTML();

    const jsPDFNS = window.jspdf;
    if (!jsPDFNS || !jsPDFNS.jsPDF) {
        mostrarModalErro('Biblioteca jsPDF não carregada. Não é possível exportar PDF.', 'Erro ao exportar');
        return;
    }
    
    const doc = new jsPDFNS.jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Configurações do template
    const margin = 72; // Margens maiores para visual profissional
    const headerHeight = 100;
    const footerHeight = 50;
    const usableWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - headerHeight - footerHeight - margin;
    let currentPage = 1;
    
    // Cores profissionais (azul/cinza)
    const primaryColor = [79, 70, 229]; // indigo-600
    const secondaryColor = [156, 163, 175]; // gray-400
    const textColor = [31, 41, 55]; // gray-800
    const lightGray = [243, 244, 246]; // gray-100
    
    // Função para desenhar header
    const drawHeader = (pageNum) => {
        // Background do header
        doc.setFillColor(...lightGray);
        doc.rect(0, 0, pageWidth, headerHeight, 'F');
        
        // Linha divisória azul
        doc.setDrawColor(...primaryColor);
        doc.setLineWidth(2);
        doc.line(margin, headerHeight - 2, pageWidth - margin, headerHeight - 2);
        
        // Título do documento
        doc.setTextColor(...primaryColor);
        doc.setFont('Helvetica', 'Bold');
        doc.setFontSize(22);
        doc.text(title, margin, 35);
        
        // Data de exportação
        const now = new Date();
        const dateStr = now.toLocaleDateString('pt-BR', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        doc.setTextColor(...secondaryColor);
        doc.setFont('Helvetica', 'Normal');
        doc.setFontSize(9);
        doc.text(`Gerado em: ${dateStr}`, pageWidth - margin, 35, { align: 'right' });
        
        // Logo/identificação (opcional - pode ser adicionado depois)
        doc.setFontSize(10);
        doc.setTextColor(...primaryColor);
        doc.text('Controle QA', margin, 60);
        
        // Resetar cores
        doc.setTextColor(0, 0, 0);
    };
    
    // Função para desenhar footer
    const drawFooter = (pageNum, total) => {
        const footerY = pageHeight - footerHeight + 20;
        
        // Linha divisória sutil
        doc.setDrawColor(...secondaryColor);
        doc.setLineWidth(0.5);
        doc.line(margin, footerY - 15, pageWidth - margin, footerY - 15);
        
        // Número da página
        doc.setTextColor(...secondaryColor);
        doc.setFont('Helvetica', 'Normal');
        doc.setFontSize(9);
        doc.text(`Page ${pageNum} of ${total}`, pageWidth / 2, footerY, { align: 'center' });
        
        // Informação adicional
        doc.text('Sistema de Controle de Cenários de Teste', margin, footerY);
        
        // Resetar cor
        doc.setTextColor(0, 0, 0);
    };
    
    // Configurar metadados do PDF
    doc.setProperties({
        title: title,
        subject: 'Documento exportado do Controle QA',
        author: currentUser?.email || 'Usuário',
        creator: 'Controle QA - Sistema de Gestão',
        keywords: 'documento, controle, QA'
    });
    
    let yPosition = margin + headerHeight;

    // Função auxiliar para converter HTML simples para PDF
    const parseHTMLToPDF = (html) => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        
        // Desenha header na primeira página
        drawHeader(currentPage);
        
        const processNode = (node, yStart) => {
            let y = yStart;
            const nodeType = node.nodeType;
            
            if (nodeType === 1) { // Element node
                const tagName = node.tagName.toLowerCase();
                const textContent = node.textContent?.trim() || '';
                
                if (!textContent) return y;
                
                // Verifica se precisa de nova página (reservando espaço para footer)
                if (y > pageHeight - footerHeight - 40) {
                    drawFooter(currentPage, currentPage);
                    doc.addPage();
                    currentPage++;
                    drawHeader(currentPage);
                    y = margin + headerHeight;
                }
                
                doc.setFont('Helvetica', 'Normal');
                doc.setTextColor(...textColor);
                
                if (tagName === 'h1') {
                    // Espaçamento antes do título
                    y += 15;
                    doc.setFontSize(20);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 26;
                    // Linha sutil abaixo do título
                    doc.setDrawColor(...secondaryColor);
                    doc.setLineWidth(0.5);
                    doc.line(margin, y - 8, pageWidth - margin, y - 8);
                    y += 8;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'h2') {
                    y += 12;
                    doc.setFontSize(18);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 22;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'h3') {
                    y += 10;
                    doc.setFontSize(16);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 20;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'p') {
                    y += 6; // Espaçamento antes do parágrafo
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Normal');
                    doc.setTextColor(...textColor);
                    
                    // Processa formatação dentro do parágrafo
                    const processTextNode = (textNode) => {
                        let currentY = y;
                        let isBold = false;
                        let isItalic = false;
                        let currentText = '';
                        
                        const traverse = (el) => {
                            if (el.nodeType === 3) { // Text node
                                currentText += el.textContent;
                            } else if (el.nodeType === 1) {
                                if (el.tagName === 'STRONG' || el.tagName === 'B') {
                                    if (currentText.trim()) {
                                        doc.setFont('Helvetica', isBold ? 'Bold' : (isItalic ? 'Italic' : 'Normal'));
                                        doc.setFontSize(11);
                                        const lines = doc.splitTextToSize(currentText, usableWidth);
                                        doc.text(lines, margin, currentY);
                                        currentY += lines.length * 15;
                                        currentText = '';
                                    }
                                    const wasBold = isBold;
                                    isBold = true;
                                    Array.from(el.childNodes).forEach(traverse);
                                    isBold = wasBold;
                                } else if (el.tagName === 'EM' || el.tagName === 'I') {
                                    if (currentText.trim()) {
                                        doc.setFont('Helvetica', isItalic ? 'Italic' : (isBold ? 'Bold' : 'Normal'));
                                        doc.setFontSize(11);
                                        const lines = doc.splitTextToSize(currentText, usableWidth);
                                        doc.text(lines, margin, currentY);
                                        currentY += lines.length * 15;
                                        currentText = '';
                                    }
                                    const wasItalic = isItalic;
                                    isItalic = true;
                                    Array.from(el.childNodes).forEach(traverse);
                                    isItalic = wasItalic;
                                } else {
                                    Array.from(el.childNodes).forEach(traverse);
                                }
                            }
                        };
                        
                        Array.from(textNode.childNodes).forEach(traverse);
                        if (currentText.trim()) {
                            doc.setFont('Helvetica', (isBold && isItalic) ? 'BoldItalic' : (isBold ? 'Bold' : (isItalic ? 'Italic' : 'Normal')));
                            doc.setFontSize(11);
                            const lines = doc.splitTextToSize(currentText, usableWidth);
                            doc.text(lines, margin, currentY);
                            currentY += lines.length * 15;
                        }
                        
                        return currentY;
                    };
                    
                    y = processTextNode(node);
                    y += 10; // Espaçamento após parágrafo
                } else if (tagName === 'ul' || tagName === 'ol') {
                    y += 8; // Espaçamento antes da lista
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Normal');
                    doc.setTextColor(...textColor);
                    const items = node.querySelectorAll('li');
                    items.forEach((item, index) => {
                        if (y > pageHeight - footerHeight - 30) {
                            drawFooter(currentPage, currentPage);
                            doc.addPage();
                            currentPage++;
                            drawHeader(currentPage);
                            y = margin + headerHeight;
                        }
                        const marker = tagName === 'ul' ? '•' : `${index + 1}.`;
                        const itemText = item.textContent.trim();
                        const lines = doc.splitTextToSize(itemText, usableWidth - 25);
                        doc.setTextColor(...primaryColor);
                        doc.text(`${marker}`, margin + 15, y);
                        doc.setTextColor(...textColor);
                        doc.text(lines, margin + 35, y);
                        y += lines.length * 15;
                    });
                    y += 8; // Espaçamento após lista
                } else if (tagName === 'blockquote') {
                    y += 10;
                    // Linha lateral colorida
                    doc.setDrawColor(...primaryColor);
                    doc.setLineWidth(3);
                    doc.line(margin + 10, y - 12, margin + 10, y + 50);
                    
                    // Background sutil para citação
                    doc.setFillColor(...lightGray);
                    const quoteLines = doc.splitTextToSize(textContent, usableWidth - 35);
                    const quoteHeight = quoteLines.length * 16 + 20;
                    doc.rect(margin + 10, y - 12, usableWidth - 20, quoteHeight, 'F');
                    
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Italic');
                    doc.setTextColor(75, 85, 99); // gray-600
                    doc.text(quoteLines, margin + 25, y);
                    y += quoteLines.length * 16;
                    y += 10;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'pre' || tagName === 'code') {
                    y += 10;
                    // Background para código
                    doc.setFillColor(31, 41, 55); // gray-800
                    const codeLines = doc.splitTextToSize(textContent, usableWidth - 10);
                    const codeHeight = codeLines.length * 13 + 15;
                    doc.rect(margin, y - 12, usableWidth, codeHeight, 'F');
                    
                    doc.setFont('Courier', 'Normal');
                    doc.setFontSize(9);
                    doc.setTextColor(243, 244, 246); // gray-100
                    const lines = doc.splitTextToSize(textContent, usableWidth - 10);
                    doc.text(lines, margin + 5, y);
                    y += lines.length * 13;
                    y += 10;
                    doc.setTextColor(...textColor);
                    doc.setFont('Helvetica', 'Normal');
                } else {
                    // Processa filhos recursivamente
                    Array.from(node.childNodes).forEach(child => {
                        y = processNode(child, y);
                    });
                }
            } else if (nodeType === 3 && node.textContent.trim()) { // Text node
                doc.setFont('Helvetica', 'Normal');
                doc.setFontSize(11);
                doc.setTextColor(...textColor);
                const lines = doc.splitTextToSize(node.textContent.trim(), usableWidth);
                doc.text(lines, margin, y);
                y += lines.length * 15;
            }
            
            return y;
        };
        
        Array.from(tempDiv.childNodes).forEach(child => {
            yPosition = processNode(child, yPosition);
        });
    };

    // Processa conteúdo HTML
    parseHTMLToPDF(htmlContent);
    
    // Desenha footer na última página
    drawFooter(currentPage, currentPage);

    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    doc.save(`${safe(title) || 'documento'}-${stamp}.pdf`);
}

// Exporta documento atual do TipTap como Azure DevOps Wiki Markdown
function exportarDocumentoAzureWiki() {
    if (!tiptapEditor) {
        mostrarModalAviso('Editor não está inicializado.', 'Atenção');
        return;
    }
    const titleInput = document.getElementById('document-title-input');
    const title = (titleInput ? titleInput.value.trim() : '') || 'Sem Titulo';
    const jsonContent = tiptapEditor.getJSON();

    // Função para converter nó TipTap para Markdown
    const convertNodeToMarkdown = (node, level = 0) => {
        if (!node || !node.type) return '';

        const type = node.type;
        const content = node.content || [];
        let markdown = '';

        // Processa conteúdo recursivamente
        const processContent = (nodes) => {
            return nodes.map(node => convertNodeToMarkdown(node, level)).join('');
        };

        switch (type) {
            case 'heading':
                const headingLevel = node.attrs?.level || 1;
                const headingText = processContent(content);
                const hashes = '#'.repeat(headingLevel);
                return `${hashes} ${headingText}\n\n`;

            case 'paragraph':
                const paraText = processContent(content);
                if (!paraText.trim()) return '\n';
                return `${paraText}\n\n`;

            case 'text':
                let text = node.text || '';
                const marks = node.marks || [];
                
                // Aplica formatação (ordem importante)
                marks.forEach(mark => {
                    if (mark.type === 'code') {
                        text = `\`${text}\``;
                    } else if (mark.type === 'strike') {
                        text = `~~${text}~~`;
                    } else if (mark.type === 'underline') {
                        text = `<u>${text}</u>`;
                    }
                });
                
                marks.forEach(mark => {
                    if (mark.type === 'bold' || mark.type === 'strong') {
                        text = `**${text}**`;
                    } else if (mark.type === 'italic' || mark.type === 'em') {
                        text = `*${text}*`;
                    }
                });
                
                return text;

            case 'bulletList':
                const bulletItems = [];
                content.forEach(item => {
                    if (item.type === 'listItem') {
                        const itemContent = processContent(item.content || []);
                        const cleanContent = itemContent.trim().replace(/\n+/g, ' ');
                        if (cleanContent) {
                            bulletItems.push(`- ${cleanContent}`);
                        }
                    }
                });
                return bulletItems.join('\n') + '\n\n';

            case 'orderedList':
                const orderedItems = [];
                content.forEach((item, index) => {
                    if (item.type === 'listItem') {
                        const itemContent = processContent(item.content || []);
                        const cleanContent = itemContent.trim().replace(/\n+/g, ' ');
                        if (cleanContent) {
                            orderedItems.push(`${index + 1}. ${cleanContent}`);
                        }
                    }
                });
                return orderedItems.join('\n') + '\n\n';

            case 'listItem':
                return processContent(content);

            case 'blockquote':
                const quoteText = processContent(content);
                const quoteLines = quoteText.trim().split('\n');
                return quoteLines.map(line => `> ${line}`).join('\n') + '\n\n';

            case 'codeBlock':
                const codeText = processContent(content);
                const language = node.attrs?.language || '';
                return `\`\`\`${language}\n${codeText.trim()}\n\`\`\`\n\n`;

            case 'hardBreak':
                return '\n';

            case 'horizontalRule':
                return '---\n\n';

            default:
                // Para tipos desconhecidos, processa conteúdo recursivamente
                return processContent(content);
        }
    };

    // Constrói o Markdown
    let markdown = `# ${title}\n\n`;

    // Processa conteúdo do documento
    if (jsonContent.content && Array.isArray(jsonContent.content)) {
        jsonContent.content.forEach(node => {
            markdown += convertNodeToMarkdown(node);
        });
    }

    // Cria e baixa o arquivo
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    const filename = `${safe(title) || 'documento'}-${stamp}.md`;
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Exporta documento atual do TipTap como DOCX (mantendo formatação)
async function exportarDocumentoDOCX() {
    if (!tiptapEditor) {
        mostrarModalAviso('Editor não está inicializado.', 'Atenção');
        return;
    }
    const titleInput = document.getElementById('document-title-input');
    const title = (titleInput ? titleInput.value.trim() : '') || 'Sem Titulo';
    const jsonContent = tiptapEditor.getJSON();

    const docxNS = window.docx;
    if (!docxNS) {
        mostrarModalErro('Biblioteca DOCX não carregada. Não é possível exportar DOCX.', 'Erro ao exportar');
        return;
    }
    const { Document, Packer, Paragraph, HeadingLevel, TextRun, AlignmentType } = docxNS;

    // Função para converter nó TipTap para elemento DOCX
    const convertNodeToDocx = (node) => {
        if (!node || !node.type) return null;

        const type = node.type;
        const content = node.content || [];
        
        // Processa conteúdo recursivamente
        const processContent = (nodes) => {
            const children = [];
            nodes.forEach(node => {
                const result = convertNodeToDocx(node);
                if (result) {
                    if (Array.isArray(result)) {
                        children.push(...result);
                    } else {
                        children.push(result);
                    }
                }
            });
            return children;
        };

        switch (type) {
            case 'heading':
                const level = node.attrs?.level || 1;
                const headingLevel = level === 1 ? HeadingLevel.HEADING_1 : 
                                   level === 2 ? HeadingLevel.HEADING_2 :
                                   level === 3 ? HeadingLevel.HEADING_3 :
                                   level === 4 ? HeadingLevel.HEADING_4 :
                                   level === 5 ? HeadingLevel.HEADING_5 : HeadingLevel.HEADING_6;
                
                const headingText = processContent(content);
                return new Paragraph({
                    children: headingText.length > 0 ? headingText : [new TextRun({ text: '', bold: true })],
                    heading: headingLevel,
                });

            case 'paragraph':
                const paraText = processContent(content);
                if (paraText.length === 0) {
                    return new Paragraph({ children: [new TextRun('')] });
                }
                return new Paragraph({ children: paraText });

            case 'text':
                const marks = node.marks || [];
                const textRun = new TextRun({ text: node.text || '' });
                
                marks.forEach(mark => {
                    if (mark.type === 'bold' || mark.type === 'strong') {
                        textRun.bold = true;
                    }
                    if (mark.type === 'italic' || mark.type === 'em') {
                        textRun.italics = true;
                    }
                    if (mark.type === 'underline') {
                        textRun.underline = {};
                    }
                    if (mark.type === 'strike') {
                        textRun.strike = true;
                    }
                    if (mark.type === 'code') {
                        textRun.font = 'Courier New';
                    }
                });
                
                return textRun;

            case 'bulletList':
                const bulletItems = [];
                content.forEach(item => {
                    if (item.type === 'listItem') {
                        const itemContent = processContent(item.content || []);
                        if (itemContent.length > 0) {
                            bulletItems.push(new Paragraph({
                                children: itemContent,
                                bullet: { level: 0 }
                            }));
                        }
                    }
                });
                return bulletItems;

            case 'orderedList':
                const orderedItems = [];
                content.forEach((item, index) => {
                    if (item.type === 'listItem') {
                        const itemContent = processContent(item.content || []);
                        if (itemContent.length > 0) {
                            orderedItems.push(new Paragraph({
                                children: itemContent,
                                numbering: {
                                    reference: 'default-numbering',
                                    level: 0
                                }
                            }));
                        }
                    }
                });
                return orderedItems;

            case 'listItem':
                return processContent(content);

            case 'blockquote':
                const quoteContent = processContent(content);
                return new Paragraph({
                    children: quoteContent.length > 0 ? quoteContent : [new TextRun('')],
                    indent: { left: 720 }, // 0.5 inch
                });

            case 'codeBlock':
                const codeText = processContent(content).map(child => {
                    if (child instanceof TextRun) {
                        return new TextRun({ 
                            text: child.text, 
                            font: 'Courier New',
                            size: 20 // 10pt
                        });
                    }
                    return child;
                });
                return new Paragraph({
                    children: codeText.length > 0 ? codeText : [new TextRun({ text: '', font: 'Courier New' })],
                    shading: { fill: 'F5F5F5' },
                });

            case 'hardBreak':
                return new TextRun({ text: '\n', break: 1 });

            default:
                // Para tipos desconhecidos, processa conteúdo recursivamente
                return processContent(content);
        }
    };

    const paragraphs = [];
    
    // Adiciona título
    paragraphs.push(new Paragraph({
        children: [new TextRun({ text: title, bold: true, size: 32 })],
        heading: HeadingLevel.HEADING_1,
    }));
    paragraphs.push(new Paragraph({ children: [new TextRun('')] }));

    // Processa conteúdo do documento
    if (jsonContent.content && Array.isArray(jsonContent.content)) {
        jsonContent.content.forEach(node => {
            const result = convertNodeToDocx(node);
            if (result) {
                if (Array.isArray(result)) {
                    paragraphs.push(...result);
                } else {
                    paragraphs.push(result);
                }
            }
        });
    }

    const doc = new Document({
        sections: [
            {
                properties: {},
                children: paragraphs,
                numbering: {
                    config: [{
                        reference: 'default-numbering',
                        levels: [
                            {
                                level: 0,
                                format: 'decimal',
                                text: '%1.',
                                alignment: AlignmentType.START,
                            },
                        ],
                    }],
                },
            },
        ],
    });

    const blob = await Packer.toBlob(doc);
    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    const filename = `${safe(title) || 'documento'}-${stamp}.docx`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

// Funções auxiliares para exportar diretamente do documento salvo (sem abrir editor)
async function exportarDocumentoPDFPorId(documentId) {
    try {
        const firestoreSvc = window.firestoreService || firestoreService;
        let documento = null;
        
        if (firestoreSvc && typeof firestoreSvc.get === 'function') {
            documento = await firestoreSvc.get(TIPTAP_DOCUMENTS_COLLECTION, documentId);
        } else {
            const docSnap = await getDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, documentId));
            if (!docSnap.exists()) {
                mostrarModalErro('Documento não encontrado.', 'Erro ao exportar');
                return;
            }
            documento = docSnap.data();
        }
        
        if (!documento) {
            mostrarModalErro('Documento não encontrado.', 'Erro ao exportar');
            return;
        }
        
        const title = documento.titulo || 'Sem Titulo';
        const htmlContent = documento.conteudoHTML || '';
        
        if (!htmlContent) {
            mostrarModalAviso('Documento não possui conteúdo para exportar.', 'Atenção');
            return;
        }
        
        // Usa a função de exportação existente, mas com conteúdo fornecido
        exportarDocumentoPDFComConteudo(title, htmlContent);
    } catch (error) {
        console.error('Erro ao exportar PDF:', error);
        mostrarModalErro('Não foi possível exportar o PDF.', 'Erro ao exportar');
    }
}

async function exportarDocumentoDOCXPorId(documentId) {
    try {
        const firestoreSvc = window.firestoreService || firestoreService;
        let documento = null;
        
        if (firestoreSvc && typeof firestoreSvc.get === 'function') {
            documento = await firestoreSvc.get(TIPTAP_DOCUMENTS_COLLECTION, documentId);
        } else {
            const docSnap = await getDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, documentId));
            if (!docSnap.exists()) {
                mostrarModalErro('Documento não encontrado.', 'Erro ao exportar');
                return;
            }
            documento = docSnap.data();
        }
        
        if (!documento) {
            mostrarModalErro('Documento não encontrado.', 'Erro ao exportar');
            return;
        }
        
        const title = documento.titulo || 'Sem Titulo';
        const jsonContent = documento.conteudoJSON || documento.conteudo || null;
        
        if (!jsonContent) {
            mostrarModalAviso('Documento não possui conteúdo para exportar.', 'Atenção');
            return;
        }
        
        // Usa a função de exportação existente, mas com conteúdo fornecido
        await exportarDocumentoDOCXComConteudo(title, jsonContent);
    } catch (error) {
        console.error('Erro ao exportar DOCX:', error);
        mostrarModalErro('Não foi possível exportar o DOCX.', 'Erro ao exportar');
    }
}

async function exportarDocumentoWikiPorId(documentId) {
    try {
        const firestoreSvc = window.firestoreService || firestoreService;
        let documento = null;
        
        if (firestoreSvc && typeof firestoreSvc.get === 'function') {
            documento = await firestoreSvc.get(TIPTAP_DOCUMENTS_COLLECTION, documentId);
        } else {
            const docSnap = await getDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, documentId));
            if (!docSnap.exists()) {
                mostrarModalErro('Documento não encontrado.', 'Erro ao exportar');
                return;
            }
            documento = docSnap.data();
        }
        
        if (!documento) {
            mostrarModalErro('Documento não encontrado.', 'Erro ao exportar');
            return;
        }
        
        const title = documento.titulo || 'Sem Titulo';
        const jsonContent = documento.conteudoJSON || documento.conteudo || null;
        
        if (!jsonContent) {
            mostrarModalAviso('Documento não possui conteúdo para exportar.', 'Atenção');
            return;
        }
        
        // Usa a função de exportação existente, mas com conteúdo fornecido
        exportarDocumentoAzureWikiComConteudo(title, jsonContent);
    } catch (error) {
        console.error('Erro ao exportar Wiki:', error);
        mostrarModalErro('Não foi possível exportar o Wiki.', 'Erro ao exportar');
    }
}

// Versões das funções de exportação que aceitam conteúdo diretamente
function exportarDocumentoPDFComConteudo(title, htmlContent) {
    const jsPDFNS = window.jspdf;
    if (!jsPDFNS || !jsPDFNS.jsPDF) {
        mostrarModalErro('Biblioteca jsPDF não carregada. Não é possível exportar PDF.', 'Erro ao exportar');
        return;
    }
    
    const doc = new jsPDFNS.jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Configurações do template
    const margin = 72;
    const headerHeight = 100;
    const footerHeight = 50;
    const usableWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - headerHeight - footerHeight - margin;
    let currentPage = 1;
    
    // Cores profissionais
    const primaryColor = [79, 70, 229];
    const secondaryColor = [156, 163, 175];
    const textColor = [31, 41, 55];
    const lightGray = [243, 244, 246];
    
    // Função para desenhar header
    const drawHeader = (pageNum) => {
        doc.setFillColor(...lightGray);
        doc.rect(0, 0, pageWidth, headerHeight, 'F');
        doc.setDrawColor(...primaryColor);
        doc.setLineWidth(2);
        doc.line(margin, headerHeight - 2, pageWidth - margin, headerHeight - 2);
        doc.setTextColor(...primaryColor);
        doc.setFont('Helvetica', 'Bold');
        doc.setFontSize(22);
        doc.text(title, margin, 35);
        const now = new Date();
        const dateStr = now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        doc.setTextColor(...secondaryColor);
        doc.setFont('Helvetica', 'Normal');
        doc.setFontSize(9);
        doc.text(`Gerado em: ${dateStr}`, pageWidth - margin, 35, { align: 'right' });
        doc.setFontSize(10);
        doc.setTextColor(...primaryColor);
        doc.text('Controle QA', margin, 60);
        doc.setTextColor(0, 0, 0);
    };
    
    // Função para desenhar footer
    const drawFooter = (pageNum, total) => {
        const footerY = pageHeight - footerHeight + 20;
        doc.setDrawColor(...secondaryColor);
        doc.setLineWidth(0.5);
        doc.line(margin, footerY - 15, pageWidth - margin, footerY - 15);
        doc.setTextColor(...secondaryColor);
        doc.setFont('Helvetica', 'Normal');
        doc.setFontSize(9);
        doc.text(`Page ${pageNum} of ${total}`, pageWidth / 2, footerY, { align: 'center' });
        doc.text('Sistema de Controle de Cenários de Teste', margin, footerY);
        doc.setTextColor(0, 0, 0);
    };
    
    doc.setProperties({
        title: title,
        subject: 'Documento exportado do Controle QA',
        author: currentUser?.email || 'Usuário',
        creator: 'Controle QA - Sistema de Gestão',
        keywords: 'documento, controle, QA'
    });
    
    let yPosition = margin + headerHeight;
    
    // Função auxiliar para converter HTML simples para PDF (mesma lógica da função original)
    const parseHTMLToPDF = (html) => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        drawHeader(currentPage);
        
        const processNode = (node, yStart) => {
            let y = yStart;
            const nodeType = node.nodeType;
            
            if (nodeType === 1) {
                const tagName = node.tagName.toLowerCase();
                const textContent = node.textContent?.trim() || '';
                
                if (!textContent) return y;
                
                if (y > pageHeight - footerHeight - 40) {
                    drawFooter(currentPage, currentPage);
                    doc.addPage();
                    currentPage++;
                    drawHeader(currentPage);
                    y = margin + headerHeight;
                }
                
                doc.setFont('Helvetica', 'Normal');
                doc.setTextColor(...textColor);
                
                if (tagName === 'h1') {
                    y += 15;
                    doc.setFontSize(20);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 26;
                    doc.setDrawColor(...secondaryColor);
                    doc.setLineWidth(0.5);
                    doc.line(margin, y - 8, pageWidth - margin, y - 8);
                    y += 8;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'h2') {
                    y += 12;
                    doc.setFontSize(18);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 22;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'h3') {
                    y += 10;
                    doc.setFontSize(16);
                    doc.setFont('Helvetica', 'Bold');
                    doc.setTextColor(...primaryColor);
                    const lines = doc.splitTextToSize(textContent, usableWidth);
                    doc.text(lines, margin, y);
                    y += lines.length * 20;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'p') {
                    y += 6;
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Normal');
                    doc.setTextColor(...textColor);
                    const processTextNode = (textNode) => {
                        let currentY = y;
                        let isBold = false;
                        let isItalic = false;
                        let currentText = '';
                        
                        const traverse = (el) => {
                            if (el.nodeType === 3) {
                                currentText += el.textContent;
                            } else if (el.nodeType === 1) {
                                if (el.tagName === 'STRONG' || el.tagName === 'B') {
                                    if (currentText.trim()) {
                                        doc.setFont('Helvetica', isBold ? 'Bold' : (isItalic ? 'Italic' : 'Normal'));
                                        doc.setFontSize(11);
                                        const lines = doc.splitTextToSize(currentText, usableWidth);
                                        doc.text(lines, margin, currentY);
                                        currentY += lines.length * 15;
                                        currentText = '';
                                    }
                                    const wasBold = isBold;
                                    isBold = true;
                                    Array.from(el.childNodes).forEach(traverse);
                                    isBold = wasBold;
                                } else if (el.tagName === 'EM' || el.tagName === 'I') {
                                    if (currentText.trim()) {
                                        doc.setFont('Helvetica', isItalic ? 'Italic' : (isBold ? 'Bold' : 'Normal'));
                                        doc.setFontSize(11);
                                        const lines = doc.splitTextToSize(currentText, usableWidth);
                                        doc.text(lines, margin, currentY);
                                        currentY += lines.length * 15;
                                        currentText = '';
                                    }
                                    const wasItalic = isItalic;
                                    isItalic = true;
                                    Array.from(el.childNodes).forEach(traverse);
                                    isItalic = wasItalic;
                                } else {
                                    Array.from(el.childNodes).forEach(traverse);
                                }
                            }
                        };
                        
                        Array.from(textNode.childNodes).forEach(traverse);
                        if (currentText.trim()) {
                            doc.setFont('Helvetica', (isBold && isItalic) ? 'BoldItalic' : (isBold ? 'Bold' : (isItalic ? 'Italic' : 'Normal')));
                            doc.setFontSize(11);
                            const lines = doc.splitTextToSize(currentText, usableWidth);
                            doc.text(lines, margin, currentY);
                            currentY += lines.length * 15;
                        }
                        
                        return currentY;
                    };
                    
                    y = processTextNode(node);
                    y += 10;
                } else if (tagName === 'ul' || tagName === 'ol') {
                    y += 8;
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Normal');
                    doc.setTextColor(...textColor);
                    const items = node.querySelectorAll('li');
                    items.forEach((item, index) => {
                        if (y > pageHeight - footerHeight - 30) {
                            drawFooter(currentPage, currentPage);
                            doc.addPage();
                            currentPage++;
                            drawHeader(currentPage);
                            y = margin + headerHeight;
                        }
                        const marker = tagName === 'ul' ? '•' : `${index + 1}.`;
                        const itemText = item.textContent.trim();
                        const lines = doc.splitTextToSize(itemText, usableWidth - 25);
                        doc.setTextColor(...primaryColor);
                        doc.text(`${marker}`, margin + 15, y);
                        doc.setTextColor(...textColor);
                        doc.text(lines, margin + 35, y);
                        y += lines.length * 15;
                    });
                    y += 8;
                } else if (tagName === 'blockquote') {
                    y += 10;
                    doc.setDrawColor(...primaryColor);
                    doc.setLineWidth(3);
                    doc.line(margin + 10, y - 12, margin + 10, y + 50);
                    doc.setFillColor(...lightGray);
                    const quoteLines = doc.splitTextToSize(textContent, usableWidth - 35);
                    const quoteHeight = quoteLines.length * 16 + 20;
                    doc.rect(margin + 10, y - 12, usableWidth - 20, quoteHeight, 'F');
                    doc.setFontSize(11);
                    doc.setFont('Helvetica', 'Italic');
                    doc.setTextColor(75, 85, 99);
                    doc.text(quoteLines, margin + 25, y);
                    y += quoteLines.length * 16;
                    y += 10;
                    doc.setTextColor(...textColor);
                } else if (tagName === 'pre' || tagName === 'code') {
                    y += 10;
                    doc.setFillColor(31, 41, 55);
                    const codeLines = doc.splitTextToSize(textContent, usableWidth - 10);
                    const codeHeight = codeLines.length * 13 + 15;
                    doc.rect(margin, y - 12, usableWidth, codeHeight, 'F');
                    doc.setFont('Courier', 'Normal');
                    doc.setFontSize(9);
                    doc.setTextColor(243, 244, 246);
                    const lines = doc.splitTextToSize(textContent, usableWidth - 10);
                    doc.text(lines, margin + 5, y);
                    y += lines.length * 13;
                    y += 10;
                    doc.setTextColor(...textColor);
                    doc.setFont('Helvetica', 'Normal');
                } else {
                    Array.from(node.childNodes).forEach(child => {
                        y = processNode(child, y);
                    });
                }
            } else if (nodeType === 3 && node.textContent.trim()) {
                doc.setFont('Helvetica', 'Normal');
                doc.setFontSize(11);
                doc.setTextColor(...textColor);
                const lines = doc.splitTextToSize(node.textContent.trim(), usableWidth);
                doc.text(lines, margin, y);
                y += lines.length * 15;
            }
            
            return y;
        };
        
        Array.from(tempDiv.childNodes).forEach(child => {
            yPosition = processNode(child, yPosition);
        });
    };
    
    parseHTMLToPDF(htmlContent);
    drawFooter(currentPage, currentPage);
    
    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    doc.save(`${safe(title) || 'documento'}-${stamp}.pdf`);
}

async function exportarDocumentoDOCXComConteudo(title, jsonContent) {
    const docxNS = window.docx;
    if (!docxNS) {
        mostrarModalErro('Biblioteca DOCX não carregada. Não é possível exportar DOCX.', 'Erro ao exportar');
        return;
    }
    const { Document, Packer, Paragraph, HeadingLevel, TextRun, AlignmentType } = docxNS;
    
    // Função para converter nó TipTap para elemento DOCX (mesma lógica da função original)
    const convertNodeToDocx = (node) => {
        if (!node || !node.type) return null;
        
        const type = node.type;
        const content = node.content || [];
        
        const processContent = (nodes) => {
            const children = [];
            nodes.forEach(node => {
                const result = convertNodeToDocx(node);
                if (result) {
                    if (Array.isArray(result)) {
                        children.push(...result);
                    } else {
                        children.push(result);
                    }
                }
            });
            return children;
        };
        
        switch (type) {
            case 'heading':
                const level = node.attrs?.level || 1;
                const headingLevel = level === 1 ? HeadingLevel.HEADING_1 : 
                                   level === 2 ? HeadingLevel.HEADING_2 :
                                   level === 3 ? HeadingLevel.HEADING_3 :
                                   level === 4 ? HeadingLevel.HEADING_4 :
                                   level === 5 ? HeadingLevel.HEADING_5 : HeadingLevel.HEADING_6;
                
                const headingText = processContent(content);
                return new Paragraph({
                    children: headingText.length > 0 ? headingText : [new TextRun('')],
                    heading: headingLevel,
                });
                
            case 'paragraph':
                const paraText = processContent(content);
                return new Paragraph({ children: paraText.length > 0 ? paraText : [new TextRun('')] });
                
            case 'text':
                let text = node.text || '';
                const marks = node.marks || [];
                const textRuns = [];
                
                marks.forEach(mark => {
                    if (mark.type === 'bold') {
                        textRuns.push({ bold: true });
                    } else if (mark.type === 'italic') {
                        textRuns.push({ italics: true });
                    } else if (mark.type === 'code') {
                        textRuns.push({ font: 'Courier New' });
                    }
                });
                
                return new TextRun({
                    text: text,
                    bold: marks.some(m => m.type === 'bold'),
                    italics: marks.some(m => m.type === 'italic'),
                    font: marks.some(m => m.type === 'code') ? 'Courier New' : undefined,
                });
                
            case 'bulletList':
            case 'orderedList':
                const listItems = processContent(content);
                return listItems;
                
            case 'listItem':
                const itemContent = processContent(content);
                return new Paragraph({
                    children: itemContent.length > 0 ? itemContent : [new TextRun('')],
                    bullet: { level: 0 }
                });
                
            case 'blockquote':
                const quoteContent = processContent(content);
                return new Paragraph({
                    children: quoteContent.length > 0 ? quoteContent : [new TextRun('')],
                    indent: { left: 720 }
                });
                
            case 'codeBlock':
                const codeText = processContent(content).map(c => c.text || '').join('');
                return new Paragraph({
                    children: [new TextRun({ text: codeText, font: 'Courier New' })],
                });
                
            case 'hardBreak':
                return new TextRun({ text: '\n', break: 1 });
                
            default:
                return processContent(content);
        }
    };
    
    const paragraphs = [];
    paragraphs.push(new Paragraph({
        children: [new TextRun({ text: title, bold: true, size: 32 })],
        heading: HeadingLevel.HEADING_1,
    }));
    paragraphs.push(new Paragraph({ children: [new TextRun('')] }));
    
    if (jsonContent.content && Array.isArray(jsonContent.content)) {
        jsonContent.content.forEach(node => {
            const result = convertNodeToDocx(node);
            if (result) {
                if (Array.isArray(result)) {
                    paragraphs.push(...result);
                } else {
                    paragraphs.push(result);
                }
            }
        });
    }
    
    const doc = new Document({
        sections: [{
            properties: {},
            children: paragraphs,
            numbering: {
                config: [{
                    reference: 'default-numbering',
                    levels: [{
                        level: 0,
                        format: 'decimal',
                        text: '%1.',
                        alignment: AlignmentType.START,
                    }],
                }],
            },
        }],
    });
    
    const blob = await Packer.toBlob(doc);
    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    const filename = `${safe(title) || 'documento'}-${stamp}.docx`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

function exportarDocumentoAzureWikiComConteudo(title, jsonContent) {
    // Função para converter nó TipTap para Markdown (mesma lógica da função original)
    const convertNodeToMarkdown = (node, level = 0) => {
        if (!node || !node.type) return '';
        
        const type = node.type;
        const content = node.content || [];
        let markdown = '';
        
        const processContent = (nodes) => {
            return nodes.map(node => convertNodeToMarkdown(node, level)).join('');
        };
        
        switch (type) {
            case 'heading':
                const headingLevel = node.attrs?.level || 1;
                const headingText = processContent(content);
                const hashes = '#'.repeat(headingLevel);
                return `${hashes} ${headingText}\n\n`;
                
            case 'paragraph':
                const paraText = processContent(content);
                if (!paraText.trim()) return '\n';
                return `${paraText}\n\n`;
                
            case 'text':
                let text = node.text || '';
                const marks = node.marks || [];
                
                marks.forEach(mark => {
                    if (mark.type === 'code') {
                        text = `\`${text}\``;
                    } else if (mark.type === 'strike') {
                        text = `~~${text}~~`;
                    } else if (mark.type === 'underline') {
                        text = `<u>${text}</u>`;
                    }
                });
                
                marks.forEach(mark => {
                    if (mark.type === 'bold') {
                        text = `**${text}**`;
                    } else if (mark.type === 'italic') {
                        text = `*${text}*`;
                    }
                });
                
                return text;
                
            case 'bulletList':
                const bulletItems = processContent(content);
                return bulletItems;
                
            case 'orderedList':
                const orderedItems = processContent(content);
                return orderedItems;
                
            case 'listItem':
                const itemText = processContent(content);
                const indent = '  '.repeat(level);
                return `${indent}- ${itemText}\n`;
                
            case 'blockquote':
                const quoteText = processContent(content);
                return quoteText.split('\n').map(line => line.trim() ? `> ${line}` : '').join('\n') + '\n\n';
                
            case 'codeBlock':
                const codeText = processContent(content);
                const language = node.attrs?.language || '';
                return `\`\`\`${language}\n${codeText}\n\`\`\`\n\n`;
                
            case 'hardBreak':
                return '\n';
                
            default:
                return processContent(content);
        }
    };
    
    let markdown = `# ${title}\n\n`;
    
    if (jsonContent.content && Array.isArray(jsonContent.content)) {
        jsonContent.content.forEach(node => {
            markdown += convertNodeToMarkdown(node);
        });
    }
    
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const safe = (s) => s.replace(/[^a-z0-9\-\_\s]/gi, '').trim().replace(/\s+/g, '-').toLowerCase();
    const stamp = new Date().toISOString().replace(/[:\.]/g, '-');
    const filename = `${safe(title) || 'documento'}-${stamp}.md`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

// Abre o editor TipTap (para criar ou editar)
async function abrirEditorTipTap(documentId = null) {
    debugLog('abrirEditorTipTap chamado com documentId:', documentId);
    
    if (!currentUser || !currentUser.uid) {
        console.warn('Usuário não autenticado');
        mostrarModalAviso('Você precisa estar autenticado para usar o editor.', 'Autenticação necessária');
        return;
    }

    try {
        // Esconde outras views (garante que todas estão escondidas)
        const app = document.getElementById('view-app');
        const dash = document.getElementById('view-dashboard');
        const editarCenario = document.getElementById('view-editar-cenario');
        const bibliotecaView = document.getElementById('view-biblioteca-documentos');
        
        if (app) {
            app.classList.add('hidden');
            app.style.display = '';
        }
        if (dash) {
            dash.classList.add('hidden');
            dash.style.display = '';
        }
        if (editarCenario) {
            editarCenario.classList.add('hidden');
            editarCenario.style.display = '';
        }
        if (bibliotecaView) {
            debugLog('Escondendo biblioteca de documentos');
            bibliotecaView.classList.add('hidden');
            bibliotecaView.style.display = '';
            bibliotecaView.style.setProperty('display', 'none', 'important');
        }

        // Mostra view do editor
        const editorView = document.getElementById('view-editor-documentos');
        if (!editorView) {
            console.error('View do editor não encontrada');
            mostrarModalErro('Erro ao abrir o editor. A view não foi encontrada.');
            return;
        }
        
        debugLog('Exibindo view do editor');
        editorView.classList.remove('hidden');
        editorView.style.display = '';
        editorView.style.setProperty('display', 'block', 'important');
        
        // Garante que a biblioteca está realmente escondida após mostrar o editor
        if (bibliotecaView) {
            bibliotecaView.classList.add('hidden');
            bibliotecaView.style.setProperty('display', 'none', 'important');
        }

        // Atualiza seletor de pastas
        if (typeof atualizarSeletorPastas === 'function') {
            atualizarSeletorPastas();
        }
    
    // Carrega documento se editando
    if (documentId) {
        try {
            // Usa firestoreService se disponível
            let data = null;
            const firestoreSvc = window.firestoreService || firestoreService;
            
            if (firestoreSvc && typeof firestoreSvc.get === 'function') {
                data = await firestoreSvc.get(TIPTAP_DOCUMENTS_COLLECTION, documentId);
            } else {
                // Fallback: tenta buscar da lista de documentos já carregada
                if (Array.isArray(tiptapDocumentsList)) {
                    const documentoExistente = tiptapDocumentsList.find(d => d && d.id === documentId);
                    if (documentoExistente) {
                        data = documentoExistente;
                    }
                }
            }
            
            if (data) {
                initializeTipTapEditor(documentId, data.titulo || 'Sem Título', data.conteudoHTML || data.conteudoJSON);
                // Define pastaId no seletor
                const pastaSelect = document.getElementById('document-pasta-select');
                if (pastaSelect) {
                    pastaSelect.value = data.pastaId || 'root';
                }
            } else {
                initializeTipTapEditor();
            }
        } catch (error) {
            console.error('Erro ao carregar documento:', error);
            initializeTipTapEditor();
        }
    } else {
        debugLog('Inicializando novo documento');
        initializeTipTapEditor();
        // Novo documento - usa pasta atual da biblioteca
        const pastaSelect = document.getElementById('document-pasta-select');
        if (pastaSelect && pastaAtualId) {
            pastaSelect.value = pastaAtualId;
        }
    }
    } catch (error) {
        console.error('Erro ao abrir editor TipTap:', error);
        mostrarModalErro('Erro ao abrir o editor. Tente novamente.');
    }
}

// Fecha o editor TipTap
function fecharEditorTipTap(voltarParaBiblioteca = true) {
    const editorView = document.getElementById('view-editor-documentos');
    if (editorView) {
        editorView.classList.add('hidden');
        editorView.style.display = '';
    }
    
    if (tiptapEditor) {
        tiptapEditor.destroy();
        tiptapEditor = null;
    }
    tiptapDocumentId = null;
    
    // Retorna para a biblioteca apenas se solicitado
    if (voltarParaBiblioteca) {
        abrirBibliotecaDocumentos();
    }
}

// Substitui a implementação antiga pela do módulo UI
// Wrapper para garantir que variáveis globais estão disponíveis para o módulo
const mostrarView = (view) => {
    // Garante que variáveis globais estão disponíveis no window para o módulo
    window.currentUser = currentUser;
    window.appState = appState;
    window.estado = estado;
    window.renderizarSprintsDashboard = renderizarSprintsDashboard;
    window.renderizarDashboard = renderizarDashboard;
    window.abrirEditorTipTap = abrirEditorTipTap;
    window.abrirBibliotecaDocumentos = abrirBibliotecaDocumentos;
    
    // Chama a função do módulo
    mostrarViewModule(view);
};

// Expõe globalmente para compatibilidade
window.mostrarView = mostrarView;
window.showToast = showToast;

// ===============================
// Biblioteca de Documentos (TipTap)
// ===============================
// Usa firestoreService se disponível, senão usa implementação legada
function subscribeToTipTapDocuments() {
    if (unsubscribeTipTapDocuments) {
        unsubscribeTipTapDocuments();
        unsubscribeTipTapDocuments = null;
    }
    if (!currentUser || !currentUser.uid) {
        tiptapDocumentsList = [];
        renderizarBibliotecaDocumentos();
        return;
    }
    
    // Callback para processar documentos
    const processDocuments = (docs) => {
        // Filtra documentos por permissões (owner ou compartilhado, ou sem ownerId ainda)
        tiptapDocumentsList = docs.filter(d => {
            const ownerId = d.ownerId;
            const sharedWithIds = d.sharedWithIds || [];
            // Inclui documentos sem ownerId (durante migração) ou que o usuário tem acesso
            return !ownerId || ownerId === currentUser.uid || sharedWithIds.includes(currentUser.uid);
        });
        renderizarBibliotecaDocumentos();
    };
    
    // Error callback
    const handleError = (err) => {
        // Ignora erros de permissão (esperados quando não autenticado ou sem permissão)
        if (err && (
            err.code === 'permission-denied' || 
            err.code === 'PERMISSION_DENIED' ||
            err.message?.includes('permission_denied') ||
            err.message?.includes('permission-denied') ||
            err.message?.includes('Missing or insufficient permissions')
        )) {
            // Erro de permissão - não logar, apenas limpar lista
            tiptapDocumentsList = [];
            renderizarBibliotecaDocumentos();
            return;
        }
        // Log apenas erros inesperados
        console.error('Erro no listener da biblioteca:', err);
    };
    
    // Usa firestoreService se disponível
    if (firestoreService && firestoreService.subscribe) {
        unsubscribeTipTapDocuments = firestoreService.subscribe(
            TIPTAP_DOCUMENTS_COLLECTION,
            processDocuments,
            handleError
        );
    } else {
        // Fallback para implementação legada
        const q = query(collection(db, TIPTAP_DOCUMENTS_COLLECTION));
        unsubscribeTipTapDocuments = onSnapshot(q, (snapshot) => {
            const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            processDocuments(docs);
        }, handleError);
    }
}

// Listener para pastas TipTap
// Usa firestoreService se disponível, senão usa implementação legada
function subscribeToTipTapFolders() {
    if (unsubscribeTipTapFolders) {
        unsubscribeTipTapFolders();
        unsubscribeTipTapFolders = null;
    }
    if (!currentUser || !currentUser.uid) {
        tiptapFoldersList = [];
        return;
    }
    
    // Callback para processar pastas
    const processFolders = (folders) => {
        // Filtra pastas por permissões (owner ou compartilhado, ou sem ownerId ainda)
        tiptapFoldersList = folders.filter(f => {
            const ownerId = f.ownerId;
            const sharedWithIds = f.sharedWithIds || [];
            // Inclui pastas sem ownerId (durante migração) ou que o usuário tem acesso
            return !ownerId || ownerId === currentUser.uid || sharedWithIds.includes(currentUser.uid);
        });
        // Atualizar seletor de pastas se existir
        atualizarSeletorPastas();
        // Atualizar renderização da biblioteca se estiver aberta
        const bibliotecaView = document.getElementById('view-biblioteca-documentos');
        if (bibliotecaView && !bibliotecaView.classList.contains('hidden')) {
            renderizarBibliotecaDocumentos();
        }
    };
    
    // Error callback
    const handleError = (err) => {
        // Ignora erros de permissão (esperados quando não autenticado ou sem permissão)
        if (err && (
            err.code === 'permission-denied' || 
            err.code === 'PERMISSION_DENIED' ||
            err.message?.includes('permission_denied') ||
            err.message?.includes('permission-denied') ||
            err.message?.includes('Missing or insufficient permissions')
        )) {
            // Erro de permissão - não logar, apenas limpar lista
            tiptapFoldersList = [];
            return;
        }
        // Log apenas erros inesperados
        console.error('Erro no listener de pastas:', err);
    };
    
    // Usa firestoreService se disponível
    if (firestoreService && firestoreService.subscribe) {
        unsubscribeTipTapFolders = firestoreService.subscribe(
            TIPTAP_FOLDERS_COLLECTION,
            processFolders,
            handleError
        );
    } else {
        // Fallback para implementação legada
        const q = query(collection(db, TIPTAP_FOLDERS_COLLECTION));
        unsubscribeTipTapFolders = onSnapshot(q, (snapshot) => {
            const folders = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            processFolders(folders);
        }, handleError);
    }
}

// Listener para bibliotecas
// Usa firestoreService se disponível, senão usa implementação legada
function subscribeToBibliotecas() {
    if (unsubscribeBibliotecas) {
        unsubscribeBibliotecas();
        unsubscribeBibliotecas = null;
    }
    if (!currentUser || !currentUser.uid) {
        bibliotecas = [];
        return;
    }
    
    // Callback para processar bibliotecas
    const processBibliotecas = (bibs) => {
        // Filtra bibliotecas por permissões (owner ou compartilhado)
        bibliotecas = bibs.filter(b => {
            const ownerId = b.ownerId;
            const sharedWithIds = b.sharedWithIds || [];
            return ownerId === currentUser.uid || sharedWithIds.includes(currentUser.uid);
        });
        
        // Atualiza renderização se o modal de gerenciar biblioteca estiver aberto
        const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
        if (modalGerenciar && !modalGerenciar.classList.contains('hidden') && bibliotecaEditandoId) {
            renderizarDocumentosBiblioteca(bibliotecaEditandoId);
        }
    };
    
    // Error callback
    const handleError = (err) => {
        // Ignora erros de permissão (esperados quando não autenticado ou sem permissão)
        if (err && (
            err.code === 'permission-denied' || 
            err.code === 'PERMISSION_DENIED' ||
            err.message?.includes('permission_denied') ||
            err.message?.includes('permission-denied') ||
            err.message?.includes('Missing or insufficient permissions')
        )) {
            // Erro de permissão - não logar, apenas limpar lista
            bibliotecas = [];
            return;
        }
        // Log apenas erros inesperados
        console.error('Erro no listener de bibliotecas:', err);
    };
    
    // Usa firestoreService se disponível
    if (firestoreService && firestoreService.subscribe) {
        unsubscribeBibliotecas = firestoreService.subscribe(
            BIBLIOTECAS_COLLECTION,
            processBibliotecas,
            handleError
        );
    } else {
        // Fallback para implementação legada
        const q = query(collection(db, BIBLIOTECAS_COLLECTION));
        unsubscribeBibliotecas = onSnapshot(q, (snapshot) => {
            const bibs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            processBibliotecas(bibs);
        }, handleError);
    }
}

// Listener para documentos de uma biblioteca específica
function subscribeToDocumentosBiblioteca(bibliotecaId) {
    // Remove listener anterior se existir
    if (unsubscribeDocumentosBiblioteca) {
        unsubscribeDocumentosBiblioteca();
        unsubscribeDocumentosBiblioteca = null;
    }
    
    if (!bibliotecaId) return;
    
    const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
    if (!biblioteca || !biblioteca.documentos || biblioteca.documentos.length === 0) {
        const lista = document.getElementById('biblioteca-lista-documentos');
        if (lista) {
            lista.innerHTML = '<p class="text-gray-500 text-center py-4">Nenhum documento nesta biblioteca.</p>';
        }
        return;
    }
    
    const documentosIds = biblioteca.documentos;
    
    // Cria query para buscar apenas os documentos desta biblioteca
    // Como não podemos fazer query com "in" para muitos IDs, vamos usar múltiplos listeners
    // ou criar um listener para todos os documentos e filtrar
    const processDocumentos = (docs) => {
        // Filtra apenas os documentos que estão na biblioteca
        const documentosBiblioteca = docs.filter(doc => documentosIds.includes(doc.id));
        renderizarListaDocumentosBiblioteca(documentosBiblioteca);
    };
    
    const handleError = (err) => {
        console.error('Erro no listener de documentos da biblioteca:', err);
    };
    
    // Usa firestoreService se disponível
    if (firestoreService && firestoreService.subscribe) {
        // Cria subscription para todos os documentos e filtra no callback
        unsubscribeDocumentosBiblioteca = firestoreService.subscribe(
            DOCUMENTS_COLLECTION,
            processDocumentos,
            handleError
        );
    } else {
        // Fallback: cria listener para todos os documentos e filtra
        const q = query(collection(db, DOCUMENTS_COLLECTION));
        unsubscribeDocumentosBiblioteca = onSnapshot(q, (snapshot) => {
            const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            processDocumentos(docs);
        }, handleError);
    }
}

// Função auxiliar para renderizar lista de documentos da biblioteca
function renderizarListaDocumentosBiblioteca(documentosEncontrados) {
    const lista = document.getElementById('biblioteca-lista-documentos');
    if (!lista) return;
    
    if (documentosEncontrados.length === 0) {
        lista.innerHTML = '<p class="text-gray-500 text-center py-4">Nenhum documento encontrado.</p>';
        return;
    }
    
    lista.innerHTML = '';
    documentosEncontrados.forEach(doc => {
        const item = document.createElement('div');
        item.className = 'bg-gray-50 border border-gray-200 rounded-lg p-4';
        item.innerHTML = `
            <div class="flex justify-between items-start">
                <div class="flex-1">
                    <h5 class="font-medium text-gray-800 mb-1">${escapeHtml(doc.titulo || 'Sem título')}</h5>
                    <p class="text-xs text-gray-500">Atualizado em: ${doc.atualizadoEm ? (doc.atualizadoEm.toDate ? new Date(doc.atualizadoEm.toDate()).toLocaleDateString('pt-BR') : new Date(doc.atualizadoEm).toLocaleDateString('pt-BR')) : 'N/A'}</p>
                </div>
                <div class="flex space-x-2 ml-4">
                    <button class="btn-exportar-doc-biblioteca p-2 text-green-600 hover:bg-green-50 rounded-lg transition" data-id="${doc.id}" title="Exportar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                    </button>
                    <button class="btn-editar-doc-biblioteca p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition" data-id="${doc.id}" title="Editar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                    </button>
                    <button class="btn-remover-doc-biblioteca p-2 text-red-600 hover:bg-red-50 rounded-lg transition" data-id="${doc.id}" title="Remover da Biblioteca">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                </div>
            </div>
        `;
        
        item.querySelector('.btn-exportar-doc-biblioteca').addEventListener('click', () => mostrarOpcoesExportacao(doc.id, doc.titulo, 'biblioteca'));
        item.querySelector('.btn-editar-doc-biblioteca').addEventListener('click', () => {
            abrirModalDocumentoBiblioteca(doc.id, bibliotecaEditandoId);
        });
        item.querySelector('.btn-remover-doc-biblioteca').addEventListener('click', () => removerDocumentoDaBiblioteca(doc.id, bibliotecaEditandoId));
        lista.appendChild(item);
    });
}

// Usa firestoreService se disponível, senão usa implementação legada
async function excluirTipTapDocumento(documentId) {
    if (!documentId) return;
    if (!confirm('Tem certeza que deseja excluir este documento?')) return;
    try {
        // Usa firestoreService se disponível
        if (firestoreService && firestoreService.delete) {
            await firestoreService.delete(TIPTAP_DOCUMENTS_COLLECTION, documentId);
        } else {
            // Fallback para implementação legada
            await deleteDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, documentId));
        }
    } catch (e) {
        console.error('Erro ao excluir documento:', e);
        mostrarModalErro('Erro ao excluir documento.');
    }
}

function abrirBibliotecaDocumentos() {
    // Verifica se o editor está aberto - se estiver, não abre a biblioteca
    const editorView = document.getElementById('view-editor-documentos');
    if (editorView && !editorView.classList.contains('hidden')) {
        debugLog('Editor está aberto, não abrindo biblioteca');
        return;
    }
    
    const app = document.getElementById('view-app');
    const dash = document.getElementById('view-dashboard');
    const editarCenario = document.getElementById('view-editar-cenario');
    const bibliotecaView = document.getElementById('view-biblioteca-documentos');
    
    if (!bibliotecaView) {
        console.error('View biblioteca-documentos não encontrada!');
        return;
    }
    
    // Esconde todas as outras views primeiro
    if (app) {
        app.classList.add('hidden');
        app.style.display = '';
    }
    if (dash) {
        dash.classList.add('hidden');
        dash.style.display = '';
    }
    if (editarCenario) {
        editarCenario.classList.add('hidden');
        editarCenario.style.display = '';
    }
    if (editorView) {
        editorView.classList.add('hidden');
        editorView.style.display = '';
        editorView.style.setProperty('display', 'none', 'important');
    }
    
    // Garante que a view da biblioteca está visível
    bibliotecaView.classList.remove('hidden');
    bibliotecaView.style.display = '';
    bibliotecaView.style.setProperty('display', 'block', 'important');

    if (!unsubscribeTipTapDocuments) {
        subscribeToTipTapDocuments();
    } else {
        renderizarBibliotecaDocumentos();
    }
    if (!unsubscribeTipTapFolders) {
        subscribeToTipTapFolders();
    }
    if (!unsubscribeBibliotecas) {
        subscribeToBibliotecas();
    }
    // Reset para pasta raiz ao abrir
    pastaAtualId = null;
    renderizarBreadcrumb();
}

// ===============================
// Funções CRUD de Pastas
// ===============================

// Usa firestoreService se disponível, senão usa implementação legada
async function criarPasta(nome, pastaIdPai = null) {
    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso('Você precisa estar autenticado para criar pastas.', 'Autenticação necessária');
        return;
    }
    if (!nome || !nome.trim()) {
        mostrarModalAviso('Nome da pasta é obrigatório.', 'Campo obrigatório');
        return;
    }
    try {
        const dadosPasta = {
            nome: nome.trim(),
            pastaId: pastaIdPai,
            criadoPor: currentUser.uid,
            ownerId: currentUser.uid,
            sharedWith: {},
            sharedWithIds: [],
                criadoEm: new Date().toISOString(),
                atualizadoEm: new Date().toISOString()
        };
        
        // Usa firestoreService se disponível
        if (firestoreService && firestoreService.add) {
            await firestoreService.add(TIPTAP_FOLDERS_COLLECTION, dadosPasta);
        } else {
            // Fallback para implementação legada
            await addDoc(collection(db, TIPTAP_FOLDERS_COLLECTION), dadosPasta);
        }
        mostrarModalSucesso(`Pasta "${nome}" criada com sucesso!`);
    } catch (error) {
        console.error('Erro ao criar pasta:', error);
        mostrarModalErro('Erro ao criar pasta. Tente novamente.');
    }
}

// Usa firestoreService se disponível, senão usa implementação legada
async function excluirPasta(pastaId) {
    if (!pastaId) return;
    if (!confirm('Tem certeza que deseja excluir esta pasta? Os documentos dentro dela serão movidos para a raiz.')) return;
    try {
        // Move documentos filhos para a raiz
        const docsNaPasta = tiptapDocumentsList.filter(d => d.pastaId === pastaId);
        for (const docItem of docsNaPasta) {
            // Usa firestoreService se disponível
            if (firestoreService && firestoreService.update) {
                await firestoreService.update(TIPTAP_DOCUMENTS_COLLECTION, docItem.id, {
                    pastaId: null
                });
            } else {
                // Fallback para implementação legada
                await updateDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, docItem.id), {
                    pastaId: null
                });
            }
        }
        // Exclui a pasta
        if (firestoreService && firestoreService.delete) {
            await firestoreService.delete(TIPTAP_FOLDERS_COLLECTION, pastaId);
        } else {
            // Fallback para implementação legada
            await deleteDoc(doc(db, TIPTAP_FOLDERS_COLLECTION, pastaId));
        }
        mostrarModalSucesso('Pasta excluída com sucesso!');
    } catch (error) {
        console.error('Erro ao excluir pasta:', error);
        mostrarModalErro('Erro ao excluir pasta.');
    }
}

// Usa firestoreService se disponível, senão usa implementação legada
async function renomearPasta(pastaId, novoNome, mostrarSucesso = true) {
    if (!pastaId || !novoNome || !novoNome.trim()) {
        mostrarModalAviso('Nome inválido.', 'Validação');
        return;
    }
    try {
        // Usa firestoreService se disponível
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(TIPTAP_FOLDERS_COLLECTION, pastaId, {
                nome: novoNome.trim(),
                atualizadoEm: new Date().toISOString()
            });
        } else {
            // Fallback para implementação legada
            await updateDoc(doc(db, TIPTAP_FOLDERS_COLLECTION, pastaId), {
                nome: novoNome.trim(),
                atualizadoEm: new Date().toISOString()
            });
        }
        if (mostrarSucesso) {
            mostrarModalSucesso('Pasta renomeada com sucesso!');
        }
    } catch (error) {
        console.error('Erro ao renomear pasta:', error);
        mostrarModalErro('Erro ao renomear pasta.');
        throw error; // Propaga erro para tratamento no modal
    }
}

// Usa firestoreService se disponível, senão usa implementação legada
async function moverDocumentoParaPasta(documentId, pastaId) {
    if (!documentId) return;
    try {
        const pastaIdValue = pastaId === 'root' ? null : pastaId;
        
        // Usa firestoreService se disponível
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(TIPTAP_DOCUMENTS_COLLECTION, documentId, {
                pastaId: pastaIdValue
            });
            return;
        }
        
        // Fallback para implementação legada
        await updateDoc(doc(db, TIPTAP_DOCUMENTS_COLLECTION, documentId), {
            pastaId: pastaIdValue,
            atualizadoEm: new Date().toISOString()
        });
        mostrarModalSucesso('Documento movido com sucesso!');
    } catch (error) {
        console.error('Erro ao mover documento:', error);
        mostrarModalErro('Erro ao mover documento.');
    }
}

function atualizarSeletorPastas() {
    const selectors = ['pasta-pai', 'document-pasta-select', 'documento-pasta-select'];
    selectors.forEach(selId => {
        const selector = document.getElementById(selId);
        if (!selector) return;
        const currentValue = selector.value;
        selector.innerHTML = '<option value="root">Raiz</option>';
        tiptapFoldersList.forEach(p => {
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = p.nome;
            selector.appendChild(option);
        });
        if (currentValue && Array.from(selector.options).some(o => o.value === currentValue)) {
            selector.value = currentValue;
        }
    });
}

function renderizarBreadcrumb() {
    const breadcrumb = document.getElementById('biblioteca-breadcrumb');
    if (!breadcrumb) return;
    breadcrumb.innerHTML = '';
    
    const breadcrumbItems = [];
    breadcrumbItems.push({ id: 'root', nome: 'Raiz' });
    
    if (pastaAtualId) {
        const pasta = tiptapFoldersList.find(p => p.id === pastaAtualId);
        if (pasta) {
            breadcrumbItems.push({ id: pasta.id, nome: pasta.nome });
        }
    }
    
    breadcrumbItems.forEach((item, index) => {
        const btn = document.createElement('button');
        const isLast = index === breadcrumbItems.length - 1;
        
        if (item.id === 'root') {
            // Botão Raiz com estilo moderno
            btn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all hover:scale-105';
            if (isLast) {
                btn.style.background = 'rgba(46, 170, 220, 0.25)';
                btn.style.opacity = '1';
                btn.style.color = 'var(--color-action-primary)';
            } else {
                btn.style.background = 'var(--color-bg-hover)';
                btn.style.color = 'var(--color-text-secondary)';
            }
            btn.setAttribute('onmouseover', isLast ? '' : "this.style.background='var(--color-action-primary)'; this.style.opacity='0.15'; this.style.color='var(--color-action-primary)';");
            btn.setAttribute('onmouseout', isLast ? '' : "this.style.background='var(--color-bg-hover)'; this.style.color='var(--color-text-secondary)';");
            btn.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
                </svg>
                <span>${item.nome}</span>
            `;
        } else {
            btn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all hover:scale-105';
            if (isLast) {
                btn.style.background = 'var(--color-bg-hover)';
                btn.style.color = 'var(--color-text)';
            } else {
                btn.style.background = 'transparent';
                btn.style.color = 'var(--color-text-secondary)';
            }
            btn.setAttribute('onmouseover', isLast ? '' : "this.style.background='var(--color-bg-hover)'; this.style.color='var(--color-text)';");
            btn.setAttribute('onmouseout', isLast ? '' : "this.style.background='transparent'; this.style.color='var(--color-text-secondary)';");
            btn.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
                </svg>
                <span>${escapeHtml(item.nome)}</span>
            `;
        }
        
        btn.dataset.pastaId = item.id === 'root' ? 'root' : item.id;
        
        if (index < breadcrumbItems.length - 1) {
            const separator = document.createElement('span');
            separator.className = 'mx-1 flex items-center';
            separator.style.color = 'var(--color-text-tertiary)';
            separator.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                </svg>
            `;
            breadcrumb.appendChild(btn);
            breadcrumb.appendChild(separator);
        } else {
            breadcrumb.appendChild(btn);
        }
        
        btn.addEventListener('click', () => {
            pastaAtualId = item.id === 'root' ? null : item.id;
            renderizarBibliotecaDocumentos();
            renderizarBreadcrumb();
        });
    });
}

function renderizarBibliotecaDocumentos() {
    const lista = document.getElementById('biblioteca-lista');
    if (!lista) {
        console.warn('Elemento biblioteca-lista não encontrado!');
        return;
    }
    const buscaHeader = document.getElementById('biblioteca-busca');
    const buscaBreadcrumb = document.getElementById('biblioteca-busca-breadcrumb');
    const termo = ((buscaHeader?.value || buscaBreadcrumb?.value) || '').toLowerCase();
    
    // Filtra documentos pela pasta atual
    let docs = tiptapDocumentsList.filter(d => {
        const pastaIdDoc = d.pastaId || null;
        const pastaIdAtual = pastaAtualId || null;
        return pastaIdDoc === pastaIdAtual;
    });
    
    // Filtra por termo de busca (apenas documentos, não pastas)
    if (termo) {
        docs = docs.filter(d => (d.titulo || '').toLowerCase().includes(termo));
    }
    
    docs.sort((a, b) => (b.atualizadoEm?.seconds || 0) - (a.atualizadoEm?.seconds || 0));
    
    // Filtra pastas na pasta atual (pastas não são afetadas pela busca)
    const pastas = tiptapFoldersList.filter(p => {
        const pastaIdPai = p.pastaId || null;
        const pastaIdAtual = pastaAtualId || null;
        return pastaIdPai === pastaIdAtual;
    });
    
    // Atualiza estatísticas
    const totalDocs = document.getElementById('biblioteca-total-docs');
    const totalPastas = document.getElementById('biblioteca-total-pastas');
    if (totalDocs) {
        totalDocs.textContent = tiptapDocumentsList.length;
    }
    if (totalPastas) {
        totalPastas.textContent = tiptapFoldersList.length;
    }
    
    // Limpa a lista
    lista.innerHTML = '';
    
    // Verifica se há itens para exibir
    if (docs.length === 0 && pastas.length === 0) {
        lista.innerHTML = `
            <div class="col-span-full text-center py-16">
                <div class="w-24 h-24 mx-auto mb-4 rounded-full flex items-center justify-center" style="background: var(--color-bg-secondary);">
                    <svg class="w-12 h-12" style="color: var(--color-text-tertiary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                </div>
                <h3 class="text-lg font-semibold mb-2" style="color: var(--color-text);">Nenhum item encontrado</h3>
                <p class="text-sm" style="color: var(--color-text-tertiary);">${termo ? 'Tente buscar com outros termos' : 'Crie um novo documento ou pasta para começar'}</p>
            </div>
        `;
        return;
    }
    
    // Configura zona de drop para raiz (apenas quando não estiver na raiz)
    const dropzoneRaiz = document.getElementById('biblioteca-dropzone-raiz');
    if (dropzoneRaiz) {
        // Remove listeners anteriores para evitar duplicação
        const newDropzoneRaiz = dropzoneRaiz.cloneNode(true);
        dropzoneRaiz.parentNode.replaceChild(newDropzoneRaiz, dropzoneRaiz);
        
        if (pastaAtualId) {
            newDropzoneRaiz.classList.remove('hidden');
            
            // Adiciona event listeners para drag and drop na zona de raiz
            newDropzoneRaiz.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.stopPropagation();
            if (e.dataTransfer.types.includes('application/document-id')) {
                newDropzoneRaiz.style.boxShadow = 'var(--color-action-primary) 0px 0px 0px 2px';
                newDropzoneRaiz.style.opacity = '0.4';
                newDropzoneRaiz.style.borderColor = 'var(--color-action-primary)';
            }
            });
            
            newDropzoneRaiz.addEventListener('dragenter', (e) => {
                e.preventDefault();
                e.stopPropagation();
            if (e.dataTransfer.types.includes('application/document-id')) {
                newDropzoneRaiz.style.boxShadow = 'var(--color-action-primary) 0px 0px 0px 2px';
                newDropzoneRaiz.style.opacity = '0.4';
                newDropzoneRaiz.style.borderColor = 'var(--color-action-primary)';
            }
            });
            
            newDropzoneRaiz.addEventListener('dragleave', (e) => {
                e.preventDefault();
                e.stopPropagation();
                newDropzoneRaiz.style.boxShadow = '';
                newDropzoneRaiz.style.borderColor = '';
            });
            
            newDropzoneRaiz.addEventListener('drop', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                newDropzoneRaiz.style.boxShadow = '';
                newDropzoneRaiz.style.borderColor = '';
                
                const documentId = e.dataTransfer.getData('application/document-id');
                if (!documentId) return;
                
                // Verifica se o documento não está já na raiz
                const doc = tiptapDocumentsList.find(d => d.id === documentId);
                if (doc && !doc.pastaId) {
                    return; // Já está na raiz
                }
                
                // Move o documento para a raiz
                try {
                    await moverDocumentoParaPasta(documentId, 'root');
                } catch (error) {
                    console.error('Erro ao mover documento para raiz:', error);
                    mostrarModalErro('Erro ao mover documento para a raiz.');
                }
            });
        } else {
            newDropzoneRaiz.classList.add('hidden');
        }
    }
    
    // Renderiza pastas primeiro
    pastas.forEach(p => {
        // Conta documentos dentro desta pasta
        const docsNaPasta = tiptapDocumentsList.filter(d => d.pastaId === p.id).length;
        
        // Data de criação
        const criado = p.criadoEm?.toDate ? p.criadoEm.toDate() : (p.criadoEm || null);
        const criadoStr = criado ? new Date(criado).toLocaleDateString('pt-BR') : '';
        
        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl border cursor-pointer transition-all hover:shadow-lg group h-full flex flex-col';
        card.style.backgroundColor = 'var(--color-bg-secondary)';
        card.style.borderColor = 'var(--color-border)';
        card.style.boxShadow = 'rgba(15, 15, 15, 0.05) 0px 1px 3px';
        card.setAttribute('onmouseover', "this.style.boxShadow='rgba(102, 126, 234, 0.2) 0px 4px 12px'; this.style.borderColor='rgba(102, 126, 234, 0.3)'");
        card.setAttribute('onmouseout', "this.style.boxShadow='rgba(15, 15, 15, 0.05) 0px 1px 3px'; this.style.borderColor='rgba(55, 53, 47, 0.09)'");
        card.setAttribute('data-pasta-id', p.id);
        card.setAttribute('data-pasta-dropzone', 'true');
        card.innerHTML = `
            <div class="p-5 flex flex-col h-full">
                <div class="flex items-start gap-4 mb-4 flex-1">
                    <div class="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110" style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(46, 170, 220, 0.15) 100%);">
                        <svg class="w-7 h-7" style="color: rgb(102, 126, 234);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-base font-semibold mb-1.5 line-clamp-2" style="color: var(--color-text);">${escapeHtml(p.nome)}</h3>
                        <div class="flex flex-col gap-1 text-xs" style="color: var(--color-text-tertiary);">
                            <span class="flex items-center gap-1">
                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                                </svg>
                                ${docsNaPasta} documento${docsNaPasta !== 1 ? 's' : ''}
                            </span>
                            ${criadoStr ? `<span>${criadoStr}</span>` : ''}
                        </div>
                    </div>
                </div>
                <div class="flex items-center gap-2 pt-3 mt-auto" style="border-top: 1px solid var(--color-border);">
                    <button class="flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all hover:opacity-90" style="background: linear-gradient(135deg, rgb(102, 126, 234) 0%, rgb(46, 170, 220) 100%); color: white;" data-action="abrir-pasta" data-id="${p.id}">
                        Abrir
                    </button>
                    <button class="p-2 rounded-lg transition-all hover:bg-opacity-20" style="background: var(--color-bg-secondary); color: rgb(55, 53, 47);" data-action="renomear-pasta" data-id="${p.id}" title="Renomear pasta" onmouseover="this.style.background='rgba(55, 53, 47, 0.12)'" onmouseout="this.style.background='rgba(55, 53, 47, 0.08)'">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    <button class="p-2 rounded-lg transition-all hover:bg-opacity-20" style="background: rgba(235, 87, 87, 0.1); color: rgb(235, 87, 87);" data-action="excluir-pasta" data-id="${p.id}" title="Excluir pasta" onmouseover="this.style.background='rgba(235, 87, 87, 0.15)'" onmouseout="this.style.background='rgba(235, 87, 87, 0.1)'">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
            </div>
        `;
        card.querySelector('[data-action="abrir-pasta"]').addEventListener('click', (e) => {
            e.stopPropagation();
            pastaAtualId = p.id;
            renderizarBibliotecaDocumentos();
            renderizarBreadcrumb();
        });
        card.querySelector('[data-action="renomear-pasta"]').addEventListener('click', (e) => {
            e.stopPropagation();
            abrirModalEditarTituloPasta(p.id);
        });
        
        // Listener no título da pasta (clique para editar)
        const nomePastaEl = card.querySelector('h3');
        if (nomePastaEl) {
            nomePastaEl.style.cursor = 'pointer';
            nomePastaEl.addEventListener('click', (e) => {
                e.stopPropagation();
                abrirModalEditarTituloPasta(p.id);
            });
        }
        card.querySelector('[data-action="excluir-pasta"]').addEventListener('click', (e) => {
            e.stopPropagation();
            excluirPasta(p.id);
        });
        
        // Event listeners para drag and drop
        card.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer.types.includes('application/document-id')) {
                card.style.boxShadow = 'rgba(46, 170, 220, 0.4) 0px 0px 0px 2px';
            }
        });
        
        card.addEventListener('dragenter', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer.types.includes('application/document-id')) {
                card.style.boxShadow = 'rgba(46, 170, 220, 0.4) 0px 0px 0px 2px';
            }
        });
        
        card.addEventListener('dragleave', (e) => {
            e.preventDefault();
            e.stopPropagation();
            card.style.boxShadow = '';
        });
        
        card.addEventListener('drop', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            card.style.boxShadow = '';
            
            const documentId = e.dataTransfer.getData('application/document-id');
            if (!documentId) return;
            
            // Verifica se o documento não está já nesta pasta
            const doc = tiptapDocumentsList.find(d => d.id === documentId);
            if (doc && doc.pastaId === p.id) {
                return; // Já está na pasta
            }
            
            // Move o documento para esta pasta
            try {
                await moverDocumentoParaPasta(documentId, p.id);
            } catch (error) {
                console.error('Erro ao mover documento:', error);
            }
        });
        
        lista.appendChild(card);
    });
    
    // Renderiza documentos
    docs.forEach(d => {
        const atualizado = d.atualizadoEm?.toDate ? d.atualizadoEm.toDate() : (d.atualizadoEm || null);
        const atualizadoStr = atualizado ? new Date(atualizado).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
        const atualizadoTime = atualizado ? new Date(atualizado).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
        
        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl border cursor-move transition-all hover:shadow-lg group h-full flex flex-col';
        card.style.backgroundColor = 'rgba(17, 24, 39, 1)';
        card.style.borderColor = 'var(--color-border)';
        card.style.boxShadow = 'rgba(15, 15, 15, 0.05) 0px 1px 3px';
        card.setAttribute('onmouseover', "this.style.boxShadow='rgba(46, 170, 220, 0.2) 0px 4px 12px'; this.style.borderColor='rgba(46, 170, 220, 0.3)'");
        card.setAttribute('onmouseout', "this.style.boxShadow='rgba(15, 15, 15, 0.05) 0px 1px 3px'; this.style.borderColor='rgba(55, 53, 47, 0.09)'");
        card.setAttribute('draggable', 'true');
        card.setAttribute('data-document-id', d.id);
        card.innerHTML = `
            <div class="p-5 flex flex-col h-full">
                <div class="flex items-start gap-4 mb-4 flex-1">
                    <div class="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110" style="background: linear-gradient(135deg, rgba(46, 170, 220, 0.15) 0%, rgba(102, 126, 234, 0.15) 100%);">
                        <svg class="w-7 h-7" style="color: var(--color-action-primary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-base font-semibold mb-2 line-clamp-2" style="color: var(--color-bg); word-wrap: break-word; overflow-wrap: break-word;">${escapeHtml(d.titulo || 'Sem Título')}</h3>
                        ${atualizadoStr ? `
                            <div class="flex items-center gap-2 text-xs" style="color: rgba(55, 53, 47, 0.5);">
                                <svg class="w-3.5 h-3.5" style="color: rgba(0, 0, 0, 1);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" style="color: rgba(79, 70, 229, 1);" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                </svg>
                                <span style="color: var(--color-bg-secondary);">${atualizadoStr} às ${atualizadoTime}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="flex flex-wrap gap-2 pt-3 mt-auto" style="border-top: 1px solid rgba(55, 53, 47, 0.09);">
                    <button class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-90 flex-1 min-w-[80px]" style="background: linear-gradient(135deg, rgb(46, 170, 220) 0%, rgb(102, 126, 234) 100%); color: white;" data-action="editar" data-id="${d.id}">
                        Editar
                    </button>
                    <button class="p-1.5 rounded-lg transition-all hover:bg-opacity-20" style="background: rgba(55, 53, 47, 0.12); color: var(--color-bg-secondary); border-width: 1px; border-color: var(--color-action-primary);" data-action="mover" data-id="${d.id}" title="Mover" onmouseover="this.style.background='rgba(55, 53, 47, 0.12)'" onmouseout="this.style.background='rgba(55, 53, 47, 0.08)'">
                        <svg class="w-4 h-4" style="color: rgba(46, 170, 220, 1);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path>
                        </svg>
                    </button>
                    <button class="p-1.5 rounded-lg transition-all hover:bg-opacity-20" style="background: var(--color-bg-secondary); color: var(--color-bg-secondary); border-width: 1px; border-color: var(--color-action-primary);" data-action="export-pdf" data-id="${d.id}" title="Exportar PDF" onmouseover="this.style.background='rgba(55, 53, 47, 0.12)'" onmouseout="this.style.background='rgba(55, 53, 47, 0.08)'">
                        <svg class="w-4 h-4" style="color: rgba(46, 170, 220, 1);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                        </svg>
                    </button>
                    <button class="p-1.5 rounded-lg transition-all hover:bg-opacity-20" style="background: var(--color-bg-secondary); color: var(--color-bg-secondary); border-width: 1px; border-color: var(--color-action-primary);" data-action="export-docx" data-id="${d.id}" title="Exportar DOCX" onmouseover="this.style.background='rgba(55, 53, 47, 0.12)'" onmouseout="this.style.background='rgba(55, 53, 47, 0.08)'">
                        <svg class="w-4 h-4" style="color: rgba(46, 170, 220, 1);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                    </button>
                    <button class="p-1.5 rounded-lg transition-all hover:bg-opacity-20" style="background: var(--color-bg-secondary); color: var(--color-bg-secondary); border-width: 1px; border-color: var(--color-action-primary);" data-action="export-wiki" data-id="${d.id}" title="Exportar Wiki" onmouseover="this.style.background='rgba(55, 53, 47, 0.12)'" onmouseout="this.style.background='rgba(55, 53, 47, 0.08)'">
                        <svg class="w-4 h-4" style="color: #2EAADC;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
                        </svg>
                    </button>
                    <button class="p-1.5 rounded-lg transition-all hover:bg-opacity-20" style="background: rgba(235, 87, 87, 0.1); color: rgb(235, 87, 87);" data-action="excluir" data-id="${d.id}" title="Excluir" onmouseover="this.style.background='rgba(235, 87, 87, 0.15)'" onmouseout="this.style.background='rgba(235, 87, 87, 0.1)'">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
            </div>
        `;
        
        // Event listeners para drag and drop
        card.addEventListener('dragstart', (e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('application/document-id', d.id);
            card.style.opacity = '0.5';
            card.style.cursor = 'grabbing';
        });
        
        card.addEventListener('dragend', (e) => {
            card.style.opacity = '';
            card.style.cursor = '';
            // Remove todos os highlights de pastas
            document.querySelectorAll('[data-pasta-dropzone="true"]').forEach(pasta => {
                pasta.style.boxShadow = '';
            });
        });
        
        lista.appendChild(card);
    });
}
// ===============================
// Auth e perfil de usuário
// ===============================
// Usa authService se disponível, senão usa implementação legada
const ensureUserProfile = async (user) => {
    if (authService && authService.ensureUserProfile) {
        await authService.ensureUserProfile(user);
        return;
    }
    
    // Fallback para implementação legada
    const ref = doc(db, USERS_COLLECTION, user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
        const normalizedEmail = user.email ? user.email.trim().toLowerCase() : '';
        await setDoc(ref, {
            uid: user.uid,
            displayName: user.displayName || '',
            email: normalizedEmail,
            roles: ['user']
        });
    } else {
        const currentData = snap.data();
        if (currentData.email && currentData.email !== currentData.email.toLowerCase()) {
            const normalizedEmail = currentData.email.trim().toLowerCase();
            await updateDoc(ref, {
                email: normalizedEmail
            });
        }
    }
};

/**
 * Atualiza as informações do usuário no sidebar
 */
const atualizarInfoUsuarioSidebar = () => {
    try {
        const avatarEl = document.getElementById('user-avatar-sidebar');
        const nameEl = document.getElementById('user-name-sidebar');
        const emailEl = document.getElementById('user-email-sidebar');
        
        if (!avatarEl || !nameEl || !emailEl) {
            return;
        }
        
        if (currentUser) {
            const email = currentUser.email || '';
            const displayName = currentUserProfile?.displayName || currentUser.displayName || email.split('@')[0] || 'Usuário';
            const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
            
            avatarEl.textContent = initials;
            nameEl.textContent = displayName;
            emailEl.textContent = email;
        } else {
            avatarEl.textContent = 'U';
            nameEl.textContent = 'Usuário';
            emailEl.textContent = 'email@exemplo.com';
        }
    } catch (error) {
        console.error('Erro ao atualizar informações do usuário no sidebar:', error);
    }
};

const loadCurrentUserProfile = async () => {
    if (authService && authService.loadCurrentUserProfile) {
        const profile = await authService.loadCurrentUserProfile();
        currentUserProfile = profile;
        if (appState) {
            appState.setCurrentUserProfile(profile);
        }
        atualizarInfoUsuarioSidebar();
        return;
    }
    
    // Fallback para implementação legada
    if (!currentUser) { 
        currentUserProfile = null; 
        if (appState) {
            appState.setCurrentUserProfile(null);
        }
        atualizarInfoUsuarioSidebar();
        return; 
    }
    const ref = doc(db, USERS_COLLECTION, currentUser.uid);
    const snap = await getDoc(ref);
    currentUserProfile = snap.exists() ? snap.data() : null;
    if (appState) {
        appState.setCurrentUserProfile(currentUserProfile);
    }
    atualizarInfoUsuarioSidebar();
};

// ===============================
// Validações para Configurações
// ===============================
// Funções de validação agora importadas de js/utils/validators.js
// (validarEmail, validarSenha, validarConfirmacaoEmail, validarConfirmacaoSenha)

// ===============================
// Reautenticação
// ===============================
// Usa authService se disponível, senão usa implementação legada
const reautenticarUsuario = async (senha) => {
    if (authService && authService.reauthenticate) {
        await authService.reauthenticate(senha);
        return;
    }
    
    // Fallback para implementação legada
    if (!currentUser) {
        throw new Error('Usuário não autenticado');
    }
    
    if (!currentUser.email) {
        throw new Error('Email do usuário não disponível');
    }
    
    const credential = EmailAuthProvider.credential(currentUser.email, senha);
    await reauthenticateWithCredential(currentUser, credential);
};

// ===============================
// Alteração de Email e Senha
// ===============================
// Usa authService se disponível, senão usa implementação legada
/**
 * Verifica se o usuário fez login com Google
 * @param {User} user - Usuário do Firebase Auth
 * @returns {boolean} true se o usuário fez login com Google, false caso contrário
 */
const isGoogleUser = (user) => {
    if (!user || !user.providerData) {
        return false;
    }
    
    // Verifica se há algum provider Google nos providerData
    return user.providerData.some(provider => provider.providerId === 'google.com');
};

const alterarEmail = async (novoEmail, confirmacaoEmail, senhaAtual) => {
    if (authService && authService.updateEmail) {
        await authService.updateEmail(novoEmail, confirmacaoEmail, senhaAtual);
        // Atualiza variáveis locais para compatibilidade
        await loadCurrentUserProfile();
        return;
    }
    
    // Fallback para implementação legada
    if (!validarEmail(novoEmail)) {
        throw new Error('O novo email não é válido');
    }
    
    if (!validarConfirmacaoEmail(novoEmail, confirmacaoEmail)) {
        throw new Error('Os emails não coincidem');
    }
    
    if (!senhaAtual || !senhaAtual.trim()) {
        throw new Error('A senha atual é obrigatória');
    }
    
    await reautenticarUsuario(senhaAtual);
    
    const normalizedEmail = novoEmail.trim().toLowerCase();
    await updateEmail(currentUser, normalizedEmail);
    
    if (currentUserProfile) {
        const ref = doc(db, USERS_COLLECTION, currentUser.uid);
        await updateDoc(ref, {
            email: normalizedEmail
        });
        await loadCurrentUserProfile();
    }
};

const alterarSenha = async (novaSenha, confirmacaoSenha, senhaAtual) => {
    if (authService && authService.updatePassword) {
        await authService.updatePassword(novaSenha, confirmacaoSenha, senhaAtual);
        return;
    }
    
    // Fallback para implementação legada
    if (!validarSenha(novaSenha)) {
        throw new Error('A nova senha deve ter pelo menos 6 caracteres');
    }
    
    if (!validarConfirmacaoSenha(novaSenha, confirmacaoSenha)) {
        throw new Error('As senhas não coincidem');
    }
    
    if (!senhaAtual || !senhaAtual.trim()) {
        throw new Error('A senha atual é obrigatória');
    }
    
    await reautenticarUsuario(senhaAtual);
    await updatePassword(currentUser, novaSenha);
};

// Heart-beat para manter sessão ativa
let lastActivity = Date.now();
let keepAliveInterval = null;

const setupActivityTracker = () => {
    // Rastreia atividade do usuário
    ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'].forEach(event => {
        document.addEventListener(event, () => {
            lastActivity = Date.now();
        }, { passive: true });
    });

    // Verifica atividade a cada 1 minuto para logout automático
    if (keepAliveInterval) clearInterval(keepAliveInterval);
    keepAliveInterval = setInterval(async () => {
        if (!currentUser) return;
        
        const inactivityTime = Date.now() - lastActivity;
        const INACTIVITY_THRESHOLD = 20 * 60 * 1000; // 20 minutos
        const KEEP_ALIVE_THRESHOLD = 30 * 60 * 1000; // 30 minutos (mantido para keep-alive)
        
        // Logout automático após 20 minutos de inatividade
        if (inactivityTime >= INACTIVITY_THRESHOLD) {
            debugLog('Logout automático por inatividade (20 minutos)');
            try {
                // Usa authService se disponível, senão usa implementação legada
                if (authService && authService.logout) {
                    await authService.logout();
                } else {
                    await signOut(auth);
                }
                // Mostra mensagem ao usuário
                mostrarModalAviso('Sua sessão foi encerrada automaticamente por inatividade. Por favor, faça login novamente.', 'Sessão expirada');
            } catch (e) {
                console.error('Erro ao fazer logout automático:', e);
            }
            return;
        }
        
        // Keep-alive se ainda estiver ativo (menos de 30 minutos)
        if (inactivityTime < KEEP_ALIVE_THRESHOLD) {
            try {
                // Mantém conexão ativa renovando token
                await currentUser.getIdToken(true);
                // Realtime Database gerencia conexão automaticamente, não precisa de enableNetwork
            } catch (e) {
                console.error('Erro no keep-alive:', e);
                // Realtime Database reconecta automaticamente, não precisa de ação manual
            }
        }
    }, 1 * 60 * 1000); // Verifica a cada 1 minuto
};

// Configura listener de mudanças de autenticação
// O authService já tem seu próprio listener, mas mantemos este para lógica específica do script.js
// Flag para rastrear se já inicializamos para evitar redirecionamentos desnecessários
let authInitialized = false;
let lastAuthUserId = null;

onAuthStateChanged(auth, async (user) => {
    // Atualiza classe do body para controle de CSS
    if (user) {
        document.body.classList.add('authenticated');
    } else {
        document.body.classList.remove('authenticated');
    }
    
    // Verifica se o usuário realmente mudou
    const userIdChanged = lastAuthUserId !== (user?.uid || null);
    lastAuthUserId = user?.uid || null;
    
    currentUser = user;
    
    // Atualiza appState se disponível
    if (appState) {
        appState.setCurrentUser(user);
    }
    
    // Log apenas quando o usuário realmente muda (evita logs duplicados)
    if (userIdChanged) {
        if (user) {
            debugLog('Usuário autenticado:', user.email);
        } else {
            debugLog('Usuário desautenticado');
        }
    }
    
    if (!user) {
        authInitialized = false;
        // Remove listener ao fazer logout
        if (unsubscribeSprints) {
            unsubscribeSprints();
            unsubscribeSprints = null;
        }
        if (keepAliveInterval) {
            clearInterval(keepAliveInterval);
            keepAliveInterval = null;
        }
        
        // Ocultar sidebar (será declarada mais abaixo)
        const sidebarToHide = document.getElementById('sidebar-navigation');
        if (sidebarToHide) sidebarToHide.classList.add('hidden');
        
        // Limpa campos do formulário de login
        const loginEmail = document.getElementById('login-email');
        const loginPassword = document.getElementById('login-password');
        if (loginEmail) loginEmail.value = '';
        if (loginPassword) loginPassword.value = '';
        
        // Limpa appState
        if (appState) {
            appState.clear();
        }
        
        // Não mostrar login se estiver na tela de reset de senha
        const urlParams = new URLSearchParams(window.location.search);
        const actionCode = urlParams.get('oobCode');
        const mode = urlParams.get('mode');
        if (!(actionCode && mode === 'resetPassword')) {
            mostrarView('login');
        }
        estado = [];
        renderizarUI();
        return;
    }
    
    // Se o usuário não mudou e já inicializamos, não faz nada
    if (authInitialized && !userIdChanged) {
        return;
    }
    
    // Configura keep-alive quando usuário está autenticado
    // Nota: authService já tem seu próprio setupActivityTracker, mas mantemos este para compatibilidade
    if (typeof setupActivityTracker === 'function') {
        setupActivityTracker();
    }
    
    await ensureUserProfile(user);
    await loadCurrentUserProfile();
    
    // Executa migração de dados uma vez (migra sprints sem ownerId)
    if (typeof migrarDadosParaSistemaCompartilhamento === 'function') {
        await migrarDadosParaSistemaCompartilhamento(user);
    }
    
    // Inicia/recarrega a sincronização após o perfil estar carregado
    subscribeToSprints();
    subscribeToTipTapDocuments();
    subscribeToTipTapFolders();
    subscribeToBibliotecas();
    
    // Verifica a view atual para determinar se precisa redirecionar
    const currentView = document.querySelector('[id^="view-"]:not(.hidden)');
    const isAuthView = currentView && (
        currentView.id === 'view-login' || 
        currentView.id === 'view-signup' || 
        currentView.id === 'view-forgot-password' || 
        currentView.id === 'view-reset-password'
    );
    
    // Mostrar sidebar quando autenticado
    const sidebar = document.getElementById('sidebar-navigation');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    if (sidebar && user) {
        sidebar.classList.remove('hidden');
        if (window.innerWidth >= 1024) {
            sidebar.classList.add('sidebar-open');
        }
    } else if (sidebar) {
        // Garantir que está oculta se não autenticado
        sidebar.classList.add('hidden');
        sidebar.classList.remove('sidebar-open');
    }
    if (sidebarOverlay && !user) {
        sidebarOverlay.classList.add('hidden');
    }
    
    // Redireciona se:
    // 1. É a primeira inicialização (não autenticado antes)
    // 2. O usuário mudou (novo login)
    // 3. Está em uma tela de autenticação
    if (!authInitialized || userIdChanged || isAuthView) {
        // Sempre redireciona para app após login bem-sucedido
        if (isAuthView || !authInitialized || userIdChanged) {
            // Força a exibição da view-app removendo bloqueios CSS
            const appView = document.getElementById('view-app');
            if (appView) {
                appView.classList.remove('hidden');
                appView.style.setProperty('display', 'block', 'important');
            }
            // Oculta a view de login explicitamente
            const loginView = document.getElementById('view-login');
            if (loginView) {
                loginView.classList.add('hidden');
                loginView.style.setProperty('display', 'none', 'important');
            }
            // Garante que header e sidebar estão visíveis
            const headerEl = document.querySelector('header');
            if (headerEl) {
                headerEl.classList.remove('hidden');
                headerEl.style.setProperty('display', 'flex', 'important');
            }
            const sidebarEl = document.getElementById('sidebar-navigation');
            if (sidebarEl) {
                sidebarEl.classList.remove('hidden');
                sidebarEl.style.setProperty('display', 'flex', 'important');
            }
            // Também chama mostrarView para manter consistência
            mostrarView('app');
        }
        authInitialized = true;
    }
    
    // Re-render já ocorre via onSnapshot; força render do dashboard se aberto
    if (typeof renderizarDashboard === 'function') {
        renderizarDashboard();
    }
});

// Função para abrir tela de tarefas (exatamente como no exemplo)
const abrirTelaTarefas = (sprint) => {
    const viewApp = document.getElementById('view-app');
    const painelTarefas = document.getElementById('painel-tarefas');
    const titulo = document.getElementById('titulo-sprint-selecionada');
    
    // Seleciona a sprint
    sprintSelecionadaId = sprint.id || sprint;
    tarefaSelecionadaId = null;
    
    // Atualiza appState se disponível
    if (appState) {
        appState.selectSprint(sprintSelecionadaId);
    }
    
    fecharPainelCenarios();
    // Em mobile, fechar sidebar após selecionar
    if (window.innerWidth < 1024 && window.fecharSidebarMobile) {
        window.fecharSidebarMobile();
    }
    
    // Mostra painel de tarefas e oculta dashboard (exatamente como no exemplo)
    const dashboardContainer = document.getElementById('dashboard-sprints-container');
    
    if (dashboardContainer) dashboardContainer.classList.add('hidden');
    if (painelTarefas) {
        painelTarefas.classList.remove('hidden');
        if (titulo && sprint.nome) {
            titulo.textContent = sprint.nome;
        }
    }
    
    // Scroll para o topo
    window.scrollTo(0, 0);
    
    renderizarUI();
};

const selecionarSprint = (sprintId) => {
    const sprint = getSprint(sprintId);
    if (sprint) {
        abrirTelaTarefas(sprint);
    } else {
        // Fallback para comportamento antigo
        sprintSelecionadaId = sprintId;
        tarefaSelecionadaId = null;
        
        if (appState) {
            appState.selectSprint(sprintId);
        }
        
        fecharPainelCenarios();
        if (window.innerWidth < 1024 && window.fecharSidebarMobile) {
            window.fecharSidebarMobile();
        }
        
        const dashboardContainer = document.getElementById('dashboard-sprints-container');
        const painelTarefas = document.getElementById('painel-tarefas');
        
        if (dashboardContainer) dashboardContainer.classList.add('hidden');
        if (painelTarefas) {
            painelTarefas.classList.remove('hidden');
        }
        
        renderizarUI();
    }
};

const selecionarTarefa = (tarefaId, titulo) => {
    try {
        debugLog('selecionarTarefa chamado:', tarefaId, titulo);
        tarefaSelecionadaId = tarefaId;
        
        // Atualiza appState se disponível
        if (appState) {
            appState.selectTarefa(tarefaId);
        }
        
        // Atualiza título
        const elements = getPainelCenariosElements();
        if (elements.tituloTarefaEl) {
            elements.tituloTarefaEl.textContent = titulo || 'Cenários da Tarefa';
        }
        
        // Abre o painel
        const painelAberto = abrirPainelCenarios();
        debugLog('Painel aberto:', painelAberto);
        
        if (!painelAberto) {
            console.error('Falha ao abrir painel de cenários');
            return;
        }
        
        // Renderiza os cenários
        renderizarCenarios();
    } catch (error) {
        console.error('Erro ao selecionar tarefa:', error);
    }
};


const abrirModalCenario = (cenarioId = null) => {
    debugLog('abrirModalCenario chamado com cenarioId:', cenarioId);
    try {
        // Redireciona para a nova view
        abrirViewCenario(cenarioId);
    } catch (error) {
        console.error('Erro ao abrir modal de cenário:', error);
    }
};

const fecharModalCenario = () => {
    // Fecha a view e retorna para a view-app
    fecharViewCenario();
};

// Função auxiliar para capturar estado atual do formulário
const getFormState = () => {
    const evidenciaData = document.getElementById('cenario-evidencia-data-view').value;
    let evidencias = [];
    if (evidenciaData) {
        try {
            evidencias = JSON.parse(evidenciaData);
        } catch {
            // Se não for JSON válido, tenta como string antiga
            evidencias = normalizarEvidencias(evidenciaData);
        }
    }
    
    return {
        id: document.getElementById('cenario-id-view').value.trim(),
        funcionalidade: document.getElementById('cenario-funcionalidade-view').value.trim(),
        titulo: document.getElementById('cenario-titulo-view').value.trim(),
        passos: document.getElementById('cenario-passos-view').value.trim(),
        resultadoEsperado: document.getElementById('cenario-resultado-view').value.trim(),
        gherkin: document.getElementById('cenario-gherkin-view').value.trim(),
        status: document.getElementById('cenario-status-view').value,
        observacao: document.getElementById('cenario-observacao-view').value.trim(),
        evidencias: evidencias
    };
};

// Função para verificar se há mudanças no formulário
const hasFormChanges = () => {
    if (!cenarioFormInitialState) return false;
    const currentState = getFormState();
    
    // Compara cada campo
    return (
        currentState.id !== cenarioFormInitialState.id ||
        currentState.funcionalidade !== cenarioFormInitialState.funcionalidade ||
        currentState.titulo !== cenarioFormInitialState.titulo ||
        currentState.passos !== cenarioFormInitialState.passos ||
        currentState.resultadoEsperado !== cenarioFormInitialState.resultadoEsperado ||
        currentState.gherkin !== cenarioFormInitialState.gherkin ||
        currentState.status !== cenarioFormInitialState.status ||
        currentState.observacao !== cenarioFormInitialState.observacao ||
        JSON.stringify(currentState.evidencias || []) !== JSON.stringify(cenarioFormInitialState.evidencias || [])
    );
};

// Variável global para armazenar evidências temporariamente durante edição
let evidenciasTemporarias = [];

// Função para renderizar lista de evidências (acessível globalmente)
const renderizarListaEvidencias = () => {
    const listaEl = document.getElementById('lista-evidencias-view');
    if (!listaEl) return;

    if (evidenciasTemporarias.length === 0) {
        listaEl.innerHTML = '';
        return;
    }

    listaEl.innerHTML = evidenciasTemporarias.map((evidencia, index) => {
        if (evidencia.tipo === 'arquivo') {
            const isVideo = evidencia.tipoArquivo === 'video';
            const isUploading = evidencia.uploading === true;
            const imageSrc = evidencia.thumbnail || evidencia.dados;
            const isBase64 = imageUploadService.isBase64(evidencia.dados);
            const isStorageURL = imageUploadService.isStorageURL(evidencia.dados);
            
            // Se está fazendo upload, mostra indicador de progresso
            if (isUploading) {
                const progress = evidencia.progress || 0;
                return `
                    <div class="bg-gray-50 rounded-lg p-3 border border-gray-200 flex items-center justify-between w-full" data-evidencia-index="${index}">
                        <div class="flex items-center gap-3 flex-1 min-w-0">
                            <div class="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                                <svg class="w-8 h-8 text-gray-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                                </svg>
                            </div>
                            <div class="flex-1 min-w-0">
                                <p class="text-sm font-medium text-gray-700 truncate">${escapeHtml(evidencia.nome)}</p>
                                <p class="text-xs text-gray-500">Enviando... ${Math.round(progress)}%</p>
                                <div class="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                                    <div class="bg-blue-600 h-1.5 rounded-full transition-all" style="width: ${progress}%"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }
            
            return `
                <div class="bg-gray-50 rounded-lg p-3 border border-gray-200 flex items-center justify-between w-full" data-evidencia-index="${index}">
                    <div class="flex items-center gap-3 flex-1 min-w-0">
                        ${isVideo ? 
                            `<video src="${evidencia.dados}" class="w-16 h-16 object-cover rounded" controls></video>` :
                            `<img src="${imageSrc}" alt="${evidencia.nome}" class="w-16 h-16 object-cover rounded" ${isStorageURL ? 'loading="lazy"' : ''}>`
                        }
                        <div class="flex-1 min-w-0">
                            <p class="text-sm font-medium text-gray-700 truncate">${escapeHtml(evidencia.nome)}</p>
                            <p class="text-xs text-gray-500">Arquivo ${isVideo ? 'vídeo' : 'imagem'}${isStorageURL ? ' (Storage)' : isBase64 ? ' (Local)' : ''}</p>
                        </div>
                    </div>
                    <button type="button" class="btn-remover-evidencia px-3 py-1 text-sm text-red-600 bg-red-50 rounded hover:bg-red-100 transition flex-shrink-0 ml-2" data-index="${index}" data-storage-path="${evidencia.storagePath || ''}">
                        Remover
                    </button>
                </div>
            `;
        } else {
            const titulo = evidencia.titulo || evidencia.nome || 'Link de evidência';
            return `
                <div class="bg-blue-50 rounded-lg p-3 border border-blue-200 flex items-center justify-between w-full" data-evidencia-index="${index}">
                    <div class="flex items-center gap-3 flex-1 min-w-0">
                        <svg class="w-8 h-8 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
                        </svg>
                        <div class="flex-1 min-w-0">
                            <p class="text-sm font-medium text-gray-700 truncate">${escapeHtml(titulo)}</p>
                            <a href="${escapeHtml(evidencia.dados)}" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600 hover:underline truncate block">${escapeHtml(evidencia.dados)}</a>
                        </div>
                    </div>
                    <button type="button" class="btn-remover-evidencia px-3 py-1 text-sm text-red-600 bg-red-50 rounded hover:bg-red-100 transition flex-shrink-0 ml-2" data-index="${index}">
                        Remover
                    </button>
                </div>
            `;
        }
    }).join('');

    // Adiciona event listeners para botões de remover
    listaEl.querySelectorAll('.btn-remover-evidencia').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const index = parseInt(e.target.dataset.index);
            const evidencia = evidenciasTemporarias[index];
            const storagePath = e.target.dataset.storagePath;
            
            // Se tem storagePath, deleta do Storage
            if (storagePath && evidencia && imageUploadService.isStorageURL(evidencia.dados)) {
                try {
                    await imageUploadService.deleteImage(storagePath);
                } catch (error) {
                    console.error('Erro ao deletar imagem do Storage:', error);
                    // Continua mesmo se falhar ao deletar do Storage
                }
            }
            
            evidenciasTemporarias.splice(index, 1);
            renderizarListaEvidencias();
            atualizarEvidenciasHidden();
        });
    });
};

// Função para atualizar campo hidden com evidências
const atualizarEvidenciasHidden = () => {
    const hiddenEl = document.getElementById('cenario-evidencia-data-view');
    if (hiddenEl) {
        hiddenEl.value = JSON.stringify(evidenciasTemporarias);
    }
};

// Nova função para abrir a view de edição de cenário
const abrirViewCenario = (cenarioId = null) => {
    debugLog('abrirViewCenario chamado com cenarioId:', cenarioId);
    // Esconde outras views usando mostrarView para manter consistência
    const app = document.getElementById('view-app');
    const dash = document.getElementById('view-dashboard');
    const documentos = document.getElementById('view-documentos');
    const viewCenarios = document.getElementById('view-cenarios');
    const bibliotecaView = document.getElementById('view-biblioteca-documentos');
    const editorView = document.getElementById('view-editor-documentos');
    if (app) app.classList.add('hidden');
    if (dash) dash.classList.add('hidden');
    if (documentos) documentos.classList.add('hidden');
    if (viewCenarios) viewCenarios.classList.add('hidden');
    if (bibliotecaView) bibliotecaView.classList.add('hidden');
    if (editorView) editorView.classList.add('hidden');
    
    const view = document.getElementById('view-editar-cenario');
    if (!view) {
        console.error('View-editar-cenario não encontrada no DOM');
        return;
    }
    const form = document.getElementById('form-cenario-view');
    if (!form) {
        console.error('Form-cenario-view não encontrado no DOM');
        return;
    }
    const btnExcluir = document.getElementById('btn-excluir-cenario-view');
    
    // Valida sprint e tarefa selecionadas
    if (!sprintSelecionadaId) {
        console.error('Nenhuma sprint selecionada ao abrir view de cenário');
        mostrarModalAviso('Nenhuma Sprint selecionada. Selecione uma Sprint primeiro.', 'Atenção');
        return;
    }
    
    const sprint = getSprint(sprintSelecionadaId);
    if (!sprint) {
        console.error('Sprint não encontrada:', sprintSelecionadaId);
        mostrarModalAviso('Sprint não encontrada.', 'Erro');
        return;
    }
    
    // Valida tarefa selecionada (obrigatória para criar/editar cenário)
    if (!tarefaSelecionadaId) {
        console.error('Nenhuma tarefa selecionada ao abrir view de cenário');
        mostrarModalAviso('Nenhuma Tarefa selecionada. Selecione uma Tarefa primeiro.', 'Atenção');
        return;
    }
    
    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
    if (!tarefa) {
        console.error('Tarefa não encontrada:', tarefaSelecionadaId, 'na sprint:', sprintSelecionadaId);
        mostrarModalAviso('Tarefa não encontrada. Selecione uma Tarefa válida.', 'Erro');
        // Limpa a tarefa selecionada inválida
        tarefaSelecionadaId = null;
        if (appState) {
            appState.selectTarefa(null);
        }
        return;
    }
    
    // Atualiza breadcrumb
    document.getElementById('breadcrumb-sprint').textContent = sprint.nome;
    document.getElementById('breadcrumb-tarefa').textContent = tarefa.titulo;
    
    // Verifica permissões (da tarefa primeiro, depois da sprint)
    const apenasVisualizadorTarefa = tarefa ? ehApenasVisualizadorTarefa(tarefa, sprint) : false;
    const apenasVisualizador = sprint ? ehApenasVisualizador(sprint) : false;
    // Usa a permissão mais restritiva (se for visualizador da tarefa OU da sprint)
    const apenasVisualizadorFinal = apenasVisualizadorTarefa || apenasVisualizador;
    const podeEditar = sprint ? podeEditarRecurso(sprint) : false;
    
    // Limpa formulário
    form.reset();
    document.getElementById('cenario-id-view').value = '';
    document.getElementById('cenario-gherkin-view').value = '';
    // Limpa evidências
    evidenciasTemporarias = [];
    renderizarListaEvidencias();
    
    // Desabilita campos se for apenas visualizador (da tarefa ou da sprint)
    const campos = form.querySelectorAll('input, textarea, select, button[type="submit"]');
    campos.forEach(campo => {
        if (campo.id !== 'btn-voltar-cenarios' && campo.id !== 'btn-excluir-cenario-view') {
            campo.disabled = apenasVisualizadorFinal;
            if (apenasVisualizadorFinal) {
                campo.classList.add('opacity-50', 'cursor-not-allowed');
            }
        }
    });
    
    // Botão de remover evidência foi removido - agora cada evidência tem seu próprio botão na lista
    
    // Garante que o botão excluir está escondido inicialmente
    if (btnExcluir) {
        btnExcluir.dataset.cenarioId = '';
        btnExcluir.classList.add('hidden');
        btnExcluir.disabled = true;
    }

    if (cenarioId) {
        document.getElementById('view-cenario-titulo').textContent = apenasVisualizadorFinal ? 'Visualizar Cenário de Teste' : 'Editar Cenário de Teste';
        const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
        if (!cenario) return;

        document.getElementById('cenario-id-view').value = cenario.id;
        document.getElementById('cenario-funcionalidade-view').value = cenario.funcionalidade || '';
        document.getElementById('cenario-titulo-view').value = cenario.titulo || '';
        document.getElementById('cenario-passos-view').value = cenario.passos || '';
        document.getElementById('cenario-resultado-view').value = cenario.resultadoEsperado || '';
        document.getElementById('cenario-gherkin-view').value = cenario.gherkin || '';
        
        // Normaliza o status para o formato da view (primeira letra maiúscula)
        const statusNormalizado = normalizarStatusParaView(cenario.status || 'Pendente');
        const statusSelect = document.getElementById('cenario-status-view');
        if (statusSelect) {
            statusSelect.value = statusNormalizado;
            // Atualiza o badge de status
            atualizarStatusBadge(statusNormalizado);
        }
        
        document.getElementById('cenario-observacao-view').value = cenario.observacao || '';
        
        // Atualiza sidebar com informações do cenário
        const sidebarCenarioId = document.getElementById('sidebar-cenario-id');
        if (sidebarCenarioId) sidebarCenarioId.textContent = cenario.id || '-';
        
        // Atualiza datas na sidebar
        const sidebarCriadoEm = document.getElementById('sidebar-criado-em');
        const sidebarAtualizadoEm = document.getElementById('sidebar-atualizado-em');
        
        if (sidebarCriadoEm) {
            if (cenario.criadoEm) {
                const dataCriacao = new Date(cenario.criadoEm);
                sidebarCriadoEm.textContent = formatarData(dataCriacao);
            } else {
                sidebarCriadoEm.textContent = '-';
            }
        }
        
        if (sidebarAtualizadoEm) {
            if (cenario.atualizadoEm) {
                const dataAtualizacao = new Date(cenario.atualizadoEm);
                sidebarAtualizadoEm.textContent = formatarData(dataAtualizacao);
            } else if (cenario.criadoEm) {
                // Se não tem atualizadoEm mas tem criadoEm, usa criadoEm
                const dataCriacao = new Date(cenario.criadoEm);
                sidebarAtualizadoEm.textContent = formatarData(dataCriacao);
            } else {
                sidebarAtualizadoEm.textContent = '-';
            }
        }
        
        // Inicializa contadores de caracteres
        const gherkinTextarea = document.getElementById('cenario-gherkin-view');
        if (gherkinTextarea) updateCharCountCenario(gherkinTextarea, 'gherkin-count');
        
        const passosTextarea = document.getElementById('cenario-passos-view');
        if (passosTextarea) updateCharCountCenario(passosTextarea, 'passos-count');
        
        const resultadoTextarea = document.getElementById('cenario-resultado-view');
        if (resultadoTextarea) updateCharCountCenario(resultadoTextarea, 'resultado-count');
        
        const observacoesTextarea = document.getElementById('cenario-observacao-view');
        if (observacoesTextarea) updateCharCountCenario(observacoesTextarea, 'observacoes-count');
        
        // Carrega evidências (novo formato ou compatibilidade com formato antigo)
        const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
        evidenciasTemporarias = [...evidencias];
        document.getElementById('cenario-evidencia-data-view').value = JSON.stringify(evidenciasTemporarias);
        renderizarListaEvidencias();

        // Mostra e habilita o botão excluir quando estiver editando (apenas se não for visualizador)
        if (btnExcluir && !apenasVisualizador) {
            btnExcluir.dataset.cenarioId = cenario.id;
            btnExcluir.classList.remove('hidden');
            btnExcluir.disabled = false;
        }

            } else {
                document.getElementById('view-cenario-titulo').textContent = apenasVisualizadorFinal ? 'Visualizar Cenário de Teste' : 'Criar Novo Cenário de Teste';
        const statusSelect = document.getElementById('cenario-status-view');
        if (statusSelect) {
            statusSelect.value = 'Pendente';
            atualizarStatusBadge('Pendente');
        }
        // Define valor padrão para Gherkin ao criar novo cenário
        const gherkinTextarea = document.getElementById('cenario-gherkin-view');
        if (gherkinTextarea) {
            gherkinTextarea.value = 'Feature: Nome da funcionalidade\nScenario: Nome do cenário\n  Given um contexto\n  When uma ação\n  Then um resultado esperado';
            updateCharCountCenario(gherkinTextarea, 'gherkin-count');
        }
        
        // Limpa sidebar
        const sidebarCenarioId = document.getElementById('sidebar-cenario-id');
        if (sidebarCenarioId) sidebarCenarioId.textContent = '-';
        
        const sidebarCriadoEm = document.getElementById('sidebar-criado-em');
        const sidebarAtualizadoEm = document.getElementById('sidebar-atualizado-em');
        if (sidebarCriadoEm) sidebarCriadoEm.textContent = '-';
        if (sidebarAtualizadoEm) sidebarAtualizadoEm.textContent = '-';
    }

    // Armazena o estado inicial do formulário após preenchê-lo
    cenarioFormInitialState = getFormState();

    // Esconde outras views explicitamente com estilos inline
    if (app) {
        app.classList.add('hidden');
        app.style.display = 'none';
    }
    if (dash) {
        dash.classList.add('hidden');
        dash.style.display = 'none';
    }
    if (viewCenarios) {
        viewCenarios.classList.add('hidden');
        viewCenarios.style.display = 'none';
    }
    if (bibliotecaView) {
        bibliotecaView.classList.add('hidden');
        bibliotecaView.style.display = 'none';
    }
    if (editorView) {
        editorView.classList.add('hidden');
        editorView.style.display = 'none';
    }
    
    // Mostra a view e garante que o header está visível
    const header = document.querySelector('header');
    if (header && currentUser) {
        header.classList.remove('hidden');
        header.style.removeProperty('display');
    }
    
    // Remove qualquer bloqueio e exibe a view
    view.classList.remove('hidden');
    view.style.removeProperty('display');
    // Garante que está visível
    if (!view.style.display) {
        view.style.display = 'block';
    }
    
    // Scroll para o topo
    window.scrollTo(0, 0);
    
    debugLog('View de edição de cenário aberta:', view.classList.contains('hidden'), view.style.display);
};

// Nova função para fechar a view de edição de cenário
const fecharViewCenario = (skipConfirmation = false) => {
    // Verifica se há mudanças não salvas (a menos que skipConfirmation seja true)
    if (!skipConfirmation && hasFormChanges()) {
        if (!confirm('Se voltar você perderá todos os dados. Tem certeza que deseja continuar?')) {
            return false; // Usuário cancelou, não fecha a view
        }
    }
    
    // Reseta o estado inicial
    cenarioFormInitialState = null;
    
    const view = document.getElementById('view-editar-cenario');
    if (view) {
        view.classList.add('hidden');
        view.style.display = 'none';
    }
    const fileInput = document.getElementById('cenario-evidencia-file-view');
    if (fileInput) fileInput.value = '';
    const linkInput = document.getElementById('cenario-evidencia-link-view');
    if (linkInput) linkInput.value = '';
    const tituloInput = document.getElementById('cenario-evidencia-titulo-view');
    if (tituloInput) tituloInput.value = '';
    evidenciasTemporarias = [];
    const listaEvidencias = document.getElementById('lista-evidencias-view');
    if (listaEvidencias) listaEvidencias.innerHTML = '';
    
    // Garante que a biblioteca está escondida
    const bibliotecaView = document.getElementById('view-biblioteca-documentos');
    if (bibliotecaView) {
        bibliotecaView.classList.add('hidden');
        bibliotecaView.style.setProperty('display', 'none', 'important');
    }
    
    // Garante que o editor está escondido
    const editorView = document.getElementById('view-editor-documentos');
    if (editorView) {
        editorView.classList.add('hidden');
        editorView.style.setProperty('display', 'none', 'important');
    }
    
    // Retorna para a view-cenarios (de onde veio) ao invés de view-app
    const viewCenarios = document.getElementById('view-cenarios');
    if (viewCenarios && tarefaSelecionadaId) {
        // Se há uma tarefa selecionada, volta para a view de cenários
        viewCenarios.classList.remove('hidden');
        viewCenarios.style.removeProperty('display');
        if (!viewCenarios.style.display) {
            viewCenarios.style.display = 'block';
        }
        // Atualiza a lista de cenários quando volta para a view
        // Isso garante que cenários recém-criados/duplicados apareçam imediatamente
        renderizarCenarios();
    } else {
        // Caso contrário, volta para view-app
        // Garante que a biblioteca está escondida
        const bibliotecaView = document.getElementById('view-biblioteca-documentos');
        if (bibliotecaView) {
            bibliotecaView.classList.add('hidden');
            bibliotecaView.style.setProperty('display', 'none', 'important');
        }
        
        const app = document.getElementById('view-app');
        if (app) {
            app.classList.remove('hidden');
            app.style.removeProperty('display');
            if (!app.style.display) {
                app.style.display = 'block';
            }
        }
    }
    
    // Garante que o header está visível
    const header = document.querySelector('header');
    if (header && currentUser) {
        header.classList.remove('hidden');
        header.style.removeProperty('display');
    }
    
    return true; // View foi fechada
};


// =================================================================
// 4.1 MODAIS: SPRINT E TAREFA
// =================================================================

// Usa funções do módulo de sprints
const abrirModalSprint = (sprintId = null) => {
    abrirModalSprintModule(sprintId, { getSprint });
};

const fecharModalSprint = () => {
    fecharModalSprintModule();
};

// Usa funções do módulo de tarefas
const abrirModalTarefa = () => {
    abrirModalTarefaModule({ sprintSelecionadaId, mostrarModalAviso });
};

const fecharModalTarefa = () => {
    fecharModalTarefaModule();
};


// ===============================
// Função auxiliar para converter data URL em Blob
// ===============================
function dataURLtoBlob(dataURL) {
    const arr = dataURL.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
}

// ===============================
// Funções auxiliares para gerenciar evidências
// ===============================

/**
 * Converte evidência antiga (string) para novo formato (array)
 * @param {string|Array} evidencia - Evidência antiga (string) ou nova (array)
 * @returns {Array} Array de evidências no formato novo
 */
function normalizarEvidencias(evidencia) {
    if (!evidencia) return [];
    
    // Se já é array, retorna como está (normaliza cada item)
    if (Array.isArray(evidencia)) {
        return evidencia.map(ev => {
            // Se já está no formato correto, retorna como está
            if (ev.tipo && ev.dados) {
                return ev;
            }
            // Se é string (formato antigo), converte
            if (typeof ev === 'string' && ev.trim() !== '') {
                const tipoArquivo = ev.startsWith('data:video/') ? 'video' : 'imagem';
                return {
                    tipo: 'arquivo',
                    dados: ev,
                    nome: tipoArquivo === 'video' ? 'evidencia.mp4' : 'evidencia.png',
                    tipoArquivo: tipoArquivo
                };
            }
            return ev;
        });
    }
    
    // Se é string (formato antigo), converte para array
    if (typeof evidencia === 'string' && evidencia.trim() !== '') {
        const tipoArquivo = evidencia.startsWith('data:video/') ? 'video' : 'imagem';
        return [{
            tipo: 'arquivo',
            dados: evidencia,
            nome: tipoArquivo === 'video' ? 'evidencia.mp4' : 'evidencia.png',
            tipoArquivo: tipoArquivo
        }];
    }
    
    return [];
}

/**
 * Valida se uma URL é válida
 * @param {string} url - URL a ser validada
 * @returns {boolean}
 */
function validarURL(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
        return false;
    }
}

// ===============================
// Exportação de Cenários por Tarefa (ZIP com PDF + Evidências)
// ===============================
const exportarTarefa = async (sprintId, tarefaId) => {
    const sprint = getSprint(sprintId);
    if (!sprint) return;
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa || !tarefa.cenarios || tarefa.cenarios.length === 0) {
        mostrarModalAviso('Esta tarefa não possui cenários para exportar.', 'Nenhum cenário');
        return;
    }

    try {
        // Gera nome do arquivo ZIP (sem extensão para usar como nome da pasta)
        const zipFileName = `${sanitizeFileName(sprint.nome)}-${sanitizeFileName(tarefa.titulo)}-${tarefa.id}`;
        
        // Cria arquivo ZIP
        const zip = new JSZip();
        const folder = zip.folder(zipFileName);

        // 1. Gera PDF com todos os cenários
        if (window.jspdf && window.jspdf.jsPDF) {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            let yPos = 20;
            const pageWidth = doc.internal.pageSize.width;
            const pageHeight = doc.internal.pageSize.height;
            const margin = 14;
            const contentWidth = pageWidth - (margin * 2);

            // Cores do tema (em RGB para jsPDF)
            const colors = {
                primary: [79, 70, 229],      // Indigo
                primaryLight: [99, 102, 241], // Indigo mais claro
                success: [34, 197, 94],      // Verde
                danger: [239, 68, 68],       // Vermelho
                warning: [234, 179, 8],      // Amarelo
                gray: [107, 114, 128],       // Cinza
                lightGray: [243, 244, 246],  // Cinza claro
                dark: [31, 41, 55]           // Escuro
            };

            // Cabeçalho estilizado alinhado
            doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
            doc.rect(0, 0, pageWidth, 55, 'F');

            // Centraliza o título principal no topo
            doc.setFontSize(22);
            doc.setFont(undefined, 'bold');
            doc.setTextColor(255, 255, 255);
            doc.text('Test scenario', pageWidth / 2, 20, { align: 'center' });

            // Sprint centralizado abaixo do título
            doc.setFontSize(12);
            doc.setFont(undefined, 'normal');
            doc.text(`Sprint: ${sprint.nome}`, pageWidth / 2, 33, { align: 'center' });

            // Alinhar "Task: ..." ao centro, texto pode quebrar se for muito longo
            doc.setFontSize(10);
            doc.setTextColor(255, 255, 255);
            const tarefaLabel = 'Task: ';
            const tarefaLabelWidth = doc.getTextWidth(tarefaLabel);
            const maxTarefaWidth = pageWidth - margin * 2 - tarefaLabelWidth;
            const tarefaTituloLines = doc.splitTextToSize(tarefa.titulo, maxTarefaWidth);

            // Monta linha única com label + título (primeira linha)
            let tarefaLines = [];
            if (tarefaTituloLines.length > 0) {
                tarefaLines.push(tarefaLabel + tarefaTituloLines[0]);
                // Demais linhas só com continuação do título
                for (let i = 1; i < tarefaTituloLines.length && i < 2; i++) {
                    tarefaLines.push(tarefaTituloLines[i]);
                }
            } else {
                tarefaLines.push(tarefaLabel);
            }

            // Centraliza as linhas de "Task" abaixo do Sprint
            let tarefaStartY = 43;
            for (let i = 0; i < tarefaLines.length; i++) {
                doc.text(tarefaLines[i], pageWidth / 2, tarefaStartY + i * 5, { align: 'center' });
            }
            
            // Restaura cor padrão
            doc.setTextColor(0, 0, 0);
            
            // Linha divisória (ajustada para acomodar tarefa que pode ter 2 linhas)
            const linhaDivisoriaY = tarefaTituloLines.length > 1 ? 60 : 55;
            doc.setDrawColor(colors.primaryLight[0], colors.primaryLight[1], colors.primaryLight[2]);
            doc.setLineWidth(1);
            doc.line(margin, linhaDivisoriaY, pageWidth - margin, linhaDivisoriaY);

            yPos = linhaDivisoriaY + 8;

            // Informações da exportação
            doc.setFontSize(9);
            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
            doc.text(`Exported on: ${new Date().toLocaleString('en-US')}`, margin, yPos);
            yPos += 12;

            // Lista de cenários
            tarefa.cenarios.forEach((c, idx) => {
                // Cada cenário começa em uma nova página (exceto o primeiro se houver espaço)
                if (idx > 0 || yPos > pageHeight - 60) {
                    doc.addPage();
                    yPos = 20;
                }

                // Calcula altura estimada do conteúdo (define fonte para cálculos precisos)
                doc.setFontSize(9);
                let estimatedHeight = 15; // Base: ID, status
                
                // Título (com quebra de linha)
                doc.setFontSize(13);
                const tituloComNumeroCalc = `${idx + 1}. ${c.titulo || 'No title'}`;
                const tituloWidthCalc = contentWidth - 20;
                const tituloLinesCalc = doc.splitTextToSize(tituloComNumeroCalc, tituloWidthCalc);
                estimatedHeight += tituloLinesCalc.length * 6 + 2;
                doc.setFontSize(9);
                
                if (c.funcionalidade) {
                    const funcText = doc.splitTextToSize(c.funcionalidade, contentWidth - 16);
                    estimatedHeight += 10 + (funcText.length * 4.5);
                } else {
                    estimatedHeight += 10;
                }
                
                if (c.passos) {
                    const passos = doc.splitTextToSize(c.passos, contentWidth - 16);
                    estimatedHeight += 8 + (passos.length * 4.5);
                }
                
                if (c.resultadoEsperado) {
                    const resultado = doc.splitTextToSize(c.resultadoEsperado, contentWidth - 16);
                    estimatedHeight += 8 + (resultado.length * 4.5);
                }
                
                if (c.gherkin) {
                    doc.setFontSize(8); // Gherkin usa fonte menor
                    const gherkinText = doc.splitTextToSize(c.gherkin, contentWidth - 20);
                    estimatedHeight += 8 + (gherkinText.length * 4.5) + 3;
                    doc.setFontSize(9); // Restaura fonte
                }
                
                if (c.observacao) estimatedHeight += 8;
                
                // Calcula altura para links de evidência (com cálculo preciso)
                const evidenciasParaCalc = normalizarEvidencias(c.evidencias || c.evidencia);
                const linksEvidenciaParaCalc = evidenciasParaCalc.filter(e => e.tipo === 'link');
                if (linksEvidenciaParaCalc.length > 0) {
                    estimatedHeight += 12; // Label + espaçamento
                    linksEvidenciaParaCalc.forEach(link => {
                        const linkWidth = contentWidth - 20;
                        const linkLines = doc.splitTextToSize(link.dados || '', linkWidth);
                        estimatedHeight += linkLines.length * 4.5 + 3;
                        if (link.nome && link.nome !== link.dados) {
                            estimatedHeight += 4.5; // Altura do nome
                        }
                    });
                }

                const startY = yPos - 10;

                // Linha lateral colorida (sempre visível)
                doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
                doc.rect(margin - 2, startY, 4, estimatedHeight, 'F');

                // Borda superior e inferior sutis
                doc.setDrawColor(colors.lightGray[0], colors.lightGray[1], colors.lightGray[2]);
                doc.setLineWidth(0.5);
                doc.line(margin - 2, startY, pageWidth - margin + 2, startY);
                doc.line(margin - 2, startY + estimatedHeight, pageWidth - margin + 2, startY + estimatedHeight);

                let currentY = yPos;

                // Título do cenário (com quebra de linha automática)
                doc.setFontSize(13);
                doc.setFont(undefined, 'bold');
                doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
                const tituloComNumero = `${idx + 1}. ${c.titulo || 'No title'}`;
                const tituloWidth = contentWidth - 20; // Largura disponível para o título
                const tituloLines = doc.splitTextToSize(tituloComNumero, tituloWidth);
                const tituloHeight = tituloLines.length * 6; // Altura estimada do título
                
                // Verifica se o título cabe na página atual
                if (currentY + tituloHeight > pageHeight - margin - 30) {
                    doc.addPage();
                    currentY = 20;
                }
                
                doc.text(tituloLines, margin + 8, currentY);
                currentY += tituloHeight + 2;

                // ID
                doc.setFontSize(8);
                doc.setFont(undefined, 'normal');
                doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                doc.text(`ID: ${c.id}`, margin + 8, currentY);
                currentY += 6;

                // Funcionalidade
                doc.setFontSize(9);
                doc.setTextColor(0, 0, 0);
                doc.setFont(undefined, 'bold');
                doc.text('Functionality:', margin + 8, currentY);
                doc.setFont(undefined, 'normal');
                currentY += 5;
                
                if (c.funcionalidade) {
                    const funcText = doc.splitTextToSize(c.funcionalidade, contentWidth - 16);
                    doc.setFontSize(9);
                    doc.text(funcText, margin + 12, currentY);
                    currentY += funcText.length * 4.5;
                } else {
                    doc.setFontSize(9);
                    doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                    doc.text('N/A', margin + 12, currentY);
                    doc.setTextColor(0, 0, 0);
                    currentY += 4.5;
                }

                // Passos
                if (c.passos) {
                    currentY += 3;
                    doc.setFontSize(9);
                    doc.setFont(undefined, 'bold');
                    doc.text('Execution Steps:', margin + 8, currentY);
                    doc.setFont(undefined, 'normal');
                    currentY += 5;
                    const passos = doc.splitTextToSize(c.passos, contentWidth - 16);
                    doc.setFontSize(9);
                    doc.text(passos, margin + 12, currentY);
                    currentY += passos.length * 4.5;
                }

                // Resultado Esperado
                if (c.resultadoEsperado) {
                    currentY += 3;
                    doc.setFontSize(9);
                    doc.setFont(undefined, 'bold');
                    doc.setTextColor(colors.success[0], colors.success[1], colors.success[2]);
                    doc.text('Expected Result:', margin + 8, currentY);
                    doc.setTextColor(0, 0, 0);
                    doc.setFont(undefined, 'normal');
                    currentY += 5;
                    const resultado = doc.splitTextToSize(c.resultadoEsperado, contentWidth - 16);
                    doc.setFontSize(9);
                    doc.text(resultado, margin + 12, currentY);
                    currentY += resultado.length * 4.5;
                }

                // Gherkin (com formatação especial)
                if (c.gherkin) {
                    currentY += 3;
                    
                    // Calcula altura do Gherkin antes de renderizar
                    doc.setFontSize(8); // Usa fonte do Gherkin para cálculo preciso
                    const gherkinText = doc.splitTextToSize(c.gherkin, contentWidth - 20);
                    const gherkinHeight = gherkinText.length * 4.5 + 3;
                    const gherkinTotalHeight = 5 + gherkinHeight + 2; // Label (5) + conteúdo + espaçamento (2)
                    
                    // Verifica se o Gherkin cabe na página atual
                    // Se não couber, adiciona nova página
                    if (currentY + gherkinTotalHeight > pageHeight - margin) {
                        doc.addPage();
                        currentY = 20; // Reposiciona no topo da nova página
                    }
                    
                    doc.setFontSize(9);
                    doc.setFont(undefined, 'bold');
                    doc.text('Gherkin:', margin + 8, currentY);
                    doc.setFont(undefined, 'normal');
                    currentY += 5;
                    
                    // Fundo para código Gherkin
                    doc.setFillColor(248, 250, 252);
                    doc.setDrawColor(226, 232, 240);
                    doc.roundedRect(margin + 10, currentY - 3, contentWidth - 20, gherkinHeight, 1, 1, 'FD');
                    
                    doc.setFontSize(8);
                    doc.setTextColor(75, 85, 99);
                    doc.text(gherkinText, margin + 14, currentY);
                    doc.setTextColor(0, 0, 0);
                    currentY += gherkinHeight + 2;
                }

                // Observação
                if (c.observacao) {
                    currentY += 3;
                    
                    // Calcula altura da observação antes de renderizar
                    doc.setFontSize(9);
                    const observacaoText = `Note: ${c.observacao}`;
                    const observacaoWidth = contentWidth - 16; // Largura disponível (margin + 8 de cada lado)
                    const observacaoLines = doc.splitTextToSize(observacaoText, observacaoWidth);
                    const observacaoHeight = observacaoLines.length * 4.5;
                    
                    // Verifica se a observação cabe na página atual
                    if (currentY + observacaoHeight > pageHeight - margin) {
                        doc.addPage();
                        currentY = 20;
                    }
                    
                    doc.setFont(undefined, 'italic');
                    doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                    doc.text(observacaoLines, margin + 8, currentY);
                    doc.setFont(undefined, 'normal');
                    doc.setTextColor(0, 0, 0);
                    currentY += observacaoHeight + 3;
                }

                // Links de Evidência (com verificação de quebra de página)
                const evidencias = normalizarEvidencias(c.evidencias || c.evidencia);
                const linksEvidencia = evidencias.filter(e => e.tipo === 'link');
                if (linksEvidencia.length > 0) {
                    currentY += 3;
                    
                    // Verifica se precisa de nova página antes de renderizar links
                    if (currentY > pageHeight - 50) {
                        doc.addPage();
                        currentY = 20;
                    }
                    
                    doc.setFontSize(9);
                    doc.setFont(undefined, 'bold');
                    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
                    doc.text('Evidence Links:', margin + 8, currentY);
                    doc.setFont(undefined, 'normal');
                    currentY += 6;
                    
                    linksEvidencia.forEach((link, linkIdx) => {
                        // Verifica se precisa de nova página antes de cada link
                        if (currentY > pageHeight - 40) {
                            doc.addPage();
                            currentY = 20;
                        }
                        
                        // Nome do link (se houver e for diferente da URL)
                        if (link.nome && link.nome !== link.dados) {
                            // Verifica se precisa de nova página antes do nome
                            if (currentY > pageHeight - 35) {
                                doc.addPage();
                                currentY = 20;
                            }
                            doc.setFontSize(8);
                            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                            doc.text(`${linkIdx + 1}. ${link.nome}:`, margin + 10, currentY);
                            currentY += 4.5;
                        }
                        
                        // Calcula quantas linhas o link vai ocupar
                        doc.setFontSize(8);
                        const linkWidth = contentWidth - 20; // Largura disponível para o link
                        // Garante que o link tenha dados válidos
                        const linkUrl = link.dados || link.url || link.link || '';
                        if (linkUrl) {
                            const linkLines = doc.splitTextToSize(linkUrl, linkWidth);
                            const linkHeight = linkLines.length * 4.5;
                            
                            // Verifica se o link cabe na página atual
                            if (currentY + linkHeight > pageHeight - margin) {
                                doc.addPage();
                                currentY = 20;
                            }
                            
                            // URL do link
                            doc.setFontSize(8);
                            doc.setTextColor(59, 130, 246); // Azul para links
                            doc.text(linkLines, margin + 10, currentY);
                            currentY += linkHeight + 3;
                        } else {
                            // Se não houver URL, mostra mensagem
                            doc.setFontSize(8);
                            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                            doc.text('(Link not available)', margin + 10, currentY);
                            currentY += 4.5;
                        }
                        doc.setTextColor(0, 0, 0);
                    });
                }

                yPos = currentY + 10;
            });

            const pdfBlob = doc.output('blob');
            const pdfFileName = `Cenario-Teste-${sanitizeFileName(tarefa.titulo)}.pdf`;
            folder.file(pdfFileName, pdfBlob);
        }

        // 2. Adiciona evidências ao ZIP
        const evidenciasFolder = folder.folder('evidencias');
        for (const [cIdx, c] of tarefa.cenarios.entries()) {
            const evidencias = normalizarEvidencias(c.evidencias || c.evidencia);
            for (const [evIdx, evidencia] of evidencias.entries()) {
                if (evidencia.tipo === 'arquivo') {
                    try {
                        const isVideo = evidencia.tipoArquivo === 'video';
                        const ext = isVideo ? 'mp4' : (evidencia.nome.includes('jpeg') || evidencia.nome.includes('jpg') ? 'jpg' : 'png');
                        let blob;
                        
                        // Se é URL do Storage, baixa a imagem
                        if (imageUploadService.isStorageURL(evidencia.dados)) {
                            const response = await fetch(evidencia.dados);
                            blob = await response.blob();
                        } else if (imageUploadService.isBase64(evidencia.dados)) {
                            // Se é base64, converte para blob
                            blob = dataURLtoBlob(evidencia.dados);
                        } else {
                            // Fallback: tenta baixar se for URL válida
                            try {
                                const response = await fetch(evidencia.dados);
                                blob = await response.blob();
                            } catch {
                                console.warn(`Não foi possível baixar evidência: ${evidencia.nome}`);
                                continue;
                            }
                        }
                        
                        const fileName = evidencia.nome || `evidencia-${c.id}-${cIdx + 1}-${evIdx + 1}.${ext}`;
                        evidenciasFolder.file(fileName, blob);
                    } catch (error) {
                        console.error(`Erro ao processar evidência ${evidencia.nome}:`, error);
                        // Continua com outras evidências mesmo se uma falhar
                    }
                } else if (evidencia.tipo === 'link') {
                    // Cria arquivo de texto com o link
                    const titulo = evidencia.titulo || evidencia.nome || 'Link';
                    const linkContent = `Evidence Link\n\nTitle: ${titulo}\nURL: ${evidencia.dados}\nScenario: ${c.id}`;
                    evidenciasFolder.file(`link-evidencia-${c.id}-${cIdx + 1}-${evIdx + 1}.txt`, linkContent);
                }
            }
        }

        // 3. Adiciona JSON com dados completos
        const dadosExport = {
            sprint: { id: sprint.id, nome: sprint.nome },
            tarefa: { id: tarefa.id, titulo: tarefa.titulo },
            cenarios: tarefa.cenarios.map(c => {
                const evidencias = normalizarEvidencias(c.evidencias || c.evidencia);
                return {
                    id: c.id,
                    funcionalidade: c.funcionalidade || '',
                    titulo: c.titulo || '',
                    passos: c.passos || '',
                    resultadoEsperado: c.resultadoEsperado || '',
                    gherkin: c.gherkin || '',
                    status: c.status || 'Pendente',
                    observacao: c.observacao || '',
                    evidencias: evidencias,
                    temEvidencia: evidencias.length > 0
                };
            }),
            exportadoEm: new Date().toISOString(),
            exportadoPor: currentUser ? currentUser.email : 'Desconhecido'
        };
        const json = JSON.stringify(dadosExport, null, 2);
        folder.file('dados-completos.json', json);

        // 4. Gera e baixa o ZIP
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${zipFileName}.zip`;
        a.click();
        URL.revokeObjectURL(url);

        mostrarModalSucesso('Exportação realizada com sucesso!');
    } catch (e) {
        console.error('Erro ao exportar tarefa:', e);
        mostrarModalErro('Não foi possível exportar a tarefa.');
    }
}

// ===============================
// Exportação de Tarefa apenas em PDF (sem ZIP)
// ===============================
const exportarTarefaPDF = (sprintId, tarefaId) => {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        mostrarModalErro('Sprint não encontrada.');
        return;
    }
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa || !tarefa.cenarios || tarefa.cenarios.length === 0) {
        mostrarModalAviso('Esta tarefa não possui cenários para exportar.', 'Nenhum cenário');
        return;
    }

    // Verifica se jsPDF está disponível
    if (!window.jspdf || !window.jspdf.jsPDF) {
        mostrarModalErro('Biblioteca jsPDF não carregada. Não é possível exportar PDF.', 'Erro ao exportar');
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        let yPos = 20;
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;
        const margin = 14;
        const contentWidth = pageWidth - (margin * 2);

        // Cores do tema (em RGB para jsPDF)
        const colors = {
            primary: [79, 70, 229],      // Indigo
            primaryLight: [99, 102, 241], // Indigo mais claro
            success: [34, 197, 94],      // Verde
            danger: [239, 68, 68],       // Vermelho
            warning: [234, 179, 8],      // Amarelo
            gray: [107, 114, 128],       // Cinza
            lightGray: [243, 244, 246],  // Cinza claro
            dark: [31, 41, 55]           // Escuro
        };

        // Cabeçalho estilizado alinhado
        doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
        doc.rect(0, 0, pageWidth, 55, 'F');

        // Centraliza o título principal no topo
        doc.setFontSize(22);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text('Test scenario', pageWidth / 2, 20, { align: 'center' });

        // Sprint centralizado abaixo do título
        doc.setFontSize(12);
        doc.setFont(undefined, 'normal');
        doc.text(`Sprint: ${sprint.nome}`, pageWidth / 2, 33, { align: 'center' });

        // Alinhar "Task: ..." ao centro
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        const tarefaLabel = 'Task: ';
        const tarefaLabelWidth = doc.getTextWidth(tarefaLabel);
        const maxTarefaWidth = pageWidth - margin * 2 - tarefaLabelWidth;
        const tarefaTituloLines = doc.splitTextToSize(tarefa.titulo, maxTarefaWidth);

        // Monta linha única com label + título (primeira linha)
        let tarefaLines = [];
        if (tarefaTituloLines.length > 0) {
            tarefaLines.push(tarefaLabel + tarefaTituloLines[0]);
            // Demais linhas só com continuação do título
            for (let i = 1; i < tarefaTituloLines.length && i < 2; i++) {
                tarefaLines.push(tarefaTituloLines[i]);
            }
        } else {
            tarefaLines.push(tarefaLabel);
        }

        // Centraliza as linhas de "Tarefa" abaixo do Sprint
        let tarefaStartY = 43;
        for (let i = 0; i < tarefaLines.length; i++) {
            doc.text(tarefaLines[i], pageWidth / 2, tarefaStartY + i * 5, { align: 'center' });
        }
        
        // Restaura cor padrão
        doc.setTextColor(0, 0, 0);
        
        // Linha divisória
        const linhaDivisoriaY = tarefaTituloLines.length > 1 ? 60 : 55;
        doc.setDrawColor(colors.primaryLight[0], colors.primaryLight[1], colors.primaryLight[2]);
        doc.setLineWidth(1);
        doc.line(margin, linhaDivisoriaY, pageWidth - margin, linhaDivisoriaY);

        yPos = linhaDivisoriaY + 8;

        // Informações da exportação
        doc.setFontSize(9);
        doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
        doc.text(`Exported on: ${new Date().toLocaleString('en-US')}`, margin, yPos);
        yPos += 12;

        // Lista de cenários (reutiliza a mesma lógica da função exportarTarefa)
        tarefa.cenarios.forEach((c, idx) => {
            // Cada cenário começa em uma nova página (exceto o primeiro se houver espaço)
            if (idx > 0 || yPos > pageHeight - 60) {
                doc.addPage();
                yPos = 20;
            }

            // Calcula altura estimada do conteúdo
            doc.setFontSize(9);
            let estimatedHeight = 15; // Base: ID, status
            
            // Título (com quebra de linha)
            doc.setFontSize(13);
            const tituloComNumeroCalc2 = `${idx + 1}. ${c.titulo || 'No title'}`;
            const tituloWidthCalc2 = contentWidth - 20;
            const tituloLinesCalc2 = doc.splitTextToSize(tituloComNumeroCalc2, tituloWidthCalc2);
            estimatedHeight += tituloLinesCalc2.length * 6 + 2;
            doc.setFontSize(9);
            
            if (c.funcionalidade) {
                const funcText = doc.splitTextToSize(c.funcionalidade, contentWidth - 16);
                estimatedHeight += 10 + (funcText.length * 4.5);
            } else {
                estimatedHeight += 10;
            }
            
            if (c.passos) {
                const passos = doc.splitTextToSize(c.passos, contentWidth - 16);
                estimatedHeight += 8 + (passos.length * 4.5);
            }
            
            if (c.resultadoEsperado) {
                const resultado = doc.splitTextToSize(c.resultadoEsperado, contentWidth - 16);
                estimatedHeight += 8 + (resultado.length * 4.5);
            }
            
            if (c.gherkin) {
                doc.setFontSize(8);
                const gherkinText = doc.splitTextToSize(c.gherkin, contentWidth - 20);
                estimatedHeight += 8 + (gherkinText.length * 4.5) + 3;
                doc.setFontSize(9);
            }
            
            if (c.observacao) estimatedHeight += 8;
            
            // Links de evidência (com cálculo preciso)
            const evidenciasParaCalc = normalizarEvidencias(c.evidencias || c.evidencia);
            const linksEvidenciaParaCalc = evidenciasParaCalc.filter(e => e.tipo === 'link');
            if (linksEvidenciaParaCalc.length > 0) {
                estimatedHeight += 12; // Label + espaçamento
                linksEvidenciaParaCalc.forEach(link => {
                    const linkWidth = contentWidth - 20;
                    const linkLines = doc.splitTextToSize(link.dados || '', linkWidth);
                    estimatedHeight += linkLines.length * 4.5 + 3;
                    if (link.nome && link.nome !== link.dados) {
                        estimatedHeight += 4.5; // Altura do nome
                    }
                });
            }

            const startY = yPos - 10;

            // Linha lateral colorida
            doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
            doc.rect(margin - 2, startY, 4, estimatedHeight, 'F');

            // Borda superior e inferior sutis
            doc.setDrawColor(colors.lightGray[0], colors.lightGray[1], colors.lightGray[2]);
            doc.setLineWidth(0.5);
            doc.line(margin - 2, startY, pageWidth - margin + 2, startY);
            doc.line(margin - 2, startY + estimatedHeight, pageWidth - margin + 2, startY + estimatedHeight);

            let currentY = yPos;

            // Título do cenário (com quebra de linha automática)
            doc.setFontSize(13);
            doc.setFont(undefined, 'bold');
            doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
            const tituloComNumero = `${idx + 1}. ${c.titulo || 'Sem título'}`;
            const tituloWidth = contentWidth - 20; // Largura disponível para o título
            const tituloLines = doc.splitTextToSize(tituloComNumero, tituloWidth);
            const tituloHeight = tituloLines.length * 6; // Altura estimada do título
            
            // Verifica se o título cabe na página atual
            if (currentY + tituloHeight > pageHeight - margin - 30) {
                doc.addPage();
                currentY = 20;
            }
            
            doc.text(tituloLines, margin + 8, currentY);
            currentY += tituloHeight + 2;

            // ID
            doc.setFontSize(8);
            doc.setFont(undefined, 'normal');
            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
            doc.text(`ID: ${c.id}`, margin + 8, currentY);
            currentY += 6;

            // Status
            const status = c.status || 'Pendente';
            doc.setFontSize(8);
            let statusColor = colors.gray;
            if (status.toLowerCase().includes('aprovado')) statusColor = colors.success;
            else if (status.toLowerCase().includes('falhou')) statusColor = colors.danger;
            else if (status.toLowerCase().includes('progresso')) statusColor = colors.primary;
            else statusColor = colors.warning;
            
            doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
            doc.text(`Status: ${status}`, margin + 8, currentY);
            currentY += 6;
            doc.setTextColor(0, 0, 0);

            // Funcionalidade
            doc.setFontSize(9);
            doc.setFont(undefined, 'bold');
            doc.text('Functionality:', margin + 8, currentY);
            doc.setFont(undefined, 'normal');
            currentY += 5;
            
            if (c.funcionalidade) {
                const funcText = doc.splitTextToSize(c.funcionalidade, contentWidth - 16);
                doc.setFontSize(9);
                doc.text(funcText, margin + 12, currentY);
                currentY += funcText.length * 4.5;
            } else {
                doc.setFontSize(9);
                doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                doc.text('N/A', margin + 12, currentY);
                doc.setTextColor(0, 0, 0);
                currentY += 4.5;
            }

            // Passos
            if (c.passos) {
                currentY += 3;
                doc.setFontSize(9);
                doc.setFont(undefined, 'bold');
                doc.text('Execution Steps:', margin + 8, currentY);
                doc.setFont(undefined, 'normal');
                currentY += 5;
                const passos = doc.splitTextToSize(c.passos, contentWidth - 16);
                doc.setFontSize(9);
                doc.text(passos, margin + 12, currentY);
                currentY += passos.length * 4.5;
            }

            // Resultado Esperado
            if (c.resultadoEsperado) {
                currentY += 3;
                doc.setFontSize(9);
                doc.setFont(undefined, 'bold');
                doc.setTextColor(colors.success[0], colors.success[1], colors.success[2]);
                doc.text('Expected Result:', margin + 8, currentY);
                doc.setTextColor(0, 0, 0);
                doc.setFont(undefined, 'normal');
                currentY += 5;
                const resultado = doc.splitTextToSize(c.resultadoEsperado, contentWidth - 16);
                doc.setFontSize(9);
                doc.text(resultado, margin + 12, currentY);
                currentY += resultado.length * 4.5;
            }

            // Gherkin
            if (c.gherkin) {
                currentY += 3;
                
                doc.setFontSize(8);
                const gherkinText = doc.splitTextToSize(c.gherkin, contentWidth - 20);
                const gherkinHeight = gherkinText.length * 4.5 + 3;
                const gherkinTotalHeight = 5 + gherkinHeight + 2;
                
                if (currentY + gherkinTotalHeight > pageHeight - margin) {
                    doc.addPage();
                    currentY = 20;
                }
                
                doc.setFontSize(9);
                doc.setFont(undefined, 'bold');
                doc.text('Gherkin:', margin + 8, currentY);
                doc.setFont(undefined, 'normal');
                currentY += 5;
                
                doc.setFillColor(248, 250, 252);
                doc.setDrawColor(226, 232, 240);
                doc.roundedRect(margin + 10, currentY - 3, contentWidth - 20, gherkinHeight, 1, 1, 'FD');
                
                doc.setFontSize(8);
                doc.setTextColor(75, 85, 99);
                doc.text(gherkinText, margin + 14, currentY);
                doc.setTextColor(0, 0, 0);
                currentY += gherkinHeight + 2;
            }

            // Observação
            if (c.observacao) {
                currentY += 3;
                
                // Calcula altura da observação antes de renderizar
                doc.setFontSize(9);
                const observacaoText = `Note: ${c.observacao}`;
                const observacaoWidth = contentWidth - 16; // Largura disponível (margin + 8 de cada lado)
                const observacaoLines = doc.splitTextToSize(observacaoText, observacaoWidth);
                const observacaoHeight = observacaoLines.length * 4.5;
                
                // Verifica se a observação cabe na página atual
                if (currentY + observacaoHeight > pageHeight - margin) {
                    doc.addPage();
                    currentY = 20;
                }
                
                doc.setFont(undefined, 'italic');
                doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                doc.text(observacaoLines, margin + 8, currentY);
                doc.setFont(undefined, 'normal');
                doc.setTextColor(0, 0, 0);
                currentY += observacaoHeight + 3;
            }

            // Links de Evidência (com verificação de quebra de página)
            const evidencias = normalizarEvidencias(c.evidencias || c.evidencia);
            const linksEvidencia = evidencias.filter(e => e.tipo === 'link');
            if (linksEvidencia.length > 0) {
                currentY += 3;
                
                // Verifica se precisa de nova página antes de renderizar links
                if (currentY > pageHeight - 50) {
                    doc.addPage();
                    currentY = 20;
                }
                
                doc.setFontSize(9);
                doc.setFont(undefined, 'bold');
                doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
                doc.text('Evidence Links:', margin + 8, currentY);
                doc.setFont(undefined, 'normal');
                currentY += 6;
                
                linksEvidencia.forEach((link, linkIdx) => {
                    // Verifica se precisa de nova página antes de cada link
                    if (currentY > pageHeight - 40) {
                        doc.addPage();
                        currentY = 20;
                    }
                    
                    // Título do link (obrigatório)
                    const titulo = link.titulo || link.nome || 'Evidence link';
                    // Verifica se precisa de nova página antes do título
                    if (currentY > pageHeight - 35) {
                        doc.addPage();
                        currentY = 20;
                    }
                    doc.setFontSize(8);
                    doc.setFont(undefined, 'bold');
                    doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                    doc.text(`${linkIdx + 1}. ${titulo}:`, margin + 10, currentY);
                    currentY += 4.5;
                    doc.setFont(undefined, 'normal');
                    
                    // Calcula quantas linhas o link vai ocupar
                    doc.setFontSize(8);
                    const linkWidth = contentWidth - 20; // Largura disponível para o link
                    // Garante que o link tenha dados válidos
                    const linkUrl = link.dados || link.url || link.link || '';
                    if (linkUrl) {
                        const linkLines = doc.splitTextToSize(linkUrl, linkWidth);
                        const linkHeight = linkLines.length * 4.5;
                        
                        // Verifica se o link cabe na página atual
                        if (currentY + linkHeight > pageHeight - margin) {
                            doc.addPage();
                            currentY = 20;
                        }
                        
                        // URL do link
                        doc.setFontSize(8);
                        doc.setTextColor(59, 130, 246); // Azul para links
                        doc.text(linkLines, margin + 10, currentY);
                        currentY += linkHeight + 3;
                    } else {
                        // Se não houver URL, mostra mensagem
                        doc.setFontSize(8);
                        doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                        doc.text('(Link not available)', margin + 10, currentY);
                        currentY += 4.5;
                    }
                    doc.setTextColor(0, 0, 0);
                });
            }

            yPos = currentY + 10;
        });

        // Adiciona numeração de páginas
        const totalPages = doc.internal.pages.length - 1;
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
            doc.text(
                `Page ${i} of ${totalPages}`,
                pageWidth / 2,
                pageHeight - 10,
                { align: 'center' }
            );
        }

        // Baixa o PDF
        const pdfFileName = `Cenarios-Teste-${sanitizeFileName(sprint.nome)}-${sanitizeFileName(tarefa.titulo)}.pdf`;
        doc.save(pdfFileName);

        mostrarModalSucesso(`PDF exportado com sucesso!\n\n${tarefa.cenarios.length} cenário(s) exportado(s).`, 'Exportação Concluída');
    } catch (error) {
        console.error('Erro ao exportar PDF da tarefa:', error);
        mostrarModalErro('Não foi possível exportar o PDF da tarefa. Verifique a console para mais detalhes.');
    }
};

// ===============================
// Exportação de Cenários para Azure DevOps (CSV) via módulo
// ===============================
import { exportarCenariosParaAzureDevOps as exportarCenariosParaAzureDevopsModule, exportarCenariosParaImportacaoControlQA } from './js/modules/export/index.js';

async function exportarCenariosParaAzureDevOps(sprintId, tarefaId) {
    await exportarCenariosParaAzureDevopsModule(sprintId, tarefaId, getSprint, getTarefa);
}

async function exportarCenariosParaImportacaoControlQAWrapper(sprintId, tarefaId) {
    await exportarCenariosParaImportacaoControlQA(sprintId, tarefaId, getSprint, getTarefa);
}

async function exportarTodosCenariosSprint(sprintId) {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        mostrarModalErro('Sprint não encontrada.');
        return;
    }
    
    // Coleta todos os cenários da sprint
    const todosCenarios = [];
    sprint.tarefas.forEach(tarefa => {
        if (tarefa.cenarios && tarefa.cenarios.length > 0) {
            tarefa.cenarios.forEach(cenario => {
                todosCenarios.push({
                    ...cenario,
                    tarefaTitulo: tarefa.titulo,
                    tarefaId: tarefa.id
                });
            });
        }
    });
    
    if (todosCenarios.length === 0) {
        mostrarModalAviso('Esta sprint não possui cenários para exportar.', 'Nenhum cenário');
        return;
    }
    
    // Confirmação
    if (!confirm(`Deseja exportar ${todosCenarios.length} cenário(s) de toda a sprint para Azure DevOps?\n\nSerá gerado um arquivo CSV para importação.`)) {
        return;
    }
    
    try {
        // Headers do CSV
        const headers = ['Work Item Type', 'Title', 'Description', 'Steps', 'Expected Result', 'Tags', 'Area Path'];
        const rows = [];
        
        todosCenarios.forEach(cenario => {
            const title = escapeCsvField(cenario.titulo || 'Sem Título');
            
            let description = `Tarefa: ${escapeCsvField(cenario.tarefaTitulo || '')}`;
            if (cenario.funcionalidade) {
                description += ` | Funcionalidade: ${escapeCsvField(cenario.funcionalidade)}`;
            }
            if (cenario.gherkin) {
                description += `\n\n${escapeCsvField(cenario.gherkin)}`;
            }
            
            let steps = '';
            if (cenario.passos) {
                const passosTexto = cenario.passos.trim();
                if (passosTexto.match(/^\d+[\.\)]/)) {
                    steps = escapeCsvField(passosTexto);
                } else {
                    const linhas = passosTexto.split('\n').filter(l => l.trim());
                    steps = escapeCsvField(linhas.map((l, i) => `${i + 1}. ${l.trim()}`).join('\n'));
                }
            }
            
            const expectedResult = escapeCsvField(cenario.resultadoEsperado || cenario.resultado || '');
            const tags = `Test; ${cenario.status || 'Pendente'}; Sprint: ${escapeCsvField(sprint.nome)}`;
            const areaPath = '';
            
            rows.push([
                'Test Case',
                title,
                description,
                steps,
                expectedResult,
                tags,
                areaPath
            ]);
        });
        
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const sprintNome = sanitizeFileName(sprint.nome);
        const dataStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const filename = `cenarios-azure-devops-sprint-${sprintNome}-${dataStr}.csv`;
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        
        mostrarModalSucesso(`CSV exportado com sucesso!\n\n${todosCenarios.length} cenário(s) exportado(s).\n\nImporte o arquivo no Azure DevOps usando a opção "Import Work Items" (CSV).`, 'Exportação concluída');
    } catch (error) {
        console.error('Erro ao exportar sprint para Azure DevOps:', error);
        mostrarModalErro('Erro ao exportar para Azure DevOps. Verifique o console para mais detalhes.');
    }
}

/**
 * Exibe modal de suporte para registro quando usuário não encontrado
 */
function exibirModalSuporteRegistro() {
    const modal = document.getElementById('modal-suporte-registro');
    const emailLink = document.getElementById('modal-suporte-email-link');
    
    if (!modal || !emailLink) {
        console.warn('Elementos do modal de suporte não encontrados');
        return;
    }
    
    // Preenche o email de suporte
    emailLink.textContent = SUPPORT_EMAIL;
    emailLink.href = `mailto:${SUPPORT_EMAIL}?subject=Solicitação de Registro - ControlQA&body=Olá,%0D%0A%0D%0AGostaria de solicitar o registro de uma nova conta no sistema ControlQA.%0D%0A%0D%0AAtenciosamente`;
    
    // Exibe o modal
    modal.classList.remove('hidden');
}

/**
 * Fecha o modal de suporte para registro
 */
function fecharModalSuporteRegistro() {
    const modal = document.getElementById('modal-suporte-registro');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// ===============================
// Event Listeners
// ===============================

document.addEventListener('DOMContentLoaded', () => {
    
    // Inicializa error handler global
    setupGlobalErrorHandler();
    
    // Precarrega módulos críticos após um pequeno delay
    setTimeout(() => {
        preloadCriticalModules().catch(err => {
            console.warn('Erro ao precarregar módulos críticos:', err);
        });
    }, 1000);
    
    // Garantir que sidebar e header estão ocultos inicialmente (antes da autenticação)
    const sidebar = document.getElementById('sidebar-navigation');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const header = document.querySelector('header');
    
    if (sidebar) {
        sidebar.classList.add('hidden');
        sidebar.classList.remove('sidebar-open');
    }
    if (sidebarOverlay) {
        sidebarOverlay.classList.add('hidden');
    }
    if (header) {
        header.classList.add('hidden');
    }
    
    // Garantir que apenas a view-login está visível quando não autenticado
    const viewLogin = document.getElementById('view-login');
    const viewApp = document.getElementById('view-app');
    const viewDashboard = document.getElementById('view-dashboard');
    const viewCenarios = document.getElementById('view-cenarios');
    const viewEditarCenario = document.getElementById('view-editar-cenario');
    const viewEditorDocumentos = document.getElementById('view-editor-documentos');
    const viewBibliotecaDocumentos = document.getElementById('view-biblioteca-documentos');
    const viewSignup = document.getElementById('view-signup');
    const viewForgotPassword = document.getElementById('view-forgot-password');
    const viewResetPassword = document.getElementById('view-reset-password');
    
    // Se não há usuário autenticado, mostrar apenas login
    if (!currentUser) {
        if (viewLogin) viewLogin.classList.remove('hidden');
        if (viewApp) viewApp.classList.add('hidden');
        if (viewDashboard) viewDashboard.classList.add('hidden');
        if (viewCenarios) viewCenarios.classList.add('hidden');
        if (viewEditarCenario) viewEditarCenario.classList.add('hidden');
        if (viewEditorDocumentos) viewEditorDocumentos.classList.add('hidden');
        if (viewBibliotecaDocumentos) viewBibliotecaDocumentos.classList.add('hidden');
        if (viewSignup) viewSignup.classList.add('hidden');
        if (viewForgotPassword) viewForgotPassword.classList.add('hidden');
        if (viewResetPassword) viewResetPassword.classList.add('hidden');
    }
    
    // 1. INICIALIZAÇÃO: subscribeToSprints será chamado após autenticação em onAuthStateChanged
    // Não chama aqui para evitar problemas de timing com currentUserProfile

    // Preenche email de suporte na tela de login
    const loginSupportEmail = document.getElementById('login-support-email');
    if (loginSupportEmail) {
        loginSupportEmail.textContent = SUPPORT_EMAIL;
    }

    // 1.5. Eventos de Autenticação
    // Formulário de Login
    const formLogin = document.getElementById('form-login');
    
    if (formLogin) {
        formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            const errorDiv = document.getElementById('login-error');
            const btnLogin = document.getElementById('btn-login');
            const btnLoginText = document.getElementById('btn-login-text');
            const btnLoginSpinner = document.getElementById('btn-login-spinner');
            const btnSignup = document.getElementById('btn-signup');
            const btnGoogle = document.getElementById('btn-google');
            
            // Limpa erro anterior
            if (errorDiv) {
                errorDiv.classList.add('hidden');
                errorDiv.textContent = '';
            }
            
            // Validação básica
            if (!email || !password) {
                if (errorDiv) {
                    errorDiv.textContent = 'Por favor, preencha todos os campos.';
                    errorDiv.classList.remove('hidden');
                }
                return;
            }
            
            // Mostra loading e desabilita botões
            if (btnLogin) {
                btnLogin.disabled = true;
                if (btnLoginText) btnLoginText.textContent = 'Entrando...';
                if (btnLoginSpinner) btnLoginSpinner.classList.remove('hidden');
            }
            if (btnSignup) btnSignup.disabled = true;
            if (btnGoogle) btnGoogle.disabled = true;
            
            try {
                // IMPORTANTE: Configura persistência ANTES do login
                // Sempre usa sessão (não persiste após fechar navegador)
                await setPersistence(auth, browserSessionPersistence);
                
                // Usa authService se disponível (via window ou variável local), senão usa implementação legada
                const authSvc = window.authService || authService;
                if (authSvc && authSvc.login) {
                    await authSvc.login(email, password, false);
                } else {
                    // Fallback para implementação legada
                    await signInWithEmailAndPassword(auth, email, password);
                }
                // onAuthStateChanged cuidará do redirecionamento
            } catch (error) {
                // Sanitiza erro antes de logar para não expor dados sensíveis
                const { sanitizeError } = await import('./js/utils/helpers.js').catch(() => ({ sanitizeError: (e) => ({ message: e.message, code: e.code }) }));
                console.error('Erro ao fazer login:', sanitizeError(error));
                if (errorDiv) {
                    let errorMessage = 'Erro ao fazer login. Tente novamente.';
                    let mostrarModalSuporte = false;
                    
                    // Verifica código de erro (quando disponível - erro direto do Firebase)
                    if (error.code === 'auth/user-not-found') {
                        errorMessage = 'Usuário não encontrado. Verifique o email.';
                        mostrarModalSuporte = true;
                    } else if (error.code === 'auth/invalid-credential') {
                        errorMessage = 'Email ou senha incorretos.';
                        mostrarModalSuporte = true;
                    } else if (error.code === 'auth/wrong-password') {
                        errorMessage = 'Senha incorreta.';
                    } else if (error.code === 'auth/invalid-email') {
                        errorMessage = 'Email inválido.';
                    } else if (error.code === 'auth/network-request-failed') {
                        errorMessage = 'Erro de conexão. Verifique sua internet.';
                    } else if (error.code === 'auth/too-many-requests') {
                        errorMessage = 'Muitas tentativas. Tente novamente mais tarde.';
                    } else if (error.message) {
                        // Quando o erro vem do AuthService.handleAuthError, verifica a mensagem
                        errorMessage = error.message;
                        
                        // Verifica se a mensagem indica usuário não encontrado ou credenciais inválidas
                        if (errorMessage.includes('Usuário não encontrado') || 
                            errorMessage.includes('Email ou senha incorretos')) {
                            mostrarModalSuporte = true;
                        }
                    }
                    
                    errorDiv.textContent = errorMessage;
                    errorDiv.classList.remove('hidden');
                    
                    // Exibe modal de suporte se usuário não encontrado
                    if (mostrarModalSuporte) {
                        exibirModalSuporteRegistro();
                    }
                }
            } finally {
                // Restaura botões
                if (btnLogin) {
                    btnLogin.disabled = false;
                    if (btnLoginText) btnLoginText.textContent = 'Entrar';
                    if (btnLoginSpinner) btnLoginSpinner.classList.add('hidden');
                }
                if (btnSignup) btnSignup.disabled = false;
                if (btnGoogle) btnGoogle.disabled = false;
            }
        });
    }
    
    // Botão Login com Google
    const btnGoogle = document.getElementById('btn-google');
    if (btnGoogle) {
        btnGoogle.addEventListener('click', async () => {
            const errorDiv = document.getElementById('login-error');
            const btnLogin = document.getElementById('btn-login');
            const btnGoogleText = document.getElementById('btn-google-text');
            const btnGoogleSpinner = document.getElementById('btn-google-spinner');
            
            // Limpa erro anterior
            if (errorDiv) {
                errorDiv.classList.add('hidden');
                errorDiv.textContent = '';
            }
            
            // Mostra loading e desabilita botões
            if (btnGoogle) {
                btnGoogle.disabled = true;
                if (btnGoogleText) btnGoogleText.textContent = 'Conectando...';
                if (btnGoogleSpinner) btnGoogleSpinner.classList.remove('hidden');
            }
            if (btnLogin) btnLogin.disabled = true;
            
            try {
                // Usa authService se disponível (via window ou variável local), senão usa implementação legada
                const authSvc = window.authService || authService;
                if (authSvc && authSvc.loginWithGoogle) {
                    await authSvc.loginWithGoogle();
                } else {
                    // Fallback para implementação legada
                    const provider = new GoogleAuthProvider();
                    await signInWithPopup(auth, provider);
                }
                // onAuthStateChanged cuidará do redirecionamento
            } catch (error) {
                console.error('Erro ao fazer login com Google:', error);
                if (errorDiv) {
                    let errorMessage = 'Erro ao fazer login com Google.';
                    if (error.code === 'auth/popup-closed-by-user') {
                        errorMessage = 'Login cancelado pelo usuário.';
                    } else if (error.code === 'auth/unauthorized-domain') {
                        errorMessage = 'Domínio não autorizado. Use email/senha para login.';
                    } else if (error.code === 'auth/popup-blocked') {
                        errorMessage = 'Popup bloqueado. Permita popups para este site.';
                    } else if (error.code === 'auth/network-request-failed') {
                        errorMessage = 'Erro de conexão. Verifique sua internet.';
                    } else if (error.message) {
                        errorMessage = error.message;
                    }
                    errorDiv.textContent = errorMessage;
                    errorDiv.classList.remove('hidden');
                }
            } finally {
                // Restaura botões
                if (btnGoogle) {
                    btnGoogle.disabled = false;
                    if (btnGoogleText) btnGoogleText.textContent = 'Entrar com Google';
                    if (btnGoogleSpinner) btnGoogleSpinner.classList.add('hidden');
                }
                if (btnLogin) btnLogin.disabled = false;
            }
        });
    }
    
    // Botão Criar Conta - DESABILITADO: Apenas login permitido para usuários já cadastrados
    // const btnSignup = document.getElementById('btn-signup');
    // if (btnSignup) {
    //     btnSignup.addEventListener('click', () => {
    //         mostrarView('signup');
    //     });
    // }

    // 2. Evento: Compartilhar Sprint
    const btnCompartilharSprint = document.getElementById('btn-compartilhar-sprint');
    if (btnCompartilharSprint) {
        btnCompartilharSprint.addEventListener('click', () => {
            if (!sprintSelecionadaId) {
                mostrarModalAviso('Selecione uma Sprint para compartilhar.', 'Atenção');
                return;
            }
            const sprint = getSprint(sprintSelecionadaId);
            if (!sprint) {
                mostrarModalErro('Sprint não encontrada.');
                return;
            }
            abrirModalCompartilhar('sprint', sprintSelecionadaId, sprint);
        });
    }

    // 3. Evento: Adicionar Sprint → abre modal
    // Event Listeners: Botões de criar sprint
    const btnAdicionarSprint = document.getElementById('btn-adicionar-sprint');
    if (btnAdicionarSprint) {
        btnAdicionarSprint.addEventListener('click', abrirModalSprint);
    }
    
    // Botão criar nova sprint no dashboard
    const btnCriarNovaSprintDashboard = document.getElementById('btn-criar-nova-sprint-dashboard');
    if (btnCriarNovaSprintDashboard) {
        btnCriarNovaSprintDashboard.addEventListener('click', abrirModalSprint);
    }
    
    // Botão criar primeira sprint na mensagem vazia
    const btnCriarPrimeiraSprintDashboard = document.getElementById('btn-criar-primeira-sprint-dashboard');
    if (btnCriarPrimeiraSprintDashboard) {
        btnCriarPrimeiraSprintDashboard.addEventListener('click', abrirModalSprint);
    }
    
    // Função para voltar para App (exatamente como no exemplo)
    window.voltarParaApp = function() {
        const dashboardContainer = document.getElementById('dashboard-sprints-container');
        const painelTarefas = document.getElementById('painel-tarefas');
        
        if (painelTarefas) painelTarefas.classList.add('hidden');
        if (dashboardContainer) dashboardContainer.classList.remove('hidden');
        
        // Limpa seleção
        sprintSelecionadaId = null;
        tarefaSelecionadaId = null;
        if (appState) {
            appState.selectSprint(null);
        }
        
        // Scroll para o topo
        window.scrollTo(0, 0);
        
        renderizarUI();
    };
    
    // Botão voltar para dashboard
    const btnVoltarDashboard = document.getElementById('btn-voltar-dashboard');
    if (btnVoltarDashboard) {
        btnVoltarDashboard.addEventListener('click', voltarParaApp);
    }
    
    // Função auxiliar para atualizar toggle visual
    const atualizarToggleVisual = (btnAtivas, btnLixeira) => {
        if (mostrarLixeira) {
            if (btnLixeira) {
                btnLixeira.style.background = 'var(--color-bg)';
                btnLixeira.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 1px 2px';
                btnLixeira.style.color = 'var(--color-text)';
            }
            if (btnAtivas) {
                btnAtivas.style.background = 'transparent';
                btnAtivas.style.boxShadow = 'none';
                btnAtivas.style.color = 'var(--color-text-secondary)';
            }
        } else {
            if (btnAtivas) {
                btnAtivas.style.background = 'var(--color-bg)';
                btnAtivas.style.boxShadow = 'rgba(15, 15, 15, 0.1) 0px 1px 2px';
                btnAtivas.style.color = 'var(--color-text)';
            }
            if (btnLixeira) {
                btnLixeira.style.background = 'transparent';
                btnLixeira.style.boxShadow = 'none';
                btnLixeira.style.color = 'var(--color-text-secondary)';
            }
        }
    };
    
    // Toggle entre Sprints Ativas e Lixeira (Painel Lateral)
    const btnToggleAtivas = document.getElementById('btn-toggle-ativas');
    const btnToggleLixeira = document.getElementById('btn-toggle-lixeira');
    
    if (btnToggleAtivas && btnToggleLixeira) {
        btnToggleAtivas.addEventListener('click', () => {
            mostrarLixeira = false;
            atualizarToggleVisual(btnToggleAtivas, btnToggleLixeira);
            renderizarSprints();
            renderizarSprintsDashboard();
        });
        
        btnToggleLixeira.addEventListener('click', () => {
            mostrarLixeira = true;
            atualizarToggleVisual(btnToggleAtivas, btnToggleLixeira);
            renderizarSprints();
            renderizarSprintsDashboard();
        });
        
        // Inicializar estado visual
        atualizarToggleVisual(btnToggleAtivas, btnToggleLixeira);
    }
    
    // Toggle entre Sprints Ativas e Lixeira (Dashboard)
    const btnToggleAtivasDashboard = document.getElementById('btn-toggle-ativas-dashboard');
    const btnToggleLixeiraDashboard = document.getElementById('btn-toggle-lixeira-dashboard');
    
    if (btnToggleAtivasDashboard && btnToggleLixeiraDashboard) {
        btnToggleAtivasDashboard.addEventListener('click', () => {
            mostrarLixeira = false;
            atualizarToggleVisual(btnToggleAtivasDashboard, btnToggleLixeiraDashboard);
            atualizarToggleVisual(btnToggleAtivas, btnToggleLixeira); // Sincroniza com painel lateral
            renderizarSprints();
            renderizarSprintsDashboard();
        });
        
        btnToggleLixeiraDashboard.addEventListener('click', () => {
            mostrarLixeira = true;
            atualizarToggleVisual(btnToggleAtivasDashboard, btnToggleLixeiraDashboard);
            atualizarToggleVisual(btnToggleAtivas, btnToggleLixeira); // Sincroniza com painel lateral
            renderizarSprints();
            renderizarSprintsDashboard();
        });
        
        // Inicializar estado visual
        atualizarToggleVisual(btnToggleAtivasDashboard, btnToggleLixeiraDashboard);
    }
    
    // Event delegation para botões de restaurar sprint na lixeira
    const listaSprintsExcluidas = document.getElementById('lista-sprints-excluidas');
    if (listaSprintsExcluidas) {
        listaSprintsExcluidas.addEventListener('click', (e) => {
            const btnRestaurar = e.target.closest('.btn-restaurar-sprint');
            if (btnRestaurar && btnRestaurar.dataset.sprintId) {
                e.stopPropagation();
                restaurarSprint(btnRestaurar.dataset.sprintId);
            }
        });
    }

    // 3.5. Eventos do Modal de Compartilhamento
    // Botão Adicionar Compartilhamento
    const btnAdicionarCompartilhamento = document.getElementById('btn-adicionar-compartilhamento');
    if (btnAdicionarCompartilhamento) {
        btnAdicionarCompartilhamento.addEventListener('click', async () => {
            await adicionarCompartilhamento();
        });
    }
    
    // Botão Fechar Modal de Compartilhamento
    const btnFecharModalCompartilhar = document.getElementById('btn-fechar-modal-compartilhar');
    if (btnFecharModalCompartilhar) {
        btnFecharModalCompartilhar.addEventListener('click', () => {
            const modal = document.getElementById('modal-compartilhar');
            if (modal) {
                modal.classList.add('hidden');
            }
        });
    }
    
    // Fechar modal ao clicar fora dele
    const modalCompartilhar = document.getElementById('modal-compartilhar');
    if (modalCompartilhar) {
        modalCompartilhar.addEventListener('click', (e) => {
            if (e.target === modalCompartilhar) {
                modalCompartilhar.classList.add('hidden');
            }
        });
    }

    // Event Listeners: Modal de Notificação
    // Usa event delegation para garantir que funcione sempre, mesmo se o botão for recriado
    const modalNotificacao = document.getElementById('modal-notificacao');
    if (modalNotificacao) {
        // Event delegation para todos os botões do modal
        modalNotificacao.addEventListener('click', (e) => {
            // Botão OK
            if (e.target.closest('#btn-ok-modal-notificacao')) {
                e.preventDefault();
                e.stopPropagation();
                debugLog('Botão OK do modal clicado (event delegation)');
                fecharModalNotificacao();
                return;
            }
            
            // Botão fechar (X)
            if (e.target.closest('#btn-fechar-modal-notificacao')) {
                e.preventDefault();
                e.stopPropagation();
                debugLog('Botão fechar do modal clicado (event delegation)');
                fecharModalNotificacao();
                return;
            }
            
            // Fechar modal ao clicar fora dele (backdrop)
            if (e.target === modalNotificacao) {
                fecharModalNotificacao();
            }
        });
        
        // Também adiciona listeners diretos como fallback (para compatibilidade)
        const btnFecharModalNotificacao = document.getElementById('btn-fechar-modal-notificacao');
        if (btnFecharModalNotificacao) {
            btnFecharModalNotificacao.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                fecharModalNotificacao();
            });
        }
        
        const btnOkModalNotificacao = document.getElementById('btn-ok-modal-notificacao');
        if (btnOkModalNotificacao) {
            btnOkModalNotificacao.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                fecharModalNotificacao();
            });
        }
    }
    
    // Fechar modal com tecla ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('modal-notificacao');
            if (modal && !modal.classList.contains('hidden')) {
                fecharModalNotificacao();
            }
        }
    });

    // Event Listeners: Modal de Suporte para Registro
    const btnFecharModalSuporte = document.getElementById('btn-fechar-modal-suporte');
    if (btnFecharModalSuporte) {
        btnFecharModalSuporte.addEventListener('click', fecharModalSuporteRegistro);
    }
    
    const btnFecharModalSuporteFooter = document.getElementById('btn-fechar-modal-suporte-footer');
    if (btnFecharModalSuporteFooter) {
        btnFecharModalSuporteFooter.addEventListener('click', fecharModalSuporteRegistro);
    }
    
    // Fechar modal ao clicar fora dele (backdrop)
    const modalSuporteRegistro = document.getElementById('modal-suporte-registro');
    if (modalSuporteRegistro) {
        modalSuporteRegistro.addEventListener('click', (e) => {
            if (e.target === modalSuporteRegistro) {
                fecharModalSuporteRegistro();
            }
        });
    }

    // Event Listeners: Novos botões de fechar modais (estilo Notion)
    // Modal Nova Pasta
    const btnFecharModalPasta = document.getElementById('btn-fechar-modal-pasta');
    if (btnFecharModalPasta) {
        btnFecharModalPasta.addEventListener('click', () => {
            const modal = document.getElementById('modal-nova-pasta');
            if (modal) modal.classList.add('hidden');
        });
    }

    // Modal Editar Pasta Documento
    const btnFecharModalEditarPasta = document.getElementById('btn-fechar-modal-editar-pasta');
    if (btnFecharModalEditarPasta) {
        btnFecharModalEditarPasta.addEventListener('click', () => {
            const modal = document.getElementById('modal-editar-pasta-documento');
            if (modal) modal.classList.add('hidden');
        });
    }

    // Modal Editar Título
    const btnFecharModalEditarTitulo = document.getElementById('btn-fechar-modal-editar-titulo');
    if (btnFecharModalEditarTitulo) {
        btnFecharModalEditarTitulo.addEventListener('click', () => {
            const modal = document.getElementById('modal-editar-titulo');
            if (modal) modal.classList.add('hidden');
        });
    }

    // Modal Sprint
    const btnFecharModalSprint = document.getElementById('btn-fechar-modal-sprint');
    if (btnFecharModalSprint) {
        btnFecharModalSprint.addEventListener('click', fecharModalSprint);
    }

    // Modal Tarefa
    const btnFecharModalTarefa = document.getElementById('btn-fechar-modal-tarefa');
    if (btnFecharModalTarefa) {
        btnFecharModalTarefa.addEventListener('click', fecharModalTarefa);
    }

    // Modal Cenário
    const btnFecharModalCenario = document.getElementById('btn-fechar-modal-cenario');
    if (btnFecharModalCenario) {
        btnFecharModalCenario.addEventListener('click', () => {
            const modal = document.getElementById('modal-cenario');
            if (modal) modal.classList.add('hidden');
        });
    }

    // Modal Configurações
    const btnFecharModalSettings = document.getElementById('btn-fechar-modal-settings');
    if (btnFecharModalSettings) {
        btnFecharModalSettings.addEventListener('click', () => {
            const modal = document.getElementById('modal-settings');
            if (modal) modal.classList.add('hidden');
        });
    }

    // Função genérica para fechar modal por backdrop e ESC
    const setupModalBackdropAndESC = (modalId, closeFunction) => {
        const modal = document.getElementById(modalId);
        if (!modal) return;

        // Fechar ao clicar no backdrop
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                if (closeFunction) {
                    closeFunction();
                } else {
                    modal.classList.add('hidden');
                }
            }
        });

        // Fechar com ESC (será gerenciado globalmente)
    };

    // Configurar backdrop e ESC para todos os modais
    setupModalBackdropAndESC('modal-nova-pasta', () => {
        document.getElementById('modal-nova-pasta')?.classList.add('hidden');
    });
    setupModalBackdropAndESC('modal-editar-pasta-documento', () => {
        document.getElementById('modal-editar-pasta-documento')?.classList.add('hidden');
    });
    setupModalBackdropAndESC('modal-editar-titulo', () => {
        document.getElementById('modal-editar-titulo')?.classList.add('hidden');
    });
    setupModalBackdropAndESC('modal-sprint', fecharModalSprint);
    setupModalBackdropAndESC('modal-tarefa', fecharModalTarefa);
    setupModalBackdropAndESC('modal-cenario', () => {
        document.getElementById('modal-cenario')?.classList.add('hidden');
    });
    setupModalBackdropAndESC('modal-settings', () => {
        document.getElementById('modal-settings')?.classList.add('hidden');
    });
    setupModalBackdropAndESC('modal-compartilhar', () => {
        document.getElementById('modal-compartilhar')?.classList.add('hidden');
    });

    // Fechar qualquer modal visível com ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modals = [
                'modal-nova-pasta',
                'modal-editar-pasta-documento',
                'modal-editar-titulo',
                'modal-sprint',
                'modal-tarefa',
                'modal-cenario',
                'modal-settings',
                'modal-compartilhar',
                'modal-notificacao',
                'modal-suporte-registro'
            ];
            
            for (const modalId of modals) {
                const modal = document.getElementById(modalId);
                if (modal && !modal.classList.contains('hidden')) {
                    if (modalId === 'modal-sprint') {
                        fecharModalSprint();
                    } else if (modalId === 'modal-tarefa') {
                        fecharModalTarefa();
                    } else if (modalId === 'modal-notificacao') {
                        fecharModalNotificacao();
                    } else if (modalId === 'modal-suporte-registro') {
                        fecharModalSuporteRegistro();
                    } else {
                        modal.classList.add('hidden');
                    }
                    break; // Fecha apenas o primeiro modal visível
                }
            }
        }
    });

    // 4. Evento: Adicionar Tarefa → abre modal
    document.getElementById('btn-adicionar-tarefa').addEventListener('click', abrirModalTarefa);

    // 5. Evento: Excluir Sprint (Chama a função assíncrona)
    document.getElementById('btn-excluir-sprint').addEventListener('click', () => excluirSprint(sprintSelecionadaId));

    // 6. Evento: Excluir Tarefa (Chama a função assíncrona)
    // Usa event delegation para garantir que funcione mesmo se o botão estiver oculto
    // Reutiliza viewCenarios já declarado acima no DOMContentLoaded
    if (viewCenarios) {
        viewCenarios.addEventListener('click', (e) => {
            if (e.target.closest('#btn-excluir-tarefa')) {
                e.preventDefault();
                e.stopPropagation();
                debugLog('Botão excluir tarefa clicado, sprintSelecionadaId:', sprintSelecionadaId, 'tarefaSelecionadaId:', tarefaSelecionadaId);
                if (sprintSelecionadaId && tarefaSelecionadaId) {
                    // Garante que está excluindo apenas a tarefa, não a sprint
                    debugLog('Chamando excluirTarefa com:', sprintSelecionadaId, tarefaSelecionadaId);
                    excluirTarefa(sprintSelecionadaId, tarefaSelecionadaId);
                } else {
                    console.warn('Nenhuma sprint ou tarefa selecionada para excluir');
                    mostrarModalAviso('Nenhuma tarefa selecionada.', 'Aviso');
                }
            }
        });
    }
    
    // Também adiciona listener direto se o botão existir (para compatibilidade)
    const btnExcluirTarefa = document.getElementById('btn-excluir-tarefa');
    if (btnExcluirTarefa) {
        btnExcluirTarefa.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            debugLog('Botão excluir tarefa clicado (listener direto), sprintSelecionadaId:', sprintSelecionadaId, 'tarefaSelecionadaId:', tarefaSelecionadaId);
            if (sprintSelecionadaId && tarefaSelecionadaId) {
                // Garante que está excluindo apenas a tarefa, não a sprint
                debugLog('Chamando excluirTarefa com:', sprintSelecionadaId, tarefaSelecionadaId);
                excluirTarefa(sprintSelecionadaId, tarefaSelecionadaId);
            } else {
                console.warn('Nenhuma sprint ou tarefa selecionada para excluir');
                mostrarModalAviso('Nenhuma tarefa selecionada.', 'Aviso');
            }
        });
    }
    
    // 7. Evento: Novo Cenário (abre o modal)
    const btnNovoCenario = document.getElementById('btn-novo-cenario');
    if (btnNovoCenario) {
        btnNovoCenario.addEventListener('click', () => abrirModalCenario(null));
    }
    
    const btnCriarPrimeiroCenario = document.getElementById('btn-criar-primeiro-cenario');
    if (btnCriarPrimeiroCenario) {
        btnCriarPrimeiroCenario.addEventListener('click', () => abrirModalCenario(null));
    }
    
    // 7.1. Evento: Importar CSV
    const btnImportarCSV = document.getElementById('btn-importar-csv');
    const inputImportarCSV = document.getElementById('input-importar-csv');
    if (btnImportarCSV && inputImportarCSV) {
        btnImportarCSV.addEventListener('click', () => {
            inputImportarCSV.click();
        });
        
        inputImportarCSV.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                await importarCenariosCSV(file);
                // Limpa o input para permitir importar o mesmo arquivo novamente
                e.target.value = '';
            }
        });
    }
    
    // Event listener para importar JSON completo (tela principal do APP)
    const btnImportarJSONApp = document.getElementById('btn-importar-json-app');
    const inputImportarJSONApp = document.getElementById('input-importar-json-app');
    if (btnImportarJSONApp && inputImportarJSONApp) {
        btnImportarJSONApp.addEventListener('click', () => {
            inputImportarJSONApp.click();
        });
        
        inputImportarJSONApp.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                await importarDadosCompletoJSON(file);
                // Limpa o input para permitir importar o mesmo arquivo novamente
                e.target.value = '';
            }
        });
    }
    
    // Event listener para mudar cenários de sprint
    const btnMudarCenariosSprint = document.getElementById('btn-mudar-cenarios-sprint');
    if (btnMudarCenariosSprint) {
        btnMudarCenariosSprint.addEventListener('click', () => {
            abrirModalMudarCenariosSprint();
        });
    }
    
    // 7.2. Evento: Exportar PDF da Tarefa
    const btnExportarTarefaPDF = document.getElementById('btn-exportar-tarefa-pdf');
    if (btnExportarTarefaPDF) {
        btnExportarTarefaPDF.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (sprintSelecionadaId && tarefaSelecionadaId) {
                exportarTarefaPDF(sprintSelecionadaId, tarefaSelecionadaId);
            } else {
                mostrarModalAviso('Selecione uma Sprint e uma Tarefa para exportar.', 'Atenção');
            }
        });
    }
    
    // 8. Evento: Excluir Cenário (no Modal) - se existir
    const btnExcluirCenario = document.getElementById('btn-excluir-cenario');
    if (btnExcluirCenario) {
        btnExcluirCenario.addEventListener('click', (e) => {
            excluirCenario(e.currentTarget.dataset.cenarioId);
        });
    }

    // 9. Evento: Fechar Painel Cenários
    // Botão voltar para app
    const btnVoltarApp = document.getElementById('btn-voltar-app');
    if (btnVoltarApp) {
        btnVoltarApp.addEventListener('click', fecharPainelCenarios);
    }

    // 10. Evento: Carregar Evidência (Simulação de Base64)
    document.getElementById('cenario-evidencia-file').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64Data = event.target.result;
            document.getElementById('cenario-evidencia-data').value = base64Data;
            const previewDiv = document.getElementById('preview-evidencia');
            const imgEl = document.getElementById('img-evidencia');
            const videoEl = document.getElementById('video-evidencia');
            
            // Verifica se os elementos existem (formulário antigo)
            if (previewDiv && imgEl && videoEl) {
                // Verifica se é vídeo ou imagem
                if (file.type.startsWith('video/')) {
                    imgEl.classList.add('hidden');
                    videoEl.src = base64Data;
                    videoEl.classList.remove('hidden');
                } else {
                    videoEl.classList.add('hidden');
                    imgEl.src = base64Data;
                    imgEl.classList.remove('hidden');
                }
                previewDiv.classList.remove('hidden');
            }
        };
        reader.readAsDataURL(file);
    });

    // 10. Evento: Salvar Cenário (Submissão do Formulário) - Chama a função assíncrona
    document.getElementById('form-cenario').addEventListener('submit', async (e) => {
        e.preventDefault();

        const idValue = document.getElementById('cenario-id').value.trim();
        const dadosCenario = {
            id: idValue || null, // Normaliza string vazia para null
            funcionalidade: document.getElementById('cenario-funcionalidade').value.trim(),
            titulo: document.getElementById('cenario-titulo').value.trim(),
            passos: document.getElementById('cenario-passos').value.trim(),
            resultadoEsperado: document.getElementById('cenario-resultado').value.trim(),
            gherkin: document.getElementById('cenario-gherkin').value.trim(),
            status: document.getElementById('cenario-status').value,
            observacao: document.getElementById('cenario-observacao').value.trim(),
            evidencias: (() => {
                const evidenciaData = document.getElementById('cenario-evidencia-data').value;
                if (!evidenciaData) return [];
                try {
                    return JSON.parse(evidenciaData);
                } catch {
                    return normalizarEvidencias(evidenciaData);
                }
            })()
        };

        if (!dadosCenario.funcionalidade || !dadosCenario.titulo) {
            mostrarModalAviso('Os campos Funcionalidade/Componente e Título são obrigatórios.', 'Campos obrigatórios');
            return;
        }

        if (sprintSelecionadaId && tarefaSelecionadaId) {
            try {
                await salvarCenario(sprintSelecionadaId, tarefaSelecionadaId, dadosCenario);
                fecharModalCenario();
            } catch (e) {
                console.error('Erro ao salvar:', e);
                mostrarModalErro('Erro ao salvar o cenário. Verifique a console para mais detalhes.');
            }
        } else {
            mostrarModalAviso('Nenhuma Sprint ou Tarefa selecionada.', 'Atenção');
        }
    });
    
    // 11. Evento: Cancelar Modal Cenário
    document.getElementById('btn-cancelar-cenario').addEventListener('click', fecharModalCenario);

    // =================================================================
    // EVENTOS DA NOVA VIEW DE CENÁRIO
    // =================================================================
    
    // 12. Evento: Voltar para Cenários (View)
    document.getElementById('btn-voltar-cenarios').addEventListener('click', () => {
        fecharViewCenario(); // Pede confirmação se houver mudanças
    });
    
    // 13. Evento: Cancelar Cenário (View)
    const btnCancelarCenarioView = document.getElementById('btn-cancelar-cenario-view');
    if (btnCancelarCenarioView) {
        btnCancelarCenarioView.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            debugLog('Botão cancelar cenário view clicado');
            fecharViewCenario(); // Pede confirmação se houver mudanças
        });
    } else {
        console.warn('Botão btn-cancelar-cenario-view não encontrado no DOM');
    }
    
    // Event delegation na view-editar-cenario para botões da sidebar e cancelar
    // Reutiliza viewEditarCenario já declarado acima no DOMContentLoaded
    if (viewEditarCenario) {
        viewEditarCenario.addEventListener('click', (e) => {
            // Botão cancelar
            if (e.target.closest('#btn-cancelar-cenario-view')) {
                e.preventDefault();
                e.stopPropagation();
                debugLog('Botão cancelar cenário view clicado (event delegation)');
                fecharViewCenario(); // Pede confirmação se houver mudanças
                return;
            }
            
            // Botões de Ações Rápidas na sidebar - usando event delegation com IDs
            const btnDuplicar = e.target.closest('#btn-duplicar-cenario-sidebar');
            const btnExportarPDF = e.target.closest('#btn-exportar-pdf-sidebar');
            const btnExportarCSV = e.target.closest('#btn-exportar-csv-sidebar');
            const btnVerHistorico = e.target.closest('#btn-ver-historico-sidebar');
            
            if (btnDuplicar) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Botão duplicar cenário clicado (event delegation)');
                if (window.duplicarCenario) {
                    window.duplicarCenario();
                } else {
                    console.error('window.duplicarCenario não está definido');
                }
                return;
            }
            
            if (btnExportarPDF) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Botão exportar PDF clicado (event delegation)');
                if (window.exportarCenarioPDF) {
                    window.exportarCenarioPDF();
                } else {
                    console.error('window.exportarCenarioPDF não está definido');
                }
                return;
            }
            
            if (btnExportarCSV) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Botão exportar CSV clicado (event delegation)');
                if (window.exportarCenarioCSV) {
                    window.exportarCenarioCSV();
                } else {
                    console.error('window.exportarCenarioCSV não está definido');
                }
                return;
            }
            
            if (btnVerHistorico) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Botão ver histórico clicado (event delegation)');
                if (window.verHistoricoCenario) {
                    window.verHistoricoCenario();
                } else {
                    console.error('window.verHistoricoCenario não está definido');
                }
                return;
            }
        });
    }
    
    // 14. Evento: Excluir Cenário (View)
    const btnExcluirCenarioView = document.getElementById('btn-excluir-cenario-view');
    if (btnExcluirCenarioView) {
        btnExcluirCenarioView.addEventListener('click', (e) => {
            const cenarioId = e.currentTarget.dataset.cenarioId;
            if (cenarioId && confirm('Tem certeza que deseja excluir este cenário?')) {
                excluirCenario(cenarioId);
                // Excluiu, fecha sem pedir confirmação de mudanças
                fecharViewCenario(true);
            }
        });
    }
    
    // 14.1. Evento: Atualizar badge de status quando status mudar
    const cenarioStatusView = document.getElementById('cenario-status-view');
    if (cenarioStatusView) {
        cenarioStatusView.addEventListener('change', (e) => {
            atualizarStatusBadge(e.target.value);
        });
    }
    
    // 14.2. Evento: Atalho Ctrl+S para salvar
    document.addEventListener('keydown', (e) => {
        const viewEditarCenario = document.getElementById('view-editar-cenario');
        if (viewEditarCenario && !viewEditarCenario.classList.contains('hidden')) {
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                const btnSalvar = document.getElementById('btn-salvar-cenario-view');
                if (btnSalvar && !btnSalvar.disabled) {
                    btnSalvar.click();
                }
            }
        }
    });
    
    // 15. Evento: Upload de Múltiplas Evidências (View)
    document.getElementById('cenario-evidencia-file-view').addEventListener('change', async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        // Verifica se há sprint, tarefa e cenário selecionados
        if (!sprintSelecionadaId || !tarefaSelecionadaId) {
            mostrarModalAviso('Selecione uma Sprint e uma Tarefa antes de adicionar evidências.', 'Atenção');
            e.target.value = '';
            return;
        }

        const cenarioId = document.getElementById('cenario-id-view')?.value || 'novo';
        const currentUser = auth.currentUser;
        
        if (!currentUser) {
            mostrarModalAviso('Você precisa estar autenticado para fazer upload de evidências.', 'Autenticação necessária');
            e.target.value = '';
            return;
        }

        // Para cada arquivo, faz upload ou usa base64 (fallback)
        for (const file of files) {
            // Valida arquivo
            const validation = imageUploadService.validateFile(file);
            if (!validation.valid) {
                mostrarModalAviso(validation.error, 'Arquivo inválido');
                continue;
            }

            const tipoArquivo = file.type.startsWith('video/') ? 'video' : 'imagem';
            
            // Se arquivo é pequeno (< 100KB) ou é vídeo, usa base64 (compatibilidade)
            // Caso contrário, faz upload para Storage
            if (file.size < 100 * 1024 || tipoArquivo === 'video') {
                // Usa base64 para arquivos pequenos ou vídeos (compatibilidade)
                const reader = new FileReader();
                reader.onload = (event) => {
                    const base64Data = event.target.result;
                    evidenciasTemporarias.push({
                        tipo: 'arquivo',
                        dados: base64Data,
                        nome: file.name,
                        tipoArquivo: tipoArquivo
                    });
                    renderizarListaEvidencias();
                    atualizarEvidenciasHidden();
                };
                reader.readAsDataURL(file);
            } else {
                // Faz upload para Storage
                try {
                    // Gera caminho no Storage
                    const storagePath = imageUploadService.generateStoragePath(
                        currentUser.uid,
                        sprintSelecionadaId,
                        tarefaSelecionadaId,
                        cenarioId,
                        file.name
                    );

                    // Mostra indicador de upload
                    const tempId = `upload-${Date.now()}-${Math.random()}`;
                    evidenciasTemporarias.push({
                        tipo: 'arquivo',
                        dados: null, // Será preenchido após upload
                        nome: file.name,
                        tipoArquivo: tipoArquivo,
                        uploading: true,
                        tempId: tempId,
                        progress: 0
                    });
                    renderizarListaEvidencias();

                    // Faz upload
                    const result = await imageUploadService.uploadImage(
                        file,
                        storagePath,
                        {
                            optimize: true,
                            generateThumbnail: true
                        },
                        (progress) => {
                            // Atualiza progresso
                            const evidencia = evidenciasTemporarias.find(e => e.tempId === tempId);
                            if (evidencia) {
                                evidencia.progress = progress;
                                renderizarListaEvidencias();
                            }
                        }
                    );

                    // Atualiza evidência com URL
                    const evidenciaIndex = evidenciasTemporarias.findIndex(e => e.tempId === tempId);
                    if (evidenciaIndex !== -1) {
                        evidenciasTemporarias[evidenciaIndex] = {
                            tipo: 'arquivo',
                            dados: result.url,
                            nome: file.name,
                            tipoArquivo: tipoArquivo,
                            storagePath: result.storagePath,
                            thumbnail: result.thumbnail || null
                        };
                    }

                    renderizarListaEvidencias();
                    atualizarEvidenciasHidden();
                } catch (error) {
                    console.error('Erro ao fazer upload:', error);
                    mostrarModalErro(`Erro ao fazer upload de "${file.name}": ${error.message}`, 'Erro no Upload');
                    
                    // Remove evidência temporária em caso de erro
                    const tempId = `upload-${Date.now()}-${Math.random()}`;
                    evidenciasTemporarias = evidenciasTemporarias.filter(e => e.tempId !== tempId);
                    renderizarListaEvidencias();
                }
            }
        }

        // Limpa o input para permitir selecionar o mesmo arquivo novamente
        e.target.value = '';
    });

    // 15.1. Evento: Adicionar Link de Evidência (View)
    document.getElementById('btn-adicionar-link-evidencia-view').addEventListener('click', () => {
        const tituloInput = document.getElementById('cenario-evidencia-titulo-view');
        const linkInput = document.getElementById('cenario-evidencia-link-view');
        const titulo = tituloInput.value.trim();
        const url = linkInput.value.trim();
        
        if (!titulo) {
            mostrarModalAviso('Por favor, informe um título para o link de evidência.', 'Título obrigatório');
            tituloInput.focus();
            return;
        }

        if (!url) {
            mostrarModalAviso('Por favor, informe uma URL válida.', 'URL inválida');
            linkInput.focus();
            return;
        }

        if (!validarURL(url)) {
            mostrarModalAviso('Por favor, informe uma URL válida (deve começar com http:// ou https://).', 'URL inválida');
            linkInput.focus();
            return;
        }

        evidenciasTemporarias.push({
            tipo: 'link',
            dados: url,
            nome: titulo,
            titulo: titulo
        });

        tituloInput.value = '';
        linkInput.value = '';
        renderizarListaEvidencias();
        atualizarEvidenciasHidden();
    });

    // 15.2. Evento: Enter nos campos de título e link
    document.getElementById('cenario-evidencia-titulo-view').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('cenario-evidencia-link-view').focus();
        }
    });
    
    document.getElementById('cenario-evidencia-link-view').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('btn-adicionar-link-evidencia-view').click();
        }
    });
    
    // 16. Evento: Remover Evidência (View) - REMOVIDO (agora cada evidência tem seu próprio botão na lista)
    
    // 17. Evento: Salvar Cenário (View) - Submissão do Formulário
    document.getElementById('form-cenario-view').addEventListener('submit', async (e) => {
        e.preventDefault();

        const idValue = document.getElementById('cenario-id-view').value.trim();
        const evidenciaData = document.getElementById('cenario-evidencia-data-view').value;
        let evidencias = [];
        if (evidenciaData) {
            try {
                evidencias = JSON.parse(evidenciaData);
            } catch {
                // Se não for JSON válido, tenta como string antiga
                evidencias = normalizarEvidencias(evidenciaData);
            }
        }
        
        const dadosCenario = {
            id: idValue || null, // Normaliza string vazia para null
            funcionalidade: document.getElementById('cenario-funcionalidade-view').value.trim(),
            titulo: document.getElementById('cenario-titulo-view').value.trim(),
            passos: document.getElementById('cenario-passos-view').value.trim(),
            resultadoEsperado: document.getElementById('cenario-resultado-view').value.trim(),
            gherkin: document.getElementById('cenario-gherkin-view').value.trim(),
            status: document.getElementById('cenario-status-view').value,
            observacao: document.getElementById('cenario-observacao-view').value.trim(),
            evidencias: evidencias
        };

        if (!dadosCenario.funcionalidade || !dadosCenario.titulo) {
            mostrarModalAviso('Os campos Funcionalidade/Componente e Título são obrigatórios.', 'Campos obrigatórios');
            return;
        }

        // Valida sprint e tarefa selecionadas antes de salvar
        if (!sprintSelecionadaId) {
            console.error('Tentativa de salvar cenário sem sprint selecionada');
            mostrarModalAviso('Nenhuma Sprint selecionada. Selecione uma Sprint primeiro.', 'Atenção');
            return;
        }
        
        if (!tarefaSelecionadaId) {
            console.error('Tentativa de salvar cenário sem tarefa selecionada');
            mostrarModalAviso('Nenhuma Tarefa selecionada. Selecione uma Tarefa primeiro.', 'Atenção');
            return;
        }
        
        // Valida se a tarefa ainda existe
        const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
        if (!tarefa) {
            console.error('Tarefa não encontrada ao salvar cenário:', tarefaSelecionadaId, 'na sprint:', sprintSelecionadaId);
            mostrarModalErro('Tarefa não encontrada. A tarefa pode ter sido removida. Por favor, selecione uma tarefa válida.');
            // Limpa a tarefa selecionada inválida
            tarefaSelecionadaId = null;
            if (appState) {
                appState.selectTarefa(null);
            }
            return;
        }
        
        console.log('Salvando cenário na sprint:', sprintSelecionadaId, 'tarefa:', tarefaSelecionadaId, 'tarefa título:', tarefa.titulo);
        
        try {
            await salvarCenario(sprintSelecionadaId, tarefaSelecionadaId, dadosCenario);
            // Salva com sucesso, fecha sem pedir confirmação
            fecharViewCenario(true);
            // Atualiza a lista de cenários imediatamente para mostrar o novo cenário
            // O onSnapshot também atualizará, mas isso garante atualização imediata
            if (tarefaSelecionadaId) {
                renderizarCenarios();
            }
        } catch (e) {
            console.error('Erro ao salvar:', e);
            mostrarModalErro('Erro ao salvar o cenário. Verifique a console para mais detalhes.');
        }
    });

    // 18. Evento: Submit Nova Sprint - REMOVIDO (duplicado, já existe no primeiro DOMContentLoaded na linha 4720)
    // document.getElementById('form-sprint').addEventListener('submit', async (e) => {
    //     e.preventDefault();
    //     const nome = document.getElementById('sprint-nome').value.trim();
    //     if (!nome) return;
    //     await adicionarSprint(nome, false);
    //     fecharModalSprint();
    // });

    // 13. Evento: Cancelar Nova Sprint - REMOVIDO (duplicado, já existe no primeiro DOMContentLoaded na linha 4729)
    // document.getElementById('btn-cancelar-sprint').addEventListener('click', fecharModalSprint);

    // 14. Evento: Submit Nova Tarefa
    document.getElementById('form-tarefa').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!sprintSelecionadaId) {
            mostrarModalAviso('Selecione uma Sprint antes de adicionar uma Tarefa.', 'Atenção');
            return;
        }
        const titulo = document.getElementById('tarefa-titulo').value.trim();
        if (!titulo) return;
        adicionarTarefa(sprintSelecionadaId, titulo);
        fecharModalTarefa();
    });

    // 15. Evento: Cancelar Nova Tarefa
    document.getElementById('btn-cancelar-tarefa').addEventListener('click', fecharModalTarefa);

    // =================================================================
    // FUNÇÕES DE EDIÇÃO DE TÍTULO VIA MODAL
    // =================================================================
    
    // Estado do modal de edição
    let tipoEdicaoTitulo = null; // 'sprint', 'tarefa', 'pasta'
    let idEdicaoTitulo = null; // ID do recurso sendo editado
    let idEdicaoTituloAux = null; // ID auxiliar (sprintId para tarefa)
    
    /**
     * Abre modal para editar título da sprint
     */
    window.abrirModalEditarTituloSprint = (sprintId) => {
        if (!sprintId) {
            mostrarModalAviso('Sprint não selecionada.', 'Atenção');
            return;
        }
        
        const sprint = getSprint(sprintId);
        if (!sprint) {
            mostrarModalAviso('Sprint não encontrada.', 'Erro');
            return;
        }
        
        // Verifica permissões
        const podeEditar = ehOwnerRecurso(sprint) || podeEditarRecurso(sprint);
        if (!podeEditar) {
            mostrarModalAviso('Você não tem permissão para editar esta Sprint.', 'Permissão negada');
            return;
        }
        
        const modal = document.getElementById('modal-editar-titulo');
        const tituloModal = document.getElementById('modal-editar-titulo-titulo');
        const input = document.getElementById('input-editar-titulo');
        
        if (!modal || !tituloModal || !input) {
            console.error('Elementos do modal de edição não encontrados');
            return;
        }
        
        tipoEdicaoTitulo = 'sprint';
        idEdicaoTitulo = sprintId;
        idEdicaoTituloAux = null;
        
        tituloModal.textContent = 'Editar Título da Sprint';
        input.value = sprint.nome || '';
        input.placeholder = 'Digite o novo título da sprint';
        
        modal.classList.remove('hidden');
        input.focus();
        input.select();
    };
    
    /**
     * Abre modal para editar título da tarefa
     */
    window.abrirModalEditarTituloTarefa = (sprintId, tarefaId) => {
        if (!sprintId || !tarefaId) {
            mostrarModalAviso('Sprint ou tarefa não selecionada.', 'Atenção');
            return;
        }
        
        const sprint = getSprint(sprintId);
        const tarefa = getTarefa(sprintId, tarefaId);
        
        if (!sprint || !tarefa) {
            mostrarModalAviso('Sprint ou tarefa não encontrada.', 'Erro');
            return;
        }
        
        // Verifica se é apenas visualizador da tarefa (bloqueia edição)
        const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
        if (apenasVisualizadorTarefa) {
            mostrarModalAviso('Você não tem permissão para editar esta Tarefa. Você é apenas visualizador.', 'Permissão negada');
            return;
        }
        
        // Verifica permissões: owner da sprint OU owner da tarefa OU editor da sprint OU editor da tarefa
        const podeEditar = ehOwnerRecurso(sprint) || 
                          (tarefa.ownerId === currentUser?.uid) || 
                          podeEditarRecurso(sprint) ||
                          (tarefa.sharedWith && tarefa.sharedWith[currentUser?.uid] === 'editor');
        if (!podeEditar) {
            mostrarModalAviso('Você não tem permissão para editar esta Tarefa.', 'Permissão negada');
            return;
        }
        
        const modal = document.getElementById('modal-editar-titulo');
        const tituloModal = document.getElementById('modal-editar-titulo-titulo');
        const input = document.getElementById('input-editar-titulo');
        
        if (!modal || !tituloModal || !input) {
            console.error('Elementos do modal de edição não encontrados');
            return;
        }
        
        tipoEdicaoTitulo = 'tarefa';
        idEdicaoTitulo = tarefaId;
        idEdicaoTituloAux = sprintId;
        
        tituloModal.textContent = 'Editar Título da Tarefa';
        input.value = tarefa.titulo || '';
        input.placeholder = 'Digite o novo título da tarefa';
        
        modal.classList.remove('hidden');
        input.focus();
        input.select();
    };
    
    /**
     * Abre modal para editar nome da pasta
     */
    window.abrirModalEditarTituloPasta = (pastaId) => {
        if (!pastaId) {
            mostrarModalAviso('Pasta não selecionada.', 'Atenção');
            return;
        }
        
        const pasta = tiptapFoldersList.find(p => p.id === pastaId);
        if (!pasta) {
            mostrarModalAviso('Pasta não encontrada.', 'Erro');
            return;
        }
        
        const modal = document.getElementById('modal-editar-titulo');
        const tituloModal = document.getElementById('modal-editar-titulo-titulo');
        const input = document.getElementById('input-editar-titulo');
        
        if (!modal || !tituloModal || !input) {
            console.error('Elementos do modal de edição não encontrados');
            return;
        }
        
        tipoEdicaoTitulo = 'pasta';
        idEdicaoTitulo = pastaId;
        idEdicaoTituloAux = null;
        
        tituloModal.textContent = 'Editar Nome da Pasta';
        input.value = pasta.nome || '';
        input.placeholder = 'Digite o novo nome da pasta';
        
        modal.classList.remove('hidden');
        input.focus();
        input.select();
    };
    
    /**
     * Fecha o modal de edição de título
     */
    const fecharModalEditarTitulo = () => {
        const modal = document.getElementById('modal-editar-titulo');
        const input = document.getElementById('input-editar-titulo');
        
        if (modal) {
            modal.classList.add('hidden');
        }
        if (input) {
            input.value = '';
        }
        
        tipoEdicaoTitulo = null;
        idEdicaoTitulo = null;
        idEdicaoTituloAux = null;
    };
    
    /**
     * Salva o título editado no modal
     */
    const salvarTituloModal = async () => {
        const input = document.getElementById('input-editar-titulo');
        if (!input) {
            console.error('Campo de edição não encontrado');
            return;
        }
        
        const novoTitulo = input.value.trim();
        
        // Validação básica
        if (!novoTitulo) {
            mostrarModalAviso('O título não pode estar vazio.', 'Validação');
            return;
        }
        
        if (novoTitulo.length > 100) {
            mostrarModalAviso('O título não pode ter mais de 100 caracteres.', 'Validação');
            return;
        }
        
        try {
            if (tipoEdicaoTitulo === 'sprint') {
                await atualizarTituloSprint(idEdicaoTitulo, novoTitulo);
                mostrarModalSucesso('Título da sprint atualizado com sucesso!');
            } else if (tipoEdicaoTitulo === 'tarefa') {
                await atualizarTituloTarefa(idEdicaoTituloAux, idEdicaoTitulo, novoTitulo);
                mostrarModalSucesso('Título da tarefa atualizado com sucesso!');
                // Atualiza a interface para mostrar o novo título
                renderizarCenarios();
                renderizarTarefas();
            } else if (tipoEdicaoTitulo === 'pasta') {
                await renomearPasta(idEdicaoTitulo, novoTitulo, false);
                mostrarModalSucesso('Nome da pasta atualizado com sucesso!');
            } else {
                console.error('Tipo de edição desconhecido:', tipoEdicaoTitulo);
                mostrarModalErro('Erro ao salvar. Tipo de edição desconhecido.');
                return;
            }
            
            fecharModalEditarTitulo();
        } catch (error) {
            console.error('Erro ao salvar título:', error);
            const mensagemErro = error.message || 'Erro ao salvar o título. Tente novamente.';
            mostrarModalErro(mensagemErro);
        }
    };
    
    // Event listeners do modal de edição
    const formEditarTitulo = document.getElementById('form-editar-titulo');
    if (formEditarTitulo) {
        formEditarTitulo.addEventListener('submit', async (e) => {
            e.preventDefault();
            await salvarTituloModal();
        });
    }
    
    const btnCancelarEditarTitulo = document.getElementById('btn-cancelar-editar-titulo');
    if (btnCancelarEditarTitulo) {
        btnCancelarEditarTitulo.addEventListener('click', fecharModalEditarTitulo);
    }
    
    // Fechar modal com ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('modal-editar-titulo');
            if (modal && !modal.classList.contains('hidden')) {
                fecharModalEditarTitulo();
            }
        }
    });
    
    // Fechar modal ao clicar no backdrop
    const modalEditarTitulo = document.getElementById('modal-editar-titulo');
    if (modalEditarTitulo) {
        modalEditarTitulo.addEventListener('click', (e) => {
            if (e.target === modalEditarTitulo) {
                fecharModalEditarTitulo();
            }
        });
    }
    
    // Event listeners para abrir modais
    // Título da sprint
    const tituloSprintEl = document.getElementById('titulo-sprint-selecionada');
    if (tituloSprintEl) {
        tituloSprintEl.addEventListener('click', () => {
            if (sprintSelecionadaId) {
                abrirModalEditarTituloSprint(sprintSelecionadaId);
            }
        });
    }
    
    // Título da tarefa
    const tituloTarefaEl = document.getElementById('titulo-tarefa-selecionada');
    if (tituloTarefaEl) {
        tituloTarefaEl.addEventListener('click', () => {
            if (sprintSelecionadaId && tarefaSelecionadaId) {
                abrirModalEditarTituloTarefa(sprintSelecionadaId, tarefaSelecionadaId);
            }
        });
    }
    
    const btnEditarTituloTarefa = document.getElementById('btn-editar-titulo-tarefa');
    if (btnEditarTituloTarefa) {
        btnEditarTituloTarefa.addEventListener('click', (e) => {
            e.stopPropagation();
            if (sprintSelecionadaId && tarefaSelecionadaId) {
                abrirModalEditarTituloTarefa(sprintSelecionadaId, tarefaSelecionadaId);
            }
        });
    }

    // 15.5. Evento: Submit Nova Sprint
    const formSprint = document.getElementById('form-sprint');
    if (formSprint) {
        formSprint.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nome = document.getElementById('sprint-nome').value.trim();
            if (!nome) {
                mostrarModalAviso('Por favor, informe o nome da sprint.', 'Campo obrigatório');
                return;
            }
            
            const sprintId = formSprint.getAttribute('data-editing-sprint-id');
            
            try {
                if (sprintId) {
                    // Editando sprint existente
                    const sprint = getSprint(sprintId);
                    if (!sprint) {
                        mostrarModalErro('Sprint não encontrada.');
                        return;
                    }
                    
                    // Verifica permissão
                    if (!podeEditarRecurso(sprint)) {
                        mostrarModalAviso('Você não tem permissão para editar esta Sprint.', 'Permissão negada');
                        return;
                    }
                    
                    // Atualiza a sprint
                    if (sprintService && sprintService.atualizarSprint) {
                        await sprintService.atualizarSprint(sprintId, { nome: nome }, currentUser.uid);
                    } else if (firestoreService && firestoreService.update) {
                        await firestoreService.update(SPRINT_COLLECTION, sprintId, { nome: nome });
                    } else {
                        await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), { nome: nome });
                    }
                    
                    fecharModalSprint();
                    renderizarSprintsDashboard(); // Re-renderiza o dashboard
                } else {
                    // Criando nova sprint
                    await adicionarSprint(nome, false);
                    fecharModalSprint();
                }
                // NÃO chama mostrarView() - mantém na view atual
                // A sprint aparecerá automaticamente na lista via onSnapshot
            } catch (error) {
                console.error('Erro ao salvar sprint:', error);
                mostrarModalErro(error.message || 'Erro ao salvar sprint. Tente novamente.');
            }
        });
    }

    // 15.6. Evento: Cancelar Nova Sprint
    const btnCancelarSprint = document.getElementById('btn-cancelar-sprint');
    if (btnCancelarSprint) {
        btnCancelarSprint.addEventListener('click', fecharModalSprint);
    }

    // 16. Navegação App / Dashboard / Editor
    document.getElementById('btn-open-dashboard').addEventListener('click', () => {
        mostrarView('dashboard');
        fecharMenuMobile();
    });
    document.getElementById('btn-open-app').addEventListener('click', () => {
        mostrarView('app');
        fecharMenuMobile();
    });
    const btnOpenBiblioteca = document.getElementById('btn-open-biblioteca');
    if (btnOpenBiblioteca) {
        btnOpenBiblioteca.addEventListener('click', () => {
            mostrarView('biblioteca');
            fecharMenuMobile();
        });
    }
    const btnOpenGeradorUsuarios = document.getElementById('btn-open-gerador-usuarios');
    if (btnOpenGeradorUsuarios) {
        btnOpenGeradorUsuarios.addEventListener('click', () => {
            // Navegação principal via mostrarView
            try {
                mostrarView('gerador-usuarios');
            } catch (error) {
                console.error('Erro ao abrir view gerador-usuarios via mostrarView:', error);
            }

            // Fallback defensivo: garante que a section fique visível mesmo se algo falhar na navegação
            const geradorView = document.getElementById('view-gerador-usuarios');
            if (geradorView) {
                geradorView.classList.remove('hidden');
                geradorView.style.setProperty('display', 'block', 'important');
            }

            fecharMenuMobile();
        });
    }
    const btnOpenTempoGasto = document.getElementById('btn-open-tempo-gasto');
    if (btnOpenTempoGasto) {
        btnOpenTempoGasto.addEventListener('click', () => {
            try {
                mostrarView('tempo-gasto');
            } catch (error) {
                console.error('Erro ao abrir view tempo-gasto via mostrarView:', error);
            }
            fecharMenuMobile();
        });
    }

    // Função para calcular total de horas em decimal (hora fim - hora início)
    function calcularTotalHorasEmDecimal(horaInicio, horaFim) {
        if (!horaInicio || !horaFim) return 0;
        
        const [hInicio, mInicio] = horaInicio.split(':').map(Number);
        const [hFim, mFim] = horaFim.split(':').map(Number);
        
        const totalMinutos = (hFim * 60 + mFim) - (hInicio * 60 + mInicio);
        
        if (totalMinutos < 0) {
            return 0; // Hora fim menor que início
        }
        
        // Converte para horas decimais (ex: 2h30min = 2.5)
        return totalMinutos / 60;
    }
    
    // Função para formatar horas decimais para exibição (ex: 2.5 -> "2h30min")
    function formatarHorasDecimais(horas) {
        if (!horas || horas <= 0) return '0h';
        
        const horasInt = Math.floor(horas);
        const minutos = Math.round((horas - horasInt) * 60);
        
        if (minutos === 0) {
            return `${horasInt}h`;
        }
        return `${horasInt}h${minutos}min`;
    }
    
    // Função para atualizar total calculado
    function atualizarTotalHorasCalculado() {
        const horaInicio = document.getElementById('time-tracking-hora-inicio')?.value || '';
        const horaFim = document.getElementById('time-tracking-hora-fim')?.value || '';
        const totalHorasInput = document.getElementById('time-tracking-total-horas');
        
        if (totalHorasInput) {
            if (horaInicio && horaFim) {
                const totalHoras = calcularTotalHorasEmDecimal(horaInicio, horaFim);
                if (totalHoras > 0) {
                    totalHorasInput.value = formatarHorasDecimais(totalHoras);
                } else {
                    totalHorasInput.value = 'Hora fim deve ser maior que hora início';
                }
            } else {
                totalHorasInput.value = '';
            }
        }
    }
    
    // 16.1. Event Listeners para Controle de Tempo Gasto
    const timeTrackingForm = document.getElementById('time-tracking-form');
    if (timeTrackingForm) {
        // Adiciona event listeners para calcular total automaticamente
        const horaInicioInput = document.getElementById('time-tracking-hora-inicio');
        const horaFimInput = document.getElementById('time-tracking-hora-fim');
        
        // Força formato 24h (brasileiro) nos campos de hora
        if (horaInicioInput) {
            horaInicioInput.setAttribute('step', '1');
            horaInicioInput.setAttribute('lang', 'pt-BR');
            // Força formato 24h removendo qualquer configuração de 12h
            horaInicioInput.addEventListener('focus', function() {
                this.setAttribute('lang', 'pt-BR');
            });
            horaInicioInput.addEventListener('change', atualizarTotalHorasCalculado);
            horaInicioInput.addEventListener('input', atualizarTotalHorasCalculado);
        }
        
        if (horaFimInput) {
            horaFimInput.setAttribute('step', '1');
            horaFimInput.setAttribute('lang', 'pt-BR');
            // Força formato 24h removendo qualquer configuração de 12h
            horaFimInput.addEventListener('focus', function() {
                this.setAttribute('lang', 'pt-BR');
            });
            horaFimInput.addEventListener('change', atualizarTotalHorasCalculado);
            horaFimInput.addEventListener('input', atualizarTotalHorasCalculado);
        }
        
        timeTrackingForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const userStory = document.getElementById('time-tracking-sprint-select')?.value?.trim();
            const tarefaNome = document.getElementById('time-tracking-tarefa-select')?.value?.trim();
            const horaInicio = document.getElementById('time-tracking-hora-inicio')?.value;
            const horaFim = document.getElementById('time-tracking-hora-fim')?.value;
            const data = document.getElementById('time-tracking-data')?.value;
            const observacoes = document.getElementById('time-tracking-observacoes')?.value || '';
            
            // Valida hora início
            if (!horaInicio) {
                mostrarModalAviso('O campo Hora Início é obrigatório.', 'Atenção');
                return;
            }
            
            // Valida hora fim
            if (!horaFim) {
                mostrarModalAviso('O campo Hora Fim é obrigatório.', 'Atenção');
                return;
            }
            
            // Calcula o total de horas
            const totalHoras = calcularTotalHorasEmDecimal(horaInicio, horaFim);
            if (totalHoras <= 0) {
                mostrarModalAviso('A hora fim deve ser maior que a hora início.', 'Atenção');
                return;
            }
            
            // Valida User Story
            if (!userStory) {
                mostrarModalAviso('O campo User Story é obrigatório.', 'Atenção');
                return;
            }
            
            // Valida Tarefa
            if (!tarefaNome) {
                mostrarModalAviso('O campo Tarefa é obrigatório.', 'Atenção');
                return;
            }
            
            // Verifica se está editando
            const isEditando = timeTrackingForm.getAttribute('data-editando') === 'true';
            const registroId = timeTrackingForm.getAttribute('data-registro-id');
            const editSprintId = timeTrackingForm.getAttribute('data-sprint-id');
            const editTarefaId = timeTrackingForm.getAttribute('data-tarefa-id');
            
            // Para salvar, ainda precisa de sprintId
            // Se estiver editando, usa o ID salvo
            // Se não, usa a primeira sprint disponível (o serviço criará a tarefa se necessário)
            let sprintId = editSprintId;
            let tarefaId = editTarefaId;
            
            // Se não estiver editando, busca a primeira sprint disponível
            if (!isEditando && !sprintId) {
                const estado = window.estado || [];
                if (estado.length > 0) {
                    sprintId = estado[0].id;
                } else {
                    mostrarModalAviso('É necessário ter pelo menos uma sprint criada para registrar tempo.', 'Atenção');
                    return;
                }
            }
            
            // Valida sprintId
            if (!sprintId) {
                mostrarModalAviso('Não foi possível encontrar uma sprint para armazenar o registro.', 'Atenção');
                return;
            }
            
            const dependencies = {
                sprintService,
                currentUser: window.currentUser,
                mostrarModalErro,
                mostrarModalAviso,
                showToast: window.showToast || null,
                estado: window.estado || [],
                getSprint: (id) => (window.estado || []).find(s => s.id === id),
                getTarefa: (sprintId, tarefaId) => {
                    const sprint = (window.estado || []).find(s => s.id === sprintId);
                    return sprint?.tarefas?.find(t => t.id === tarefaId);
                },
                excluirRegistroTempo: excluirRegistroTempoModule
            };
            
            try {
                if (isEditando && registroId) {
                    await editarRegistroTempoModule(
                        editSprintId || sprintId,
                        editTarefaId || tarefaId,
                        registroId,
                        totalHoras,
                        data,
                        observacoes,
                        dependencies,
                        userStory,
                        tarefaNome,
                        horaInicio,
                        horaFim
                    );
                } else {
                    await adicionarRegistroTempoModule(
                        sprintId,
                        tarefaId,
                        totalHoras,
                        data,
                        observacoes,
                        dependencies,
                        userStory,
                        tarefaNome,
                        horaInicio,
                        horaFim
                    );
                }
                
                // Limpa formulário
                timeTrackingForm.reset();
                timeTrackingForm.removeAttribute('data-editando');
                timeTrackingForm.removeAttribute('data-sprint-id');
                timeTrackingForm.removeAttribute('data-tarefa-id');
                timeTrackingForm.removeAttribute('data-registro-id');
                
                // Limpa campos de hora e atualiza total
                const horaInicioInput = document.getElementById('time-tracking-hora-inicio');
                const horaFimInput = document.getElementById('time-tracking-hora-fim');
                const totalHorasInput = document.getElementById('time-tracking-total-horas');
                if (horaInicioInput) {
                    horaInicioInput.value = '';
                    horaInicioInput.dispatchEvent(new Event('change'));
                }
                if (horaFimInput) {
                    horaFimInput.value = '';
                    horaFimInput.dispatchEvent(new Event('change'));
                }
                if (totalHorasInput) totalHorasInput.value = '';
                
                // Define data padrão como hoje
                const hoje = new Date().toISOString().split('T')[0];
                const dataInput = document.getElementById('time-tracking-data');
                if (dataInput) dataInput.value = hoje;
                
                // Re-renderiza a tela
                if (window.renderizarTelaTempoGasto) {
                    window.renderizarTelaTempoGasto(dependencies);
                }
            } catch (error) {
                console.error('Erro ao salvar registro de tempo:', error);
            }
        });
    }
    
    const timeTrackingBtnCancelar = document.getElementById('time-tracking-btn-cancelar');
    if (timeTrackingBtnCancelar) {
        timeTrackingBtnCancelar.addEventListener('click', () => {
            const form = document.getElementById('time-tracking-form');
            if (form) {
                form.reset();
                form.removeAttribute('data-editando');
                form.removeAttribute('data-sprint-id');
                form.removeAttribute('data-tarefa-id');
                form.removeAttribute('data-registro-id');
                
                // Define data padrão como hoje
                const hoje = new Date().toISOString().split('T')[0];
                const dataInput = document.getElementById('time-tracking-data');
                if (dataInput) dataInput.value = hoje;
            }
        });
    }
    
    // Botões de exportação
    const btnExportarCSV = document.getElementById('time-tracking-btn-exportar-csv');
    if (btnExportarCSV) {
        btnExportarCSV.addEventListener('click', () => {
            const dependencies = {
                estado: window.estado || [],
                mostrarModalAviso,
                showToast: window.showToast || null
            };
            
            // Coleta todos os registros
            const registros = [];
            const sprints = (window.estado || []).filter(s => !s.excluida);
            
            sprints.forEach(sprint => {
                if (!sprint.tarefas) return;
                sprint.tarefas.forEach(tarefa => {
                    if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) return;
                    tarefa.tempoGasto.forEach(registro => {
                        registros.push({
                            ...registro,
                            sprintId: sprint.id,
                            sprintNome: sprint.nome || sprint.titulo || `Sprint ${sprint.id}`,
                            tarefaId: tarefa.id,
                            tarefaTitulo: tarefa.titulo || `Tarefa ${tarefa.id}`
                        });
                    });
                });
            });
            
            exportarParaCSVModule(registros, dependencies);
        });
    }
    
    const btnExportarJSON = document.getElementById('time-tracking-btn-exportar-json');
    if (btnExportarJSON) {
        btnExportarJSON.addEventListener('click', () => {
            const dependencies = {
                estado: window.estado || [],
                mostrarModalAviso,
                showToast: window.showToast || null
            };
            
            // Coleta todos os registros
            const registros = [];
            const sprints = (window.estado || []).filter(s => !s.excluida);
            
            sprints.forEach(sprint => {
                if (!sprint.tarefas) return;
                sprint.tarefas.forEach(tarefa => {
                    if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) return;
                    tarefa.tempoGasto.forEach(registro => {
                        registros.push({
                            ...registro,
                            sprintId: sprint.id,
                            sprintNome: sprint.nome || sprint.titulo || `Sprint ${sprint.id}`,
                            tarefaId: tarefa.id,
                            tarefaTitulo: tarefa.titulo || `Tarefa ${tarefa.id}`
                        });
                    });
                });
            });
            
            exportarParaJSONModule(registros, dependencies);
        });
    }
    
    // Filtros de tempo gasto
    const filtros = [
        'time-tracking-filtro-sprint',
        'time-tracking-filtro-tarefa',
        'time-tracking-filtro-data-inicio',
        'time-tracking-filtro-data-fim'
    ];
    
    filtros.forEach(filtroId => {
        const filtro = document.getElementById(filtroId);
        if (filtro) {
            filtro.addEventListener('change', () => {
                const dependencies = {
                    estado: window.estado || [],
                    getSprint: (id) => (window.estado || []).find(s => s.id === id),
                    getTarefa: (sprintId, tarefaId) => {
                        const sprint = (window.estado || []).find(s => s.id === sprintId);
                        return sprint?.tarefas?.find(t => t.id === tarefaId);
                    },
                    excluirRegistroTempo: excluirRegistroTempoModule
                };
                
                if (window.renderizarListaRegistros) {
                    window.renderizarListaRegistros(window.estado || [], dependencies);
                }
            });
        }
    });
    
    // Disponibiliza funções globalmente para o módulo de views
    window.renderizarTelaTempoGasto = (dependencies) => {
        // Garante que window.estado está atualizado com appState antes de renderizar
        if (window.appState && window.appState.sprints) {
            window.estado = window.appState.sprints;
        }
        
        const deps = dependencies || {
            estado: window.estado || [],
            getSprint: (id) => (window.estado || []).find(s => s.id === id),
            getTarefa: (sprintId, tarefaId) => {
                const sprint = (window.estado || []).find(s => s.id === sprintId);
                return sprint?.tarefas?.find(t => t.id === tarefaId);
            },
            excluirRegistroTempo: excluirRegistroTempoModule
        };
        renderizarTelaTempoGastoModule(deps);
    };
    
    window.renderizarListaRegistros = (sprints, dependencies) => {
        const deps = dependencies || {
            estado: sprints,
            getSprint: (id) => sprints.find(s => s.id === id),
            getTarefa: (sprintId, tarefaId) => {
                const sprint = sprints.find(s => s.id === sprintId);
                return sprint?.tarefas?.find(t => t.id === tarefaId);
            },
            excluirRegistroTempo: excluirRegistroTempoModule
        };
        renderizarListaRegistrosModule(sprints, deps);
    };
    
    // Define data padrão como hoje no formulário
    const dataInput = document.getElementById('time-tracking-data');
    if (dataInput) {
        const hoje = new Date().toISOString().split('T')[0];
        dataInput.value = hoje;
    }

    
    // 16.1. Navegação Mobile
    // Menu mobile do topo foi removido - usando barra de navegação no rodapé
    const mobileOverlay = document.getElementById('mobile-overlay');
    const painelSprints = document.getElementById('painel-sprints');
    const painelCenarios = document.getElementById('painel-cenarios');
    
    // Funções para menu mobile removidas - não são mais necessárias
    const abrirMenuMobile = () => {};
    const fecharMenuMobile = () => {};
    
    const abrirSidebarMobile = () => {
        if (painelSprints) {
            painelSprints.classList.add('mobile-open');
            if (mobileOverlay) mobileOverlay.classList.remove('hidden');
        }
    };
    
    const fecharSidebarMobile = () => {
        if (painelSprints) {
            painelSprints.classList.remove('mobile-open');
            if (mobileOverlay) mobileOverlay.classList.add('hidden');
        }
    };
    
    const abrirPainelCenariosMobile = () => {
        if (painelCenarios) {
            painelCenarios.classList.add('mobile-open');
            if (mobileOverlay) mobileOverlay.classList.remove('hidden');
        }
    };
    
    const fecharPainelCenariosMobile = () => {
        if (painelCenarios) {
            painelCenarios.classList.remove('mobile-open');
            if (mobileOverlay) mobileOverlay.classList.add('hidden');
        }
    };
    
    // Botões mobile do menu do topo foram removidos - usando barra de navegação no rodapé
    const btnLogoutMobile = document.getElementById('btn-logout-mobile');
    
    // Controle da Sidebar Mobile (reutiliza variáveis já declaradas acima)
    const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    
    function openSidebar() {
        if (sidebar) {
            sidebar.classList.remove('hidden');
            sidebar.classList.add('sidebar-open');
        }
        if (sidebarOverlay) {
            sidebarOverlay.classList.remove('hidden');
        }
    }
    
    function closeSidebar() {
        if (sidebar) {
            sidebar.classList.remove('sidebar-open');
            // Em mobile, esconde completamente após animação
            setTimeout(() => {
                if (window.innerWidth < 1024) {
                    sidebar.classList.add('hidden');
                }
            }, 300);
        }
        if (sidebarOverlay) {
            sidebarOverlay.classList.add('hidden');
        }
    }
    
    if (btnToggleSidebar) {
        btnToggleSidebar.addEventListener('click', () => {
            if (sidebar && sidebar.classList.contains('sidebar-open')) {
                closeSidebar();
                } else {
                openSidebar();
            }
        });
    }
    
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', () => {
            closeSidebar();
        });
    }
    
    // Fechar sidebar ao clicar em um item do menu (mobile)
    const navMenuItems = document.querySelectorAll('.nav-menu-item');
    navMenuItems.forEach(item => {
        item.addEventListener('click', () => {
            if (window.innerWidth < 1024) {
                closeSidebar();
            }
        });
    });
    
    if (btnLogoutMobile) {
        btnLogoutMobile.addEventListener('click', async () => {
            // Usa authService se disponível, senão usa implementação legada
            if (authService && authService.logout) {
                try {
                    await authService.logout();
                } catch (e) {
                    console.error('Erro ao fazer logout:', e);
                }
            } else {
                await signOut(auth);
            }
        });
    }
    
    // Fechar menus ao clicar no overlay
    if (mobileOverlay) {
        mobileOverlay.addEventListener('click', () => {
            fecharMenuMobile();
            fecharSidebarMobile();
            fecharPainelCenariosMobile();
        });
    }
    
    // Botão para fechar sidebar mobile
    const btnFecharSidebarMobile = document.getElementById('btn-fechar-sidebar-mobile');
    if (btnFecharSidebarMobile) {
        btnFecharSidebarMobile.addEventListener('click', fecharSidebarMobile);
    }
    
    // Botão hambúrguer removido - usando barra de navegação no rodapé
    // A sidebar de sprints pode ser aberta através de outros métodos se necessário
    
    // Exportar funções para uso global
    window.abrirSidebarMobile = abrirSidebarMobile;
    window.fecharSidebarMobile = fecharSidebarMobile;
    window.abrirPainelCenariosMobile = abrirPainelCenariosMobile;
    window.fecharPainelCenariosMobile = fecharPainelCenariosMobile;
    
    // 17. Editor TipTap - Event Listeners
    document.getElementById('save-document-btn').addEventListener('click', async () => {
        await salvarTipTapDocumento();
    });
    
    const btnExportPdf = document.getElementById('btn-exportar-pdf');
    if (btnExportPdf) {
        btnExportPdf.addEventListener('click', () => {
            exportarDocumentoPDF();
        });
    }
    const btnExportDocx = document.getElementById('btn-exportar-docx');
    if (btnExportDocx) {
        btnExportDocx.addEventListener('click', () => {
            exportarDocumentoDOCX();
        });
    }
    const btnExportWiki = document.getElementById('btn-exportar-wiki');
    if (btnExportWiki) {
        btnExportWiki.addEventListener('click', () => {
            exportarDocumentoAzureWiki();
        });
    }

    document.getElementById('btn-voltar-editor').addEventListener('click', () => {
        fecharEditorTipTap();
    });

    // Biblioteca: novo documento
    const btnNovoDoc = document.getElementById('biblioteca-btn-novo-documento');
    if (btnNovoDoc) {
        btnNovoDoc.addEventListener('click', async () => {
            try {
                await abrirEditorTipTap(null);
            } catch (error) {
                console.error('Erro ao abrir editor:', error);
                mostrarModalErro('Erro ao abrir o editor. Tente novamente.');
            }
        });
    } else {
        console.warn('Botão biblioteca-btn-novo-documento não encontrado no DOMContentLoaded');
    }
    
    // Event delegation como fallback para o botão novo documento
    const bibliotecaView = document.getElementById('view-biblioteca-documentos');
    if (bibliotecaView) {
        bibliotecaView.addEventListener('click', async (e) => {
            if (e.target.closest('#biblioteca-btn-novo-documento')) {
                e.preventDefault();
                e.stopPropagation();
                try {
                    await abrirEditorTipTap(null);
                } catch (error) {
                    console.error('Erro ao abrir editor:', error);
                    mostrarModalErro('Erro ao abrir o editor. Tente novamente.');
                }
            }
        });
    }
    // Biblioteca: busca
    const busca = document.getElementById('biblioteca-busca');
    if (busca) {
        busca.addEventListener('input', () => {
            // Sincroniza com o campo do breadcrumb se existir
            const buscaBreadcrumb = document.getElementById('biblioteca-busca-breadcrumb');
            if (buscaBreadcrumb) {
                buscaBreadcrumb.value = busca.value;
            }
            renderizarBibliotecaDocumentos();
        });
    }
    // Biblioteca: busca no breadcrumb
    const buscaBreadcrumb = document.getElementById('biblioteca-busca-breadcrumb');
    if (buscaBreadcrumb) {
        buscaBreadcrumb.addEventListener('input', () => {
            // Sincroniza com o campo do header se existir
            const buscaHeader = document.getElementById('biblioteca-busca');
            if (buscaHeader) {
                buscaHeader.value = buscaBreadcrumb.value;
            }
            renderizarBibliotecaDocumentos();
        });
    }
    // Biblioteca: delegação de eventos para ações nos cards
    const lista = document.getElementById('biblioteca-lista');
    if (lista) {
        lista.addEventListener('click', async (e) => {
            const target = e.target;
            if (!(target instanceof HTMLElement)) return;
            const action = target.getAttribute('data-action');
            const id = target.getAttribute('data-id');
            if (!action || !id) return;
            if (action === 'editar') {
                abrirEditorTipTap(id);
            } else if (action === 'export-pdf') {
                // Exporta diretamente do documento salvo, sem abrir o editor
                exportarDocumentoPDFPorId(id);
            } else if (action === 'export-docx') {
                // Exporta diretamente do documento salvo, sem abrir o editor
                exportarDocumentoDOCXPorId(id);
            } else if (action === 'export-wiki') {
                // Exporta diretamente do documento salvo, sem abrir o editor
                exportarDocumentoWikiPorId(id);
            } else if (action === 'excluir') {
                await excluirTipTapDocumento(id);
            } else if (action === 'mover') {
                // Abre modal para mover documento
                const modal = document.getElementById('modal-editar-pasta-documento');
                if (modal) {
                    atualizarSeletorPastas();
                    const select = document.getElementById('documento-pasta-select');
                    // Define documentoId atual no modal para usar no botão confirmar
                    modal.dataset.documentId = id;
                    const doc = tiptapDocumentsList.find(d => d.id === id);
                    if (select && doc) {
                        select.value = doc.pastaId || 'root';
                    }
                    modal.classList.remove('hidden');
                }
            }
        });
    }
    
    // Modal: Nova Pasta (Biblioteca)
    const btnNovaPasta = document.getElementById('biblioteca-btn-nova-pasta');
    if (btnNovaPasta) {
        btnNovaPasta.addEventListener('click', () => {
            const modal = document.getElementById('modal-nova-pasta');
            if (modal) {
                atualizarSeletorPastas();
                document.getElementById('pasta-nome').value = '';
                document.getElementById('pasta-pai').value = pastaAtualId || 'root';
                modal.classList.remove('hidden');
            }
        });
    }
    
    // Modal: Nova Pasta (Editor)
    const btnNovaPastaEditor = document.getElementById('editor-btn-nova-pasta');
    if (btnNovaPastaEditor) {
        btnNovaPastaEditor.addEventListener('click', () => {
            const modal = document.getElementById('modal-nova-pasta');
            if (modal) {
                atualizarSeletorPastas();
                document.getElementById('pasta-nome').value = '';
                // Define a pasta pai como a pasta atualmente selecionada no editor
                const pastaSelect = document.getElementById('document-pasta-select');
                const pastaAtualEditor = pastaSelect ? pastaSelect.value : 'root';
                document.getElementById('pasta-pai').value = pastaAtualEditor;
                modal.classList.remove('hidden');
            }
        });
    }
    
    const formPasta = document.getElementById('form-pasta');
    if (formPasta) {
        formPasta.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nome = document.getElementById('pasta-nome').value.trim();
            if (!nome) {
                mostrarModalAviso('Nome da pasta é obrigatório.', 'Campo obrigatório');
                return;
            }
            const pastaIdPai = document.getElementById('pasta-pai').value;
            const pastaIdPaiValue = pastaIdPai === 'root' ? null : pastaIdPai;
            await criarPasta(nome, pastaIdPaiValue);
            document.getElementById('modal-nova-pasta').classList.add('hidden');
            formPasta.reset();
            
            // Atualiza o seletor de pastas e opcionalmente seleciona a pasta recém-criada
            atualizarSeletorPastas();
            // Se estiver no editor, seleciona a pasta recém-criada automaticamente
            const editorPastaSelect = document.getElementById('document-pasta-select');
            if (editorPastaSelect) {
                // Aguarda um pouco para garantir que a lista foi atualizada via listener
                setTimeout(() => {
                    const novaPasta = tiptapFoldersList.find(p => 
                        p.nome === nome && 
                        (p.pastaId === pastaIdPaiValue || (p.pastaId === null && pastaIdPaiValue === null))
                    );
                    if (novaPasta && editorPastaSelect) {
                        editorPastaSelect.value = novaPasta.id;
                    }
                }, 500);
            }
        });
    }
    
    const btnCancelarPasta = document.getElementById('btn-cancelar-pasta');
    if (btnCancelarPasta) {
        btnCancelarPasta.addEventListener('click', () => {
            document.getElementById('modal-nova-pasta').classList.add('hidden');
            document.getElementById('form-pasta').reset();
        });
    }
    
    // Modal: Mover Documento
    const btnCancelarMover = document.getElementById('btn-cancelar-mover-documento');
    if (btnCancelarMover) {
        btnCancelarMover.addEventListener('click', () => {
            document.getElementById('modal-editar-pasta-documento').classList.add('hidden');
        });
    }
    
    const btnConfirmarMover = document.getElementById('btn-confirmar-mover-documento');
    if (btnConfirmarMover) {
        btnConfirmarMover.addEventListener('click', async () => {
            const modal = document.getElementById('modal-editar-pasta-documento');
            if (!modal) return;
            const documentId = modal.dataset.documentId;
            if (!documentId) return;
            const select = document.getElementById('documento-pasta-select');
            const pastaId = select ? select.value : 'root';
            await moverDocumentoParaPasta(documentId, pastaId);
            modal.classList.add('hidden');
            delete modal.dataset.documentId;
        });
    }
    
    // Atalhos de teclado para cenários (se necessário)
    
    // ===============================
    // Event Listeners Faltantes
    // ===============================
    
    // Função auxiliar para toggle de senha
    const togglePassword = (inputId, buttonId) => {
        const input = document.getElementById(inputId);
        const button = document.getElementById(buttonId);
        if (!input || !button) return;
        
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        button.textContent = isPassword ? 'Ocultar' : 'Mostrar';
    };
    
    // Toggle de senhas
    const btnTogglePassword = document.getElementById('btn-toggle-password');
    if (btnTogglePassword) {
        btnTogglePassword.addEventListener('click', () => togglePassword('login-password', 'btn-toggle-password'));
    }
    
    const btnToggleSenhaEmail = document.getElementById('btn-toggle-senha-email');
    if (btnToggleSenhaEmail) {
        btnToggleSenhaEmail.addEventListener('click', () => togglePassword('settings-senha-email', 'btn-toggle-senha-email'));
    }
    
    const btnToggleSenhaAtual = document.getElementById('btn-toggle-senha-atual');
    if (btnToggleSenhaAtual) {
        btnToggleSenhaAtual.addEventListener('click', () => togglePassword('settings-senha-atual', 'btn-toggle-senha-atual'));
    }
    
    const btnToggleNovaSenha = document.getElementById('btn-toggle-nova-senha');
    if (btnToggleNovaSenha) {
        btnToggleNovaSenha.addEventListener('click', () => togglePassword('settings-nova-senha', 'btn-toggle-nova-senha'));
    }
    
    const btnToggleConfirmarSenha = document.getElementById('btn-toggle-confirmar-senha');
    if (btnToggleConfirmarSenha) {
        btnToggleConfirmarSenha.addEventListener('click', () => togglePassword('settings-confirmar-senha', 'btn-toggle-confirmar-senha'));
    }
    
    // Botão Esqueci Minha Senha
    const btnForgot = document.getElementById('btn-forgot');
    if (btnForgot) {
        btnForgot.addEventListener('click', () => {
            mostrarView('forgot-password');
        });
    }
    
    // Formulário Esqueci Senha
    const formForgot = document.getElementById('form-forgot-password');
    if (formForgot) {
        formForgot.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('forgot-email').value.trim();
            const errorDiv = document.getElementById('forgot-error');
            const successDiv = document.getElementById('forgot-success');
            
            if (!email) {
                if (errorDiv) {
                    errorDiv.textContent = 'Por favor, digite seu email.';
                    errorDiv.classList.remove('hidden');
                }
                return;
            }
            
            try {
                const authSvc = window.authService || authService;
                if (authSvc && authSvc.sendPasswordResetEmail) {
                    await authSvc.sendPasswordResetEmail(email);
                } else {
                    await sendPasswordResetEmail(auth, email);
                }
                
                if (errorDiv) errorDiv.classList.add('hidden');
                if (successDiv) {
                    successDiv.textContent = 'Link de recuperação enviado! Verifique seu email.';
                    successDiv.classList.remove('hidden');
                }
            } catch (error) {
                console.error('Erro ao enviar email de recuperação:', error);
                if (successDiv) successDiv.classList.add('hidden');
                if (errorDiv) {
                    errorDiv.textContent = error.message || 'Erro ao enviar email de recuperação.';
                    errorDiv.classList.remove('hidden');
                }
            }
        });
    }
    
    // Botão Voltar do Esqueci Senha
    const btnForgotBack = document.getElementById('btn-forgot-back');
    if (btnForgotBack) {
        btnForgotBack.addEventListener('click', () => {
            mostrarView('login');
        });
    }
    
    // Formulário Reset Senha
    const formReset = document.getElementById('form-reset-password');
    if (formReset) {
        formReset.addEventListener('submit', async (e) => {
            e.preventDefault();
            const password = document.getElementById('reset-password').value;
            const confirmPassword = document.getElementById('reset-password-confirm').value;
            const errorDiv = document.getElementById('reset-error');
            const successDiv = document.getElementById('reset-success');
            
            if (password !== confirmPassword) {
                if (errorDiv) {
                    errorDiv.textContent = 'As senhas não coincidem.';
                    errorDiv.classList.remove('hidden');
                }
                return;
            }
            
            try {
                const urlParams = new URLSearchParams(window.location.search);
                const actionCode = urlParams.get('oobCode');
                
                if (!actionCode) {
                    throw new Error('Código de redefinição não encontrado.');
                }
                
                const authSvc = window.authService || authService;
                if (authSvc && authSvc.confirmPasswordReset) {
                    await authSvc.confirmPasswordReset(actionCode, password);
                } else {
                    await confirmPasswordReset(auth, actionCode, password);
                }
                
                if (errorDiv) errorDiv.classList.add('hidden');
                if (successDiv) {
                    successDiv.textContent = 'Senha redefinida com sucesso! Redirecionando...';
                    successDiv.classList.remove('hidden');
                    setTimeout(() => {
                        mostrarView('login');
                    }, 2000);
                }
            } catch (error) {
                console.error('Erro ao redefinir senha:', error);
                if (successDiv) successDiv.classList.add('hidden');
                if (errorDiv) {
                    errorDiv.textContent = error.message || 'Erro ao redefinir senha.';
                    errorDiv.classList.remove('hidden');
                }
            }
        });
    }
    
    // Botão Cancelar Reset
    const btnResetBack = document.getElementById('btn-reset-back');
    if (btnResetBack) {
        btnResetBack.addEventListener('click', () => {
            mostrarView('login');
        });
    }
    
    // Formulário Criar Conta - DESABILITADO: Apenas login permitido para usuários já cadastrados
    const formSignup = document.getElementById('form-signup');
    if (formSignup) {
        formSignup.addEventListener('submit', async (e) => {
            e.preventDefault();
            // Criação de conta desabilitada - apenas login permitido
            const errorDiv = document.getElementById('signup-error');
            if (errorDiv) {
                errorDiv.textContent = 'Criação de conta desabilitada. Apenas login permitido para usuários já cadastrados manualmente no Firebase.';
                errorDiv.classList.remove('hidden');
            }
        });
    }
    
    // Botão Voltar ao Login (do Signup)
    const btnGoLogin = document.getElementById('btn-go-login');
    if (btnGoLogin) {
        btnGoLogin.addEventListener('click', () => {
            mostrarView('login');
        });
    }
    
    // Botão Abrir Configurações (Desktop e Sidebar)
    const btnOpenSettings = document.getElementById('btn-open-settings');
    if (btnOpenSettings) {
        btnOpenSettings.addEventListener('click', () => {
            // Atualizar estado ativo
            const navMenuItems = document.querySelectorAll('.nav-menu-item');
            navMenuItems.forEach(item => {
                item.classList.remove('active');
                if (item.getAttribute('data-view') === 'settings') {
                    item.classList.add('active');
                }
            });
            
            const modal = document.getElementById('modal-settings');
            if (modal) {
                // Preenche email atual
                const emailAtualInput = document.getElementById('settings-email-atual');
                if (emailAtualInput && currentUser) {
                    emailAtualInput.value = currentUser.email || '';
                }
                
                // Verifica se usuário fez login com Google
                const isGoogle = isGoogleUser(currentUser);
                const sectionSenha = document.getElementById('settings-section-senha');
                const sectionSenhaEmail = document.getElementById('settings-section-senha-email');
                const googleMessage = document.getElementById('settings-google-message');
                
                if (isGoogle) {
                    // Ocultar campos de senha para usuários Google
                    if (sectionSenha) {
                        sectionSenha.classList.add('hidden');
                    }
                    if (sectionSenhaEmail) {
                        sectionSenhaEmail.classList.add('hidden');
                    }
                    // Mostrar mensagem informativa (se houver)
                    if (googleMessage) {
                        googleMessage.classList.remove('hidden');
                    }
                } else {
                    // Mostrar campos de senha para usuários email/senha
                    if (sectionSenha) {
                        sectionSenha.classList.remove('hidden');
                    }
                    if (sectionSenhaEmail) {
                        sectionSenhaEmail.classList.remove('hidden');
                    }
                    // Ocultar mensagem informativa
                    if (googleMessage) {
                        googleMessage.classList.add('hidden');
                    }
                }
                
                modal.classList.remove('hidden');
            }
        });
    }
    
    // Botão Salvar Configurações
    const btnSalvarSettings = document.getElementById('btn-salvar-settings');
    if (btnSalvarSettings) {
        btnSalvarSettings.addEventListener('click', async () => {
            const loadingText = document.getElementById('settings-loading-text');
            const loadingSpinner = document.getElementById('settings-loading-spinner');
            
            if (loadingText) loadingText.classList.add('hidden');
            if (loadingSpinner) loadingSpinner.classList.remove('hidden');
            btnSalvarSettings.disabled = true;
            
            try {
                // Alterar Email
                const novoEmailInput = document.getElementById('settings-novo-email');
                const confirmarEmailInput = document.getElementById('settings-confirmar-email');
                const senhaEmailInput = document.getElementById('settings-senha-email');
                if (novoEmailInput && confirmarEmailInput && senhaEmailInput && 
                    novoEmailInput.value.trim() && confirmarEmailInput.value.trim() && senhaEmailInput.value) {
                    const newEmail = novoEmailInput.value.trim();
                    const confirmEmail = confirmarEmailInput.value.trim();
                    const currentPassword = senhaEmailInput.value;
                    
                    if (newEmail !== confirmEmail) {
                        throw new Error('Os emails não coincidem.');
                    }
                    
                    if (newEmail !== currentUser.email) {
                        const authSvc = window.authService || authService;
                        if (authSvc && authSvc.updateEmail) {
                            await authSvc.updateEmail(newEmail, confirmEmail, currentPassword);
                        } else {
                            await alterarEmail(newEmail, confirmEmail, currentPassword);
                        }
                    }
                }
                
                // Alterar Senha (apenas para usuários email/senha)
                const isGoogle = isGoogleUser(currentUser);
                if (!isGoogle) {
                    const senhaAtualInput = document.getElementById('settings-senha-atual');
                    const novaSenhaInput = document.getElementById('settings-nova-senha');
                    const confirmarSenhaInput = document.getElementById('settings-confirmar-senha');
                    
                    if (senhaAtualInput && novaSenhaInput && confirmarSenhaInput && 
                        senhaAtualInput.value && novaSenhaInput.value && confirmarSenhaInput.value) {
                        
                        if (novaSenhaInput.value !== confirmarSenhaInput.value) {
                            throw new Error('As senhas não coincidem.');
                        }
                        
                        const authSvc = window.authService || authService;
                        if (authSvc && authSvc.updatePassword) {
                            await authSvc.updatePassword(novaSenhaInput.value, confirmarSenhaInput.value, senhaAtualInput.value);
                        } else {
                            await alterarSenha(novaSenhaInput.value, confirmarSenhaInput.value, senhaAtualInput.value);
                        }
                    }
                }
                
                mostrarModalSucesso('Configurações salvas com sucesso!');
                
                // Fecha o modal
                const modal = document.getElementById('modal-settings');
                if (modal) {
                    modal.classList.add('hidden');
                }
                
                // Limpa campos
                if (novoEmailInput) novoEmailInput.value = '';
                if (confirmarEmailInput) confirmarEmailInput.value = '';
                if (senhaEmailInput) senhaEmailInput.value = '';
                if (senhaAtualInput) senhaAtualInput.value = '';
                if (novaSenhaInput) novaSenhaInput.value = '';
                if (confirmarSenhaInput) confirmarSenhaInput.value = '';
                
            } catch (error) {
                console.error('Erro ao salvar configurações:', error);
                mostrarModalErro(error.message || 'Erro ao salvar configurações. Verifique os campos e tente novamente.');
            } finally {
                if (loadingText) loadingText.classList.remove('hidden');
                if (loadingSpinner) loadingSpinner.classList.add('hidden');
                btnSalvarSettings.disabled = false;
            }
        });
    }
    
    // Botão Cancelar Configurações
    const btnCancelarSettings = document.getElementById('btn-cancelar-settings');
    if (btnCancelarSettings) {
        btnCancelarSettings.addEventListener('click', () => {
            const modal = document.getElementById('modal-settings');
            if (modal) {
                modal.classList.add('hidden');
            }
        });
    }
    
    // Botão Logout Desktop
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', async () => {
            const authSvc = window.authService || authService;
            if (authSvc && authSvc.logout) {
                try {
                    await authSvc.logout();
                } catch (e) {
                    console.error('Erro ao fazer logout:', e);
                }
            } else {
                await signOut(auth);
            }
        });
    }
    
    // Botão Transferir Propriedade
    const btnTransferirPropriedade = document.getElementById('btn-transferir-propriedade');
    if (btnTransferirPropriedade) {
        btnTransferirPropriedade.addEventListener('click', async () => {
            const input = document.getElementById('compartilhar-transferir-email');
            if (!input) return;
            
            const email = input.value.trim();
            if (!email) {
                mostrarModalAviso('Por favor, digite o email do novo proprietário.', 'Campo obrigatório');
                return;
            }
            
            const modal = document.getElementById('modal-compartilhar');
            if (!modal) return;
            
            const tipo = modal.dataset.tipo;
            const recursoId = modal.dataset.recursoId;
            
            if (!tipo || !recursoId) {
                mostrarModalErro('Informações do recurso não encontradas.', 'Erro');
                return;
            }
            
            try {
                await transferirPropriedade(tipo, recursoId, email);
                input.value = '';
                mostrarModalSucesso('Propriedade transferida com sucesso!');
                modal.classList.add('hidden');
            } catch (error) {
                console.error('Erro ao transferir propriedade:', error);
                mostrarModalErro(error.message || 'Erro ao transferir propriedade.');
            }
        });
    }
    
    // Botão Fechar Modal Compartilhar (Footer)
    const btnFecharModalCompartilharFooter = document.getElementById('btn-fechar-modal-compartilhar-footer');
    if (btnFecharModalCompartilharFooter) {
        btnFecharModalCompartilharFooter.addEventListener('click', () => {
            const modal = document.getElementById('modal-compartilhar');
            if (modal) {
                modal.classList.add('hidden');
            }
        });
    }
    
});

// ===============================
// Funções auxiliares (fora do DOMContentLoaded)
// ===============================

// Funções auxiliares para detecção de mudanças (se necessário no futuro)
const getDocumentoFormState = () => {
    return {
        titulo: document.getElementById('documento-titulo-view')?.value.trim() || '',
        conteudo: documentoEditor ? documentoEditor.getMarkdown() : ''
    };
};

const hasDocumentoFormChanges = () => {
    if (!documentoFormInitialState) return false;
    const currentState = getDocumentoFormState();
    return currentState.titulo !== documentoFormInitialState.titulo ||
           currentState.conteudo !== documentoFormInitialState.conteudo;
};

// Funções auxiliares para status e alterações
const mostrarStatusDocumento = (mensagem, tipo = 'success') => {
    const indicator = document.getElementById('documento-status-indicator');
    const icon = document.getElementById('documento-status-icon');
    const text = document.getElementById('documento-status-text');
    
    if (!indicator || !text) return;
    
    indicator.classList.remove('hidden');
    text.textContent = mensagem;
    
    // Atualiza ícone baseado no tipo
    if (icon) {
        if (tipo === 'success') {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>';
            indicator.className = indicator.className.replace(/text-\w+-600/g, '') + ' text-green-600';
        } else if (tipo === 'saving') {
            icon.innerHTML = '<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>';
            icon.classList.add('animate-spin');
            indicator.className = indicator.className.replace(/text-\w+-600/g, '') + ' text-blue-600';
        } else {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>';
            indicator.className = indicator.className.replace(/text-\w+-600/g, '') + ' text-red-600';
        }
    }
};

const ocultarStatusDocumento = () => {
    const indicator = document.getElementById('documento-status-indicator');
    if (indicator) {
        indicator.classList.add('hidden');
    }
};

const mostrarAlteracoesNaoSalvas = () => {
    const indicator = document.getElementById('documento-alteracoes-indicator');
    if (indicator && hasDocumentoFormChanges()) {
        indicator.classList.remove('hidden');
    }
};

const ocultarAlteracoesNaoSalvas = () => {
    const indicator = document.getElementById('documento-alteracoes-indicator');
    if (indicator) {
        indicator.classList.add('hidden');
    }
};

const atualizarContadorPalavras = () => {
    if (!documentoEditor) return;
    const conteudo = documentoEditor.getMarkdown() || '';
    const palavras = conteudo.trim() ? conteudo.trim().split(/\s+/).length : 0;
    const contador = document.getElementById('documento-contador-palavras');
    if (contador) {
        contador.textContent = `${palavras} palavra${palavras !== 1 ? 's' : ''}`;
    }
};

let documentoChangeListeners = [];

const adicionarListenersDetectarMudancas = () => {
    const tituloInput = document.getElementById('documento-titulo-view');
    
    const handleTituloChange = () => {
        mostrarAlteracoesNaoSalvas();
    };
    
    if (tituloInput) {
        tituloInput.addEventListener('input', handleTituloChange);
        documentoChangeListeners.push({ element: tituloInput, event: 'input', handler: handleTituloChange });
    }
};

const removerListenersDetectarMudancas = () => {
    documentoChangeListeners.forEach(({ element, event, handler }) => {
        element.removeEventListener(event, handler);
    });
    documentoChangeListeners = [];
};

const salvarDocumentoView = async () => {
    // Verificar autenticação
    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso('Você precisa estar autenticado para salvar documentos.', 'Autenticação necessária');
        return;
    }
    
    if (!documentoEditor) {
        mostrarModalAviso('Editor não inicializado. Por favor, recarregue a página.', 'Editor indisponível');
        console.error('Editor não inicializado ao tentar salvar');
        return;
    }
    
    const titulo = document.getElementById('documento-titulo-view').value.trim();
    if (!titulo) {
        mostrarModalAviso('O título do documento é obrigatório.', 'Campo obrigatório');
        const tituloInput = document.getElementById('documento-titulo-view');
        if (tituloInput) {
            tituloInput.focus();
        }
        return;
    }
    
    let conteudo;
    try {
        conteudo = documentoEditor.getMarkdown();
    } catch (error) {
        console.error('Erro ao obter conteúdo do editor:', error);
        mostrarModalErro('Erro ao obter conteúdo do editor. Por favor, tente novamente.');
        return;
    }
    
    const timestamp = new Date().toISOString();
    const view = document.getElementById('view-editar-documento');
    const bibliotecaIdFromView = view?.dataset.bibliotecaId || null;
    
    // Desabilita botão e mostra loading
    const btnSalvar = document.getElementById('btn-salvar-documento-view');
    const spinner = document.getElementById('documento-salvar-spinner');
    const textoSalvar = document.getElementById('documento-salvar-text');
    const estadoInicialBtn = { disabled: btnSalvar?.disabled, spinnerHidden: spinner?.classList.contains('hidden') };
    
    if (btnSalvar) btnSalvar.disabled = true;
    if (spinner) spinner.classList.remove('hidden');
    if (textoSalvar) textoSalvar.textContent = 'Salvando...';
    
    mostrarStatusDocumento('Salvando documento...', 'saving');
    
    try {
        if (documentoEditandoId) {
            // Edição - busca o documento para manter tipo e bibliotecaId
            let dadosExistentes = null;
            if (firestoreService && firestoreService.get) {
                dadosExistentes = await firestoreService.get(DOCUMENTS_COLLECTION, documentoEditandoId);
                if (!dadosExistentes) {
                    mostrarModalErro('Documento não encontrado.');
                    return;
                }
            } else {
                const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoEditandoId));
                if (!docSnap.exists()) {
                    mostrarModalErro('Documento não encontrado.');
                    return;
                }
                dadosExistentes = docSnap.data();
            }
            
            const dadosDocumento = {
                titulo: titulo,
                conteudo: conteudo,
                tipo: dadosExistentes.tipo || 'independente',
                atualizadoEm: timestamp,
                bibliotecaId: dadosExistentes.bibliotecaId || bibliotecaIdFromView || null
            };
            
            // Usa firestoreService se disponível
            if (firestoreService && firestoreService.update) {
                await firestoreService.update(DOCUMENTS_COLLECTION, documentoEditandoId, dadosDocumento);
            } else {
                await updateDoc(doc(db, DOCUMENTS_COLLECTION, documentoEditandoId), dadosDocumento);
            }
            mostrarStatusDocumento('Documento atualizado com sucesso!', 'success');
            
            // Se é documento de biblioteca, atualiza a lista do modal de gerenciamento se estiver aberto
            const bibliotecaIdAtual = dadosExistentes.bibliotecaId || bibliotecaIdFromView;
            if (bibliotecaIdAtual) {
                const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                if (modalGerenciar && !modalGerenciar.classList.contains('hidden')) {
                    renderizarDocumentosBiblioteca(bibliotecaIdAtual);
                }
            }
        } else {
            // Criação
            const tipo = bibliotecaIdFromView ? 'biblioteca' : 'independente';
            const dadosDocumento = {
                titulo: titulo,
                conteudo: conteudo,
                tipo: tipo,
                criadoEm: timestamp,
                atualizadoEm: timestamp,
                criadoPor: currentUser.uid,
                ownerId: currentUser.uid, // ID do usuário que criou o documento
                sharedWith: {}, // Mapa de permissões: { userId: 'viewer' | 'editor' }
                sharedWithIds: [], // Array materializado dos IDs que têm acesso
                bibliotecaId: bibliotecaIdFromView || null
            };
            
            // Usa firestoreService se disponível
            let novoDocId;
            if (firestoreService && firestoreService.add) {
                novoDocId = await firestoreService.add(DOCUMENTS_COLLECTION, dadosDocumento);
            } else {
                const novoDocRef = await addDoc(collection(db, DOCUMENTS_COLLECTION), dadosDocumento);
                novoDocId = novoDocRef.id;
            }
            
            // Se é documento de biblioteca, adiciona à biblioteca
            if (bibliotecaIdFromView) {
                const biblioteca = bibliotecas.find(b => b.id === bibliotecaIdFromView);
                if (biblioteca) {
                    const novosDocumentos = [...(biblioteca.documentos || []), novoDocId];
                    // Usa firestoreService se disponível
                    if (firestoreService && firestoreService.update) {
                        await firestoreService.update(BIBLIOTECAS_COLLECTION, bibliotecaIdFromView, {
                            documentos: novosDocumentos,
                            atualizadoEm: timestamp
                        });
                    } else {
                        await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaIdFromView), {
                            documentos: novosDocumentos,
                            atualizadoEm: timestamp
                        });
                    }
                    
                    // Se modal de gerenciamento está aberto, atualiza lista
                    const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                    if (modalGerenciar && !modalGerenciar.classList.contains('hidden')) {
                        renderizarDocumentosBiblioteca(bibliotecaIdFromView);
                    }
                }
            }
            
            mostrarStatusDocumento('Documento criado com sucesso!', 'success');
            
            // Atualiza documentoEditandoId para modo de edição
            documentoEditandoId = novoDocId;
            
            // Mostra botões de exclusão
            const btnExcluir = document.getElementById('btn-excluir-documento-view');
            const btnExcluirFooter = document.getElementById('btn-excluir-documento-view-footer');
            if (btnExcluir) {
                btnExcluir.classList.remove('hidden');
                btnExcluir.disabled = false;
            }
            if (btnExcluirFooter) {
                btnExcluirFooter.classList.remove('hidden');
            }
        }
        
        // Limpa bibliotecaId do view
        if (view) delete view.dataset.bibliotecaId;
        
        // Atualiza estado inicial após salvar
        documentoFormInitialState = getDocumentoFormState();
        ocultarAlteracoesNaoSalvas();
        
        // Força atualização da lista se estiver na aba correta
        if (documentosAbaAtiva === 'independente') {
            renderizarListaDocumentosIndependentes();
        }
        
        // Aguarda um pouco para mostrar mensagem de sucesso, depois fecha
        setTimeout(() => {
            fecharViewDocumento(true);
        }, 1500);
        
    } catch (e) {
        console.error('Erro ao salvar documento:', e);
        
        // Mensagens de erro mais específicas
        let mensagemErro = 'Não foi possível salvar o documento.';
        if (e.code === 'permission-denied') {
            mensagemErro = 'Você não tem permissão para salvar documentos. Verifique suas permissões no Firestore.';
        } else if (e.code === 'unavailable') {
            mensagemErro = 'Serviço indisponível. Verifique sua conexão com a internet.';
        } else if (e.message) {
            mensagemErro = `Erro ao salvar: ${e.message}`;
        }
        
        mostrarStatusDocumento(mensagemErro, 'error');
        mostrarModalErro(mensagemErro);
    } finally {
        // Reabilita botão e esconde loading
        if (btnSalvar) btnSalvar.disabled = false;
        if (spinner) spinner.classList.add('hidden');
        if (textoSalvar) textoSalvar.textContent = 'Salvar Documento';
    }
};

// Mantém função salvarDocumento original para compatibilidade com modal (deprecated)
const salvarDocumento = async () => {
    // Redireciona para salvarDocumentoView se estiver na view
    const view = document.getElementById('view-editar-documento');
    if (view && !view.classList.contains('hidden')) {
        return salvarDocumentoView();
    }
    
    // Se ainda está usando o modal antigo (deprecated - não deve acontecer mais)
    mostrarModalInfo('Por favor, use a nova tela de edição de documentos.', 'Informação');
    debugLog('Tentativa de usar modal deprecated de documentos');
    return;
};

// Função antiga para compatibilidade (mantida apenas por segurança)
const salvarDocumentoOld = async () => {
    // Verificar autenticação
    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso('Você precisa estar autenticado para salvar documentos.', 'Autenticação necessária');
        return;
    }
    
    if (!documentoEditor) {
        mostrarModalAviso('Editor não inicializado. Por favor, feche e abra o modal novamente.', 'Editor indisponível');
        console.error('Editor não inicializado ao tentar salvar');
        return;
    }
    
    const titulo = document.getElementById('documento-titulo').value.trim();
    if (!titulo) {
        mostrarModalAviso('O título do documento é obrigatório.', 'Campo obrigatório');
        return;
    }
    
    let conteudo;
    try {
        conteudo = documentoEditor.getMarkdown();
    } catch (error) {
        console.error('Erro ao obter conteúdo do editor:', error);
        mostrarModalErro('Erro ao obter conteúdo do editor. Por favor, tente novamente.');
        return;
    }
    
    const timestamp = new Date().toISOString();
    const modal = document.getElementById('modal-documento-independente');
    const bibliotecaIdFromModal = modal?.dataset.bibliotecaId || null;
    
    try {
        if (documentoEditandoId) {
            // Edição - busca o documento para manter tipo e bibliotecaId
            let dadosExistentes = null;
            if (firestoreService && firestoreService.get) {
                dadosExistentes = await firestoreService.get(DOCUMENTS_COLLECTION, documentoEditandoId);
                if (!dadosExistentes) {
                    mostrarModalErro('Documento não encontrado.');
                    return;
                }
            } else {
                const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoEditandoId));
                if (!docSnap.exists()) {
                    mostrarModalErro('Documento não encontrado.');
                    return;
                }
                dadosExistentes = docSnap.data();
            }
            
            const dadosDocumento = {
                titulo: titulo,
                conteudo: conteudo,
                tipo: dadosExistentes.tipo || 'independente',
                atualizadoEm: timestamp,
                bibliotecaId: dadosExistentes.bibliotecaId || bibliotecaIdFromModal || null
            };
            
            // Usa firestoreService se disponível
            if (firestoreService && firestoreService.update) {
                await firestoreService.update(DOCUMENTS_COLLECTION, documentoEditandoId, dadosDocumento);
            } else {
                await updateDoc(doc(db, DOCUMENTS_COLLECTION, documentoEditandoId), dadosDocumento);
            }
            mostrarModalSucesso('Documento atualizado com sucesso!');
            
            // Se é documento de biblioteca, atualiza a lista do modal de gerenciamento se estiver aberto
            const bibliotecaIdAtual = dadosExistentes.bibliotecaId || bibliotecaIdFromModal;
            if (bibliotecaIdAtual) {
                const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                if (modalGerenciar && !modalGerenciar.classList.contains('hidden')) {
                    renderizarDocumentosBiblioteca(bibliotecaIdAtual);
                }
            }
        } else {
            // Criação
            if (!currentUser || !currentUser.uid) {
                mostrarModalAviso('Você precisa estar autenticado para criar documentos.', 'Autenticação necessária');
                return;
            }
            
            const tipo = bibliotecaIdFromModal ? 'biblioteca' : 'independente';
            const dadosDocumento = {
                titulo: titulo,
                conteudo: conteudo,
                tipo: tipo,
                criadoEm: timestamp,
                atualizadoEm: timestamp,
                criadoPor: currentUser.uid, // Sempre usar o UID do usuário logado
                ownerId: currentUser.uid, // ID do usuário que criou o documento
                sharedWith: {}, // Mapa de permissões: { userId: 'viewer' | 'editor' }
                sharedWithIds: [], // Array materializado dos IDs que têm acesso
                bibliotecaId: bibliotecaIdFromModal || null
            };
            
            // Usa firestoreService se disponível
            let novoDocId;
            if (firestoreService && firestoreService.add) {
                novoDocId = await firestoreService.add(DOCUMENTS_COLLECTION, dadosDocumento);
            } else {
                const novoDocRef = await addDoc(collection(db, DOCUMENTS_COLLECTION), dadosDocumento);
                novoDocId = novoDocRef.id;
            }
            
            // Se é documento de biblioteca, adiciona à biblioteca
            if (bibliotecaIdFromModal) {
                const biblioteca = bibliotecas.find(b => b.id === bibliotecaIdFromModal);
                if (biblioteca) {
                    const novosDocumentos = [...(biblioteca.documentos || []), novoDocId];
                    // Usa firestoreService se disponível
                    if (firestoreService && firestoreService.update) {
                        await firestoreService.update(BIBLIOTECAS_COLLECTION, bibliotecaIdFromModal, {
                            documentos: novosDocumentos,
                            atualizadoEm: timestamp
                        });
                    } else {
                        await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaIdFromModal), {
                            documentos: novosDocumentos,
                            atualizadoEm: timestamp
                        });
                    }
                    
                    // Se modal de gerenciamento está aberto, atualiza lista
                    const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                    if (!modalGerenciar.classList.contains('hidden')) {
                        renderizarDocumentosBiblioteca(bibliotecaIdFromModal);
                    }
                }
            }
            
            mostrarModalSucesso('Documento criado com sucesso!');
        }
        
        // Limpa bibliotecaId do modal
        if (modal) delete modal.dataset.bibliotecaId;
        
        fecharModalDocumento();
        
        // Força atualização da lista se estiver na aba correta
        if (documentosAbaAtiva === 'independente') {
            renderizarListaDocumentosIndependentes();
        }
    } catch (e) {
        console.error('Erro ao salvar documento:', e);
        
        // Mensagens de erro mais específicas
        let mensagemErro = 'Não foi possível salvar o documento.';
        if (e.code === 'permission-denied') {
            mensagemErro = 'Você não tem permissão para salvar documentos. Verifique suas permissões no Firestore.';
        } else if (e.code === 'unavailable') {
            mensagemErro = 'Serviço indisponível. Verifique sua conexão com a internet.';
        } else if (e.message) {
            mensagemErro = `Erro ao salvar: ${e.message}`;
        }
        
        mostrarModalErro(mensagemErro);
    }
};

// Usa firestoreService se disponível, senão usa implementação legada
const excluirDocumento = async (documentoId) => {
    if (!confirm('Tem certeza que deseja excluir este documento?')) {
        return;
    }
    
    try {
        // Busca o documento para verificar se está em alguma biblioteca
        let documento = null;
        if (firestoreService && firestoreService.get) {
            documento = await firestoreService.get(DOCUMENTS_COLLECTION, documentoId);
        } else {
            const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
            documento = docSnap.exists() ? docSnap.data() : null;
        }
        const bibliotecaId = documento?.bibliotecaId;
        
        // Remove o documento
        if (firestoreService && firestoreService.delete) {
            await firestoreService.delete(DOCUMENTS_COLLECTION, documentoId);
        } else {
            await deleteDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
        }
        
        // Se estava em uma biblioteca, remove da biblioteca também
        if (bibliotecaId) {
            try {
                // Tenta obter do estado primeiro (já sincronizado via onSnapshot)
                let biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
                
                // Se não encontrou no estado, busca no Firestore
                if (!biblioteca) {
                    if (firestoreService && firestoreService.get) {
                        biblioteca = await firestoreService.get(BIBLIOTECAS_COLLECTION, bibliotecaId);
                    } else {
                        const bibliotecaSnap = await getDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaId));
                        biblioteca = bibliotecaSnap.exists() ? { id: bibliotecaSnap.id, ...bibliotecaSnap.data() } : null;
                    }
                }
                
                if (biblioteca) {
                    const novosDocumentos = (biblioteca.documentos || []).filter(id => id !== documentoId);
                    if (firestoreService && firestoreService.update) {
                        await firestoreService.update(BIBLIOTECAS_COLLECTION, bibliotecaId, {
                            documentos: novosDocumentos,
                            atualizadoEm: new Date().toISOString()
                        });
                    } else {
                        await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaId), {
                            documentos: novosDocumentos,
                            atualizadoEm: new Date().toISOString()
                        });
                    }
                    
                    // Atualiza lista se modal de gerenciamento estiver aberto
                    const modalGerenciar = document.getElementById('modal-gerenciar-biblioteca');
                    if (modalGerenciar && !modalGerenciar.classList.contains('hidden')) {
                        renderizarDocumentosBiblioteca(bibliotecaId);
                    }
                }
            } catch (e) {
                console.error('Erro ao atualizar biblioteca após exclusão:', e);
            }
        }
        
        mostrarModalSucesso('Documento excluído com sucesso!');
    } catch (e) {
        console.error('Erro ao excluir documento:', e);
        mostrarModalErro('Não foi possível excluir o documento.');
    }
};

// Funções CRUD para Bibliotecas
const abrirModalBiblioteca = (bibliotecaId = null) => {
    const modal = document.getElementById('modal-biblioteca');
    const form = document.getElementById('form-biblioteca');
    
    bibliotecaEditandoId = bibliotecaId;
    
    if (bibliotecaId) {
        document.getElementById('modal-biblioteca-titulo').textContent = 'Editar Biblioteca';
        const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
        if (!biblioteca) return;
        
        document.getElementById('biblioteca-nome').value = biblioteca.nome || '';
        document.getElementById('biblioteca-descricao').value = biblioteca.descricao || '';
    } else {
        document.getElementById('modal-biblioteca-titulo').textContent = 'Criar Nova Biblioteca';
        form.reset();
    }
    
    modal.classList.remove('hidden');
};

const fecharModalBiblioteca = () => {
    const modal = document.getElementById('modal-biblioteca');
    modal.classList.add('hidden');
    bibliotecaEditandoId = null;
};

const salvarBiblioteca = async () => {
    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso('Você precisa estar autenticado para criar bibliotecas.', 'Autenticação necessária');
        return;
    }
    
    const nome = document.getElementById('biblioteca-nome').value.trim();
    if (!nome) {
        mostrarModalAviso('O nome da biblioteca é obrigatório.', 'Campo obrigatório');
        return;
    }
    
    const descricao = document.getElementById('biblioteca-descricao').value.trim();
    const timestamp = new Date().toISOString();
    
    try {
        const dadosBiblioteca = {
            nome: nome,
            descricao: descricao,
            atualizadoEm: timestamp,
            criadoPor: currentUser.uid // Sempre usar o UID do usuário logado
        };
        
        if (bibliotecaEditandoId) {
            // Edição
            const biblioteca = bibliotecas.find(b => b.id === bibliotecaEditandoId);
            dadosBiblioteca.documentos = biblioteca?.documentos || [];
            // Usa firestoreService se disponível
            if (firestoreService && firestoreService.update) {
                await firestoreService.update(BIBLIOTECAS_COLLECTION, bibliotecaEditandoId, dadosBiblioteca);
            } else {
                await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaEditandoId), dadosBiblioteca);
            }
            mostrarModalSucesso('Biblioteca atualizada com sucesso!');
        } else {
            // Criação
            dadosBiblioteca.documentos = [];
            dadosBiblioteca.criadoEm = timestamp;
            dadosBiblioteca.ownerId = currentUser.uid;
            dadosBiblioteca.sharedWith = {};
            dadosBiblioteca.sharedWithIds = [];
            // Usa firestoreService se disponível
            if (firestoreService && firestoreService.add) {
                await firestoreService.add(BIBLIOTECAS_COLLECTION, dadosBiblioteca);
            } else {
                await addDoc(collection(db, BIBLIOTECAS_COLLECTION), dadosBiblioteca);
            }
            mostrarModalSucesso('Biblioteca criada com sucesso!');
        }
        
        fecharModalBiblioteca();
    } catch (e) {
        console.error('Erro ao salvar biblioteca:', e);
        
        // Mensagens de erro mais específicas
        let mensagemErro = 'Não foi possível salvar a biblioteca.';
        if (e.code === 'permission-denied') {
            mensagemErro = 'Você não tem permissão para salvar bibliotecas. Verifique suas permissões no Firestore.';
        } else if (e.code === 'unavailable') {
            mensagemErro = 'Serviço indisponível. Verifique sua conexão com a internet.';
        } else if (e.message) {
            mensagemErro = `Erro ao salvar: ${e.message}`;
        }
        
        mostrarModalErro(mensagemErro);
    }
};

// Usa firestoreService se disponível, senão usa implementação legada
const excluirBiblioteca = async (bibliotecaId) => {
    if (!confirm('Tem certeza que deseja excluir esta biblioteca? Todos os documentos vinculados serão removidos.')) {
        return;
    }
    
    try {
        const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
        
        // Remove documentos vinculados
        if (biblioteca?.documentos && biblioteca.documentos.length > 0) {
            for (const docId of biblioteca.documentos) {
                try {
                    // Usa firestoreService se disponível
                    if (firestoreService && firestoreService.delete) {
                        await firestoreService.delete(DOCUMENTS_COLLECTION, docId);
                    } else {
                        await deleteDoc(doc(db, DOCUMENTS_COLLECTION, docId));
                    }
                } catch (e) {
                    console.error(`Erro ao excluir documento ${docId}:`, e);
                }
            }
        }
        
        // Remove a biblioteca
        if (firestoreService && firestoreService.delete) {
            await firestoreService.delete(BIBLIOTECAS_COLLECTION, bibliotecaId);
        } else {
            await deleteDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaId));
        }
        mostrarModalSucesso('Biblioteca excluída com sucesso!');
    } catch (e) {
        console.error('Erro ao excluir biblioteca:', e);
        mostrarModalErro('Não foi possível excluir a biblioteca.');
    }
};

// Gerenciar documentos dentro de uma biblioteca
const abrirModalGerenciarBiblioteca = (bibliotecaId) => {
    const modal = document.getElementById('modal-gerenciar-biblioteca');
    const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
    
    if (!biblioteca) return;
    
    bibliotecaEditandoId = bibliotecaId;
    document.getElementById('modal-gerenciar-biblioteca-titulo').textContent = biblioteca.nome;
    document.getElementById('biblioteca-descricao-view').textContent = biblioteca.descricao || 'Sem descrição';
    
    renderizarDocumentosBiblioteca(bibliotecaId);
    modal.classList.remove('hidden');
};

const fecharModalGerenciarBiblioteca = () => {
    const modal = document.getElementById('modal-gerenciar-biblioteca');
    modal.classList.add('hidden');
    bibliotecaEditandoId = null;
    
    // Remove listener de documentos da biblioteca quando fecha o modal
    if (unsubscribeDocumentosBiblioteca) {
        unsubscribeDocumentosBiblioteca();
        unsubscribeDocumentosBiblioteca = null;
    }
};

const renderizarDocumentosBiblioteca = (bibliotecaId) => {
    const lista = document.getElementById('biblioteca-lista-documentos');
    if (!lista) return;
    
    const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
    
    if (!biblioteca) {
        lista.innerHTML = '<p class="text-red-500 text-center py-4">Biblioteca não encontrada.</p>';
        return;
    }
    
    if (!biblioteca.documentos || biblioteca.documentos.length === 0) {
        lista.innerHTML = '<p class="text-gray-500 text-center py-4">Nenhum documento nesta biblioteca.</p>';
        return;
    }
    
    // Usa listener reativo ao invés de getDoc
    subscribeToDocumentosBiblioteca(bibliotecaId);
};

// Redireciona para usar a view ao invés do modal
const abrirModalDocumentoBiblioteca = async (documentoId, bibliotecaId) => {
    abrirViewDocumento(documentoId, bibliotecaId);
};

// Função antiga mantida por compatibilidade (não deve ser usada)
const abrirModalDocumentoBibliotecaOld = async (documentoId, bibliotecaId) => {
    // Verificar autenticação
    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso('Você precisa estar autenticado para criar ou editar documentos.', 'Autenticação necessária');
        return;
    }
    
    // Verificar se Toast UI Editor está disponível
    let ToastUIEditor = null;
    if (typeof toastui !== 'undefined' && toastui.Editor) {
        ToastUIEditor = toastui.Editor;
    } else if (typeof window.toastui !== 'undefined' && window.toastui.Editor) {
        ToastUIEditor = window.toastui.Editor;
    } else if (typeof Editor !== 'undefined') {
        // Tenta o namespace global direto
        ToastUIEditor = Editor;
    } else {
        mostrarModalErro('Editor Markdown não está disponível. Por favor, recarregue a página.', 'Editor não disponível');
        console.error('Toast UI Editor não está carregado');
        return;
    }
    
    // Similar ao abrirModalDocumento mas com tipo 'biblioteca'
    const modal = document.getElementById('modal-documento-independente');
    const form = document.getElementById('form-documento-independente');
    const container = document.getElementById('documento-md-editor-container');
    
    if (!modal || !form || !container) {
        mostrarModalErro('Erro ao abrir modal de documento. Elementos não encontrados.');
        console.error('Elementos do modal não encontrados:', { modal, form, container });
        return;
    }
    
    if (!bibliotecaId) {
        mostrarModalAviso('ID da biblioteca não informado.', 'Informação faltando');
        return;
    }
    
    documentoEditandoId = documentoId;
    
    try {
        if (documentoId) {
            // Busca o documento
            const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
            if (!docSnap.exists()) {
                mostrarModalErro('Documento não encontrado.');
                return;
            }
            
            const documento = { id: docSnap.id, ...docSnap.data() };
            
            const tituloEl = document.getElementById('modal-documento-titulo');
            const tituloInput = document.getElementById('documento-titulo');
            if (tituloEl) tituloEl.textContent = 'Editar Documento da Biblioteca';
            if (tituloInput) tituloInput.value = documento.titulo || '';
            
            const conteudo = documento.conteudo || '';
            
            container.innerHTML = '';
            if (documentoEditor) {
                documentoEditor.destroy();
                documentoEditor = null;
            }
            
            const editorElement = document.createElement('div');
            container.appendChild(editorElement);
            
            try {
                documentoEditor = new ToastUIEditor({
                    el: editorElement,
                    height: '400px',
                    initialEditType: 'markdown',
                    previewStyle: 'vertical',
                    placeholder: 'Digite o conteúdo do documento em Markdown...',
                    toolbarItems: [
                        ['heading', 'bold', 'italic', 'strikethrough'],
                        ['hr', 'quote'],
                        ['ul', 'ol', 'task', 'indent', 'outdent'],
                        ['table', 'image', 'link'],
                        ['code', 'codeblock']
                    ],
                    initialValue: conteudo
                });
            } catch (editorError) {
                console.error('Erro ao inicializar ToastUI Editor:', editorError);
                mostrarModalErro('Erro ao inicializar o editor. Por favor, tente novamente.', 'Erro no editor');
                return;
            }
        } else {
            // Novo documento
            const tituloEl = document.getElementById('modal-documento-titulo');
            if (tituloEl) tituloEl.textContent = 'Novo Documento da Biblioteca';
            form.reset();
            container.innerHTML = '';
            if (documentoEditor) {
                documentoEditor.destroy();
                documentoEditor = null;
            }
            
            const editorElement = document.createElement('div');
            container.appendChild(editorElement);
            
            try {
                documentoEditor = new ToastUIEditor({
                    el: editorElement,
                    height: '400px',
                    initialEditType: 'markdown',
                    previewStyle: 'vertical',
                    placeholder: 'Digite o conteúdo do documento em Markdown...',
                    toolbarItems: [
                        ['heading', 'bold', 'italic', 'strikethrough'],
                        ['hr', 'quote'],
                        ['ul', 'ol', 'task', 'indent', 'outdent'],
                        ['table', 'image', 'link'],
                        ['code', 'codeblock']
                    ],
                    initialValue: ''
                });
            } catch (editorError) {
                console.error('Erro ao inicializar ToastUI Editor:', editorError);
                mostrarModalErro('Erro ao inicializar o editor. Por favor, tente novamente.', 'Erro no editor');
                return;
            }
        }
        
        // Armazena bibliotecaId para uso no salvar
        modal.dataset.bibliotecaId = bibliotecaId;
        modal.classList.remove('hidden');
    } catch (error) {
        console.error('Erro ao inicializar editor ou buscar documento:', error);
        
        // Mensagens de erro mais específicas
        let mensagemErro = 'Erro ao carregar documento.';
        if (error.message) {
            mensagemErro = `Erro ao carregar documento: ${error.message}`;
        }
        
        mostrarModalErro(mensagemErro);
    }
};

const adicionarDocumentoNaBiblioteca = async () => {
    if (!bibliotecaEditandoId) return;
    
    // Abre modal para criar novo documento vinculado à biblioteca
    abrirModalDocumentoBiblioteca(null, bibliotecaEditandoId);
};

// Funções de Exportação de Documentos
const mostrarOpcoesExportacao = async (documentoId, tituloDocumento, tipo) => {
    const opcao = prompt(`Escolha o formato de exportação:\n1 - Markdown (.md)\n2 - PDF\n\nDigite 1 ou 2:`);
    
    if (!opcao) return;
    
    if (opcao === '1') {
        await exportarDocumentoMarkdown(documentoId, tituloDocumento);
    } else if (opcao === '2') {
        await exportarDocumentoPDFLegacy(documentoId, tituloDocumento);
    } else {
        mostrarModalAviso('Opção inválida.', 'Opção inválida');
    }
};

const exportarDocumentoMarkdown = async (documentoId, tituloDocumento) => {
    try {
        const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
        if (!docSnap.exists()) {
            mostrarModalErro('Documento não encontrado.');
            return;
        }
        
        const documento = docSnap.data();
        const md = documento.conteudo || '';
        const fileName = `${sanitizeFileName(tituloDocumento || 'documento')}.md`;
        
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        
        mostrarModalSucesso('Documento exportado com sucesso!');
    } catch (e) {
        console.error('Erro ao exportar documento:', e);
        mostrarModalErro('Não foi possível exportar o documento.');
    }
};

// Usa firestoreService se disponível, senão usa implementação legada
const exportarDocumentoPDFLegacy = async (documentoId, tituloDocumento) => {
    try {
        // Usa firestoreService se disponível
        let documento = null;
        if (firestoreService && firestoreService.get) {
            documento = await firestoreService.get(DOCUMENTS_COLLECTION, documentoId);
            if (!documento) {
                mostrarModalErro('Documento não encontrado.');
                return;
            }
        } else {
            const docSnap = await getDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
            if (!docSnap.exists()) {
                mostrarModalErro('Documento não encontrado.');
                return;
            }
            documento = docSnap.data();
        }
        const md = documento.conteudo || '';
        const html = window.marked ? window.marked.parse(md) : md.replace(/\n/g, '<br/>');
        const title = tituloDocumento || 'Documento';
        
        const w = window.open('', '_blank');
        w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
            <style>body{font-family: Arial, sans-serif; padding: 24px; max-width: 800px; margin: 0 auto;} h1,h2,h3{color:#1f2937} h1{font-size:2em;margin-bottom:0.5em} h2{font-size:1.5em;margin-top:1em;margin-bottom:0.5em} h3{font-size:1.2em;margin-top:0.8em;margin-bottom:0.4em} p{margin:0.5em 0} code{background:#f3f4f6;padding:2px 6px;border-radius:3px;font-family:monospace} pre{background:#f3f4f6;padding:12px;border-radius:5px;overflow-x:auto} blockquote{border-left:4px solid #3b82f6;padding-left:16px;margin-left:0;color:#6b7280}</style>
        </head><body><h1>${escapeHtml(title)}</h1>${html}</body></html>`);
        w.document.close();
        w.focus();
        
        setTimeout(() => {
            w.print();
        }, 500);
    } catch (e) {
        console.error('Erro ao exportar PDF:', e);
        mostrarModalErro('Não foi possível exportar o PDF.');
    }
};

const removerDocumentoDaBiblioteca = async (documentoId, bibliotecaId) => {
    if (!confirm('Tem certeza que deseja remover este documento da biblioteca? O documento será excluído permanentemente.')) {
        return;
    }
    
    try {
        const biblioteca = bibliotecas.find(b => b.id === bibliotecaId);
        if (!biblioteca) return;
        
        const novosDocumentos = (biblioteca.documentos || []).filter(id => id !== documentoId);
        
        // Usa firestoreService se disponível
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(BIBLIOTECAS_COLLECTION, bibliotecaId, {
                documentos: novosDocumentos,
                atualizadoEm: new Date().toISOString()
            });
        } else {
            await updateDoc(doc(db, BIBLIOTECAS_COLLECTION, bibliotecaId), {
                documentos: novosDocumentos,
                atualizadoEm: new Date().toISOString()
            });
        }
        
        // Remove o documento do Firestore
        if (firestoreService && firestoreService.delete) {
            await firestoreService.delete(DOCUMENTS_COLLECTION, documentoId);
        } else {
            await deleteDoc(doc(db, DOCUMENTS_COLLECTION, documentoId));
        }
        
        renderizarDocumentosBiblioteca(bibliotecaId);
        mostrarModalSucesso('Documento removido da biblioteca!');
    } catch (e) {
        console.error('Erro ao remover documento da biblioteca:', e);
        mostrarModalErro('Não foi possível remover o documento.');
    }
};

// =================================================================
// 4.5. FUNÇÕES PARA LAYOUT MELHORADO DE EDITAR CENÁRIO
// =================================================================

// Função para toggle de seções colapsáveis
const toggleSectionCenario = (header) => {
    const content = header.nextElementSibling;
    const icon = header.querySelector('.section-icon');
    
    if (!content) return;
    
    if (content.classList.contains('collapsed')) {
        content.classList.remove('collapsed');
        if (icon) icon.style.transform = 'rotate(0deg)';
    } else {
        content.classList.add('collapsed');
        if (icon) icon.style.transform = 'rotate(-90deg)';
    }
};

// Função para atualizar contador de caracteres
const updateCharCountCenario = (textarea, counterId) => {
    const counter = document.getElementById(counterId);
    if (counter && textarea) {
        const count = textarea.value.length;
        counter.textContent = `${count.toLocaleString('pt-BR')} caracteres`;
    }
};

// Função para inserir template Gherkin
const insertGherkinTemplate = (keyword) => {
    const gherkinTextarea = document.getElementById('cenario-gherkin-view');
    if (!gherkinTextarea) return;
    
    const templates = {
        'Given': '  Given ',
        'When': '  When ',
        'Then': '  Then '
    };
    
    const template = templates[keyword] || '';
    const cursorPos = gherkinTextarea.selectionStart;
    const textBefore = gherkinTextarea.value.substring(0, cursorPos);
    const textAfter = gherkinTextarea.value.substring(cursorPos);
    
    // Insere o template na posição do cursor
    gherkinTextarea.value = textBefore + template + textAfter;
    
    // Reposiciona o cursor após o template inserido
    const newCursorPos = cursorPos + template.length;
    gherkinTextarea.setSelectionRange(newCursorPos, newCursorPos);
    gherkinTextarea.focus();
    
    // Atualiza o contador
    updateCharCountCenario(gherkinTextarea, 'gherkin-count');
};

// Função para atualizar badge de status
const atualizarStatusBadge = (status) => {
    const statusBadge = document.getElementById('status-badge-display');
    if (!statusBadge) return;
    
    // Remove todas as classes de status
    statusBadge.classList.remove('status-pendente', 'status-em-progresso', 'status-aprovado', 'status-falhou');
    
    // Normaliza o status
    const statusNormalizado = status?.toLowerCase() || 'pendente';
    let statusClass = 'status-pendente';
    let statusText = 'Pendente';
    
    if (statusNormalizado.includes('progresso') || statusNormalizado.includes('em-progresso')) {
        statusClass = 'status-em-progresso';
        statusText = 'Em progresso';
    } else if (statusNormalizado.includes('aprovado')) {
        statusClass = 'status-aprovado';
        statusText = 'Aprovado';
    } else if (statusNormalizado.includes('falhou')) {
        statusClass = 'status-falhou';
        statusText = 'Falhou';
    } else {
        statusText = 'Pendente';
    }
    
    // Garante que a classe status-badge está presente
    if (!statusBadge.classList.contains('status-badge')) {
        statusBadge.classList.add('status-badge');
    }
    statusBadge.classList.add(statusClass);
    statusBadge.textContent = statusText;
};

// Função para duplicar cenário
const duplicarCenario = () => {
    const cenarioId = document.getElementById('cenario-id-view')?.value;
    if (!cenarioId || !sprintSelecionadaId || !tarefaSelecionadaId) {
        mostrarModalAviso('Nenhum cenário selecionado para duplicar.', 'Atenção');
        return;
    }
    
    const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
    if (!cenario) {
        mostrarModalAviso('Cenário não encontrado.', 'Erro');
        return;
    }
    
    // Cria um novo cenário com os dados do atual (sem ID, sem datas e sem evidências)
    const { id, criadoEm, atualizadoEm, evidencias, evidencia, ...cenarioSemIdEDatasEEvidencias } = cenario;
    const novoCenario = {
        ...cenarioSemIdEDatasEEvidencias,
        id: null, // Será gerado automaticamente
        titulo: `${cenario.titulo} (Cópia)`,
        status: 'Pendente'
        // criadoEm e atualizadoEm serão criados automaticamente ao salvar
        // evidencias não são copiadas ao duplicar
    };
    
    // Abre a view para criar novo cenário com os dados preenchidos
    abrirViewCenario(null);
    
    // Preenche os campos com os dados do cenário a ser duplicado
    setTimeout(() => {
        document.getElementById('cenario-funcionalidade-view').value = novoCenario.funcionalidade || '';
        document.getElementById('cenario-titulo-view').value = novoCenario.titulo || '';
        document.getElementById('cenario-passos-view').value = novoCenario.passos || '';
        document.getElementById('cenario-resultado-view').value = novoCenario.resultadoEsperado || '';
        document.getElementById('cenario-gherkin-view').value = novoCenario.gherkin || '';
        document.getElementById('cenario-observacao-view').value = novoCenario.observacao || '';
        document.getElementById('cenario-status-view').value = 'Pendente';
        atualizarStatusBadge('Pendente');
        
        // Limpa evidências - não copia evidências ao duplicar
        evidenciasTemporarias = [];
        document.getElementById('cenario-evidencia-data-view').value = JSON.stringify([]);
        renderizarListaEvidencias();
        
        // Atualiza contadores
        updateCharCountCenario(document.getElementById('cenario-gherkin-view'), 'gherkin-count');
        updateCharCountCenario(document.getElementById('cenario-passos-view'), 'passos-count');
        updateCharCountCenario(document.getElementById('cenario-resultado-view'), 'resultado-count');
        updateCharCountCenario(document.getElementById('cenario-observacao-view'), 'observacoes-count');
        
        mostrarModalSucesso('Cenário duplicado! Preencha os campos e salve.');
    }, 100);
};

// Função auxiliar para formatar data
const formatarData = (data) => {
    if (!data) return '-';
    const date = data instanceof Date ? data : new Date(data);
    if (isNaN(date.getTime())) return '-';
    
    return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

// Função para exportar cenário em PDF com layout melhorado
const exportarCenarioPDF = () => {
    const cenarioId = document.getElementById('cenario-id-view')?.value;
    if (!cenarioId || !sprintSelecionadaId || !tarefaSelecionadaId) {
        mostrarModalAviso('Nenhum cenário selecionado para exportar.', 'Atenção');
        return;
    }
    
    const sprint = getSprint(sprintSelecionadaId);
    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
    const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
    
    if (!sprint || !tarefa || !cenario) {
        mostrarModalAviso('Cenário não encontrado.', 'Erro');
        return;
    }
    
    // Verifica se jsPDF está disponível
    if (!window.jspdf || !window.jspdf.jsPDF) {
        mostrarModalErro('Biblioteca jsPDF não carregada. Não é possível exportar PDF.', 'Erro ao exportar');
        return;
    }
    
    try {
        // Usa o mesmo layout do PDF do ZIP
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        let yPos = 20;
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;
        const margin = 14;
        const contentWidth = pageWidth - (margin * 2);

        // Cores do tema (em RGB para jsPDF) - mesmo do ZIP
        const colors = {
            primary: [79, 70, 229],      // Indigo
            primaryLight: [99, 102, 241], // Indigo mais claro
            success: [34, 197, 94],      // Verde
            danger: [239, 68, 68],       // Vermelho
            warning: [234, 179, 8],      // Amarelo
            gray: [107, 114, 128],       // Cinza
            lightGray: [243, 244, 246],  // Cinza claro
            dark: [31, 41, 55]           // Escuro
        };

        // Cabeçalho estilizado alinhado (mesmo do ZIP)
        doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
        doc.rect(0, 0, pageWidth, 55, 'F');

        // Centraliza o título principal no topo
        doc.setFontSize(22);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text('Test scenario', pageWidth / 2, 20, { align: 'center' });

        // Sprint centralizado abaixo do título
        doc.setFontSize(12);
        doc.setFont(undefined, 'normal');
        doc.text(`Sprint: ${sprint.nome}`, pageWidth / 2, 33, { align: 'center' });

        // Tarefa centralizada
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        const tarefaLabel = 'Task: ';
        const tarefaLabelWidth = doc.getTextWidth(tarefaLabel);
        const maxTarefaWidth = pageWidth - margin * 2 - tarefaLabelWidth;
        const tarefaTituloLines = doc.splitTextToSize(tarefa.titulo, maxTarefaWidth);

        // Monta linha única com label + título (primeira linha)
        let tarefaLines = [];
        if (tarefaTituloLines.length > 0) {
            tarefaLines.push(tarefaLabel + tarefaTituloLines[0]);
            // Demais linhas só com continuação do título
            for (let i = 1; i < tarefaTituloLines.length && i < 2; i++) {
                tarefaLines.push(tarefaTituloLines[i]);
            }
        } else {
            tarefaLines.push(tarefaLabel);
        }

        // Centraliza as linhas de "Tarefa" abaixo do Sprint
        let tarefaStartY = 43;
        for (let i = 0; i < tarefaLines.length; i++) {
            doc.text(tarefaLines[i], pageWidth / 2, tarefaStartY + i * 5, { align: 'center' });
        }
        
        // Restaura cor padrão
        doc.setTextColor(0, 0, 0);
        
        // Linha divisória (ajustada para acomodar tarefa que pode ter 2 linhas)
        const linhaDivisoriaY = tarefaTituloLines.length > 1 ? 60 : 55;
        doc.setDrawColor(colors.primaryLight[0], colors.primaryLight[1], colors.primaryLight[2]);
        doc.setLineWidth(1);
        doc.line(margin, linhaDivisoriaY, pageWidth - margin, linhaDivisoriaY);

        yPos = linhaDivisoriaY + 8;

        // Informações da exportação
        doc.setFontSize(9);
        doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
        doc.text(`Exported on: ${new Date().toLocaleString('en-US')}`, margin, yPos);
        yPos += 12;

        // Calcula altura estimada do conteúdo
        doc.setFontSize(9);
        let estimatedHeight = 15; // Base: ID, status
        
        // Título (com quebra de linha)
        doc.setFontSize(13);
        const tituloCenarioCalc = cenario.titulo || 'No title';
        const tituloWidthCalc3 = contentWidth - 20;
        const tituloLinesCalc3 = doc.splitTextToSize(tituloCenarioCalc, tituloWidthCalc3);
        estimatedHeight += tituloLinesCalc3.length * 6 + 2;
        doc.setFontSize(9);
        
        if (cenario.funcionalidade) {
            const funcText = doc.splitTextToSize(cenario.funcionalidade, contentWidth - 16);
            estimatedHeight += 10 + (funcText.length * 4.5);
        } else {
            estimatedHeight += 10;
        }
        
        if (cenario.passos) {
            const passos = doc.splitTextToSize(cenario.passos, contentWidth - 16);
            estimatedHeight += 8 + (passos.length * 4.5);
        }
        
        if (cenario.resultadoEsperado) {
            const resultado = doc.splitTextToSize(cenario.resultadoEsperado, contentWidth - 16);
            estimatedHeight += 8 + (resultado.length * 4.5);
        }
        
        if (cenario.gherkin) {
            doc.setFontSize(8); // Gherkin usa fonte menor
            const gherkinText = doc.splitTextToSize(cenario.gherkin, contentWidth - 20);
            estimatedHeight += 8 + (gherkinText.length * 4.5) + 3;
            doc.setFontSize(9); // Restaura fonte
        }
        
        if (cenario.observacao) estimatedHeight += 8;
        
        // Calcula altura para links de evidência (com cálculo preciso)
        const evidenciasParaCalc = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
        const linksEvidenciaParaCalc = evidenciasParaCalc.filter(e => e.tipo === 'link');
        if (linksEvidenciaParaCalc.length > 0) {
            estimatedHeight += 12; // Label + espaçamento
            linksEvidenciaParaCalc.forEach(link => {
                const linkUrl = link.dados || link.url || link.link || '#';
                const linkWidth = contentWidth - 20;
                const linkLines = doc.splitTextToSize(linkUrl, linkWidth);
                estimatedHeight += linkLines.length * 4.5 + 3;
                if (link.nome && link.nome !== linkUrl) {
                    estimatedHeight += 4.5; // Altura do nome
                }
            });
        }

        const startY = yPos - 10;

        // Linha lateral colorida (sempre visível) - mesmo estilo do ZIP
        doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
        doc.rect(margin - 2, startY, 4, estimatedHeight, 'F');

        // Borda superior e inferior sutis
        doc.setDrawColor(colors.lightGray[0], colors.lightGray[1], colors.lightGray[2]);
        doc.setLineWidth(0.5);
        doc.line(margin - 2, startY, pageWidth - margin + 2, startY);
        doc.line(margin - 2, startY + estimatedHeight, pageWidth - margin + 2, startY + estimatedHeight);

        let currentY = yPos;

        // Título do cenário (com quebra de linha automática)
        doc.setFontSize(13);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(colors.dark[0], colors.dark[1], colors.dark[2]);
        const tituloCenario = cenario.titulo || 'No title';
        const tituloWidth = contentWidth - 20; // Largura disponível para o título
        const tituloLines = doc.splitTextToSize(tituloCenario, tituloWidth);
        const tituloHeight = tituloLines.length * 6; // Altura estimada do título
        
        // Verifica se o título cabe na página atual
        if (currentY + tituloHeight > pageHeight - margin - 30) {
            doc.addPage();
            currentY = 20;
        }
        
        doc.text(tituloLines, margin + 8, currentY);
        currentY += tituloHeight + 2;

        // ID
        doc.setFontSize(8);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
        doc.text(`ID: ${cenario.id}`, margin + 8, currentY);
        currentY += 6;

        // Status
        doc.setFontSize(8);
        doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
        const status = cenario.status || 'Pendente';
        doc.text(`Status: ${status}`, margin + 8, currentY);
        currentY += 6;

        // Funcionalidade
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'bold');
        doc.text('Functionality:', margin + 8, currentY);
        doc.setFont(undefined, 'normal');
        currentY += 5;
        
        if (cenario.funcionalidade) {
            const funcText = doc.splitTextToSize(cenario.funcionalidade, contentWidth - 16);
            doc.setFontSize(9);
            doc.text(funcText, margin + 12, currentY);
            currentY += funcText.length * 4.5;
        } else {
            doc.setFontSize(9);
            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
            doc.text('N/A', margin + 12, currentY);
            doc.setTextColor(0, 0, 0);
            currentY += 4.5;
        }

        // Passos
        if (cenario.passos) {
            currentY += 3;
            doc.setFontSize(9);
            doc.setFont(undefined, 'bold');
            doc.text('Execution Steps:', margin + 8, currentY);
            doc.setFont(undefined, 'normal');
            currentY += 5;
            const passos = doc.splitTextToSize(cenario.passos, contentWidth - 16);
            doc.setFontSize(9);
            doc.text(passos, margin + 12, currentY);
            currentY += passos.length * 4.5;
        }

        // Resultado Esperado
        if (cenario.resultadoEsperado) {
            currentY += 3;
            doc.setFontSize(9);
            doc.setFont(undefined, 'bold');
            doc.setTextColor(colors.success[0], colors.success[1], colors.success[2]);
            doc.text('Expected Result:', margin + 8, currentY);
            doc.setTextColor(0, 0, 0);
            doc.setFont(undefined, 'normal');
            currentY += 5;
            const resultado = doc.splitTextToSize(cenario.resultadoEsperado, contentWidth - 16);
            doc.setFontSize(9);
            doc.text(resultado, margin + 12, currentY);
            currentY += resultado.length * 4.5;
        }

        // Gherkin (com formatação especial) - mesmo estilo do ZIP
        if (cenario.gherkin) {
            currentY += 3;
            
            // Calcula altura do Gherkin antes de renderizar
            doc.setFontSize(8); // Usa fonte do Gherkin para cálculo preciso
            const gherkinText = doc.splitTextToSize(cenario.gherkin, contentWidth - 20);
            const gherkinHeight = gherkinText.length * 4.5 + 3;
            const gherkinTotalHeight = 5 + gherkinHeight + 2; // Label (5) + conteúdo + espaçamento (2)
            
            // Verifica se o Gherkin cabe na página atual
            if (currentY + gherkinTotalHeight > pageHeight - margin) {
                doc.addPage();
                currentY = 20; // Reposiciona no topo da nova página
            }
            
            doc.setFontSize(9);
            doc.setFont(undefined, 'bold');
            doc.text('Gherkin:', margin + 8, currentY);
            doc.setFont(undefined, 'normal');
            currentY += 5;
            
            // Fundo para código Gherkin - mesmo estilo do ZIP
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.roundedRect(margin + 10, currentY - 3, contentWidth - 20, gherkinHeight, 1, 1, 'FD');
            
            doc.setFontSize(8);
            doc.setTextColor(75, 85, 99);
            doc.text(gherkinText, margin + 14, currentY);
            doc.setTextColor(0, 0, 0);
            currentY += gherkinHeight + 2;
        }

        // Observação
        if (cenario.observacao) {
            currentY += 3;
            
            // Calcula altura da observação antes de renderizar
            doc.setFontSize(9);
            const observacaoText = `Note: ${cenario.observacao}`;
            const observacaoWidth = contentWidth - 16; // Largura disponível (margin + 8 de cada lado)
            const observacaoLines = doc.splitTextToSize(observacaoText, observacaoWidth);
            const observacaoHeight = observacaoLines.length * 4.5;
            
            // Verifica se a observação cabe na página atual
            if (currentY + observacaoHeight > pageHeight - margin) {
                doc.addPage();
                currentY = 20;
            }
            
            doc.setFont(undefined, 'italic');
            doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
            doc.text(observacaoLines, margin + 8, currentY);
            doc.setFont(undefined, 'normal');
            doc.setTextColor(0, 0, 0);
            currentY += observacaoHeight + 3;
        }

        // Links de Evidência (com verificação de quebra de página)
        const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
        const linksEvidencia = evidencias.filter(e => e.tipo === 'link');
        if (linksEvidencia.length > 0) {
            currentY += 3;
            
            // Verifica se precisa de nova página antes de renderizar links
            if (currentY > pageHeight - 50) {
                doc.addPage();
                currentY = 20;
            }
            
            doc.setFontSize(9);
            doc.setFont(undefined, 'bold');
            doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
            doc.text('Evidence Links:', margin + 8, currentY);
            doc.setFont(undefined, 'normal');
            currentY += 6;
            
            linksEvidencia.forEach((link, linkIdx) => {
                // Verifica se precisa de nova página antes de cada link
                if (currentY > pageHeight - 40) {
                    doc.addPage();
                    currentY = 20;
                }
                
                // Título do link (obrigatório)
                const titulo = link.titulo || link.nome || 'Evidence link';
                // Verifica se precisa de nova página antes do título
                if (currentY > pageHeight - 35) {
                    doc.addPage();
                    currentY = 20;
                }
                doc.setFontSize(8);
                doc.setFont(undefined, 'bold');
                doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                doc.text(`${linkIdx + 1}. ${titulo}:`, margin + 10, currentY);
                currentY += 4.5;
                doc.setFont(undefined, 'normal');
                
                // Calcula quantas linhas o link vai ocupar
                doc.setFontSize(8);
                const linkUrl = link.dados || link.url || link.link || '';
                if (linkUrl && linkUrl !== '#') {
                    const linkWidth = contentWidth - 20; // Largura disponível para o link
                    const linkLines = doc.splitTextToSize(linkUrl, linkWidth);
                    const linkHeight = linkLines.length * 4.5;
                    
                    // Verifica se o link cabe na página atual
                    if (currentY + linkHeight > pageHeight - margin) {
                        doc.addPage();
                        currentY = 20;
                    }
                    
                    // URL do link
                    doc.setFontSize(8);
                    doc.setTextColor(59, 130, 246); // Azul para links
                    doc.text(linkLines, margin + 10, currentY);
                    currentY += linkHeight + 3;
                } else {
                    // Se não houver URL, mostra mensagem
                    doc.setFontSize(8);
                    doc.setTextColor(colors.gray[0], colors.gray[1], colors.gray[2]);
                    doc.text('(Link not available)', margin + 10, currentY);
                    currentY += 4.5;
                }
                doc.setTextColor(0, 0, 0);
            });
        }

        // Salva o PDF
        const fileName = `${sanitizeFileName(cenario.id || 'cenario')}-${sanitizeFileName(cenario.titulo || 'teste')}.pdf`;
        doc.save(fileName);
        mostrarModalSucesso('PDF exportado com sucesso!');
    } catch (error) {
        console.error('Erro ao exportar PDF:', error);
        mostrarModalErro('Erro ao exportar PDF. Verifique a console.');
    }
};

// Função para exportar cenário em CSV (formato Azure DevOps)
const exportarCenarioCSV = () => {
    const cenarioId = document.getElementById('cenario-id-view')?.value;
    if (!cenarioId || !sprintSelecionadaId || !tarefaSelecionadaId) {
        mostrarModalAviso('Nenhum cenário selecionado para exportar.', 'Atenção');
        return;
    }
    
    const sprint = getSprint(sprintSelecionadaId);
    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
    const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
    
    if (!sprint || !tarefa || !cenario) {
        mostrarModalAviso('Cenário não encontrado.', 'Erro');
        return;
    }
    
    try {
        // Headers do CSV (formato Azure DevOps Test Case Work Items)
        const headers = ['Work Item Type', 'Title', 'Test Step', 'Step Action', 'Step Expected', 'Area Path', 'Assigned To', 'State'];
        const rows = [];
        
        // Título do cenário
        const title = escapeCsvField(cenario.titulo || 'Sem Título');
        
        // Valores padrão para as novas colunas
        const areaPath = escapeCsvField(cenario.areaPath || 'BMG Money\\Bug Busters');
        const assignedTo = escapeCsvField(cenario.assignedTo || '');
        const state = escapeCsvField(cenario.state || 'Design');
        
        // Linha do Test Case
        rows.push([
            'Test Case',
            title,
            '', // Test Step
            '', // Step Action
            '', // Step Expected
            areaPath,
            assignedTo,
            state
        ]);
        
        // Processa os passos do cenário
        if (cenario.passos) {
            const passosTexto = cenario.passos.trim();
            const linhas = passosTexto.split('\n').filter(l => l.trim());
            
            linhas.forEach((linha, index) => {
                // Remove numeração existente se houver
                const linhaLimpa = linha.replace(/^\d+[\.\)]\s*/, '').trim();
                const stepNumber = index + 1;
                
                // Se a linha contém "|" ou "->", separa ação e resultado esperado
                let stepAction = linhaLimpa;
                let stepExpected = '';
                
                if (linhaLimpa.includes('|')) {
                    const partes = linhaLimpa.split('|');
                    stepAction = partes[0].trim();
                    stepExpected = partes.slice(1).join('|').trim();
                } else if (linhaLimpa.includes('->')) {
                    const partes = linhaLimpa.split('->');
                    stepAction = partes[0].trim();
                    stepExpected = partes.slice(1).join('->').trim();
                }
                
                // Se não há resultado esperado na linha, usa o resultado geral do cenário
                if (!stepExpected && index === linhas.length - 1) {
                    stepExpected = cenario.resultadoEsperado || cenario.resultado || '';
                }
                
                rows.push([
                    '', // Work Item Type (vazio nas linhas de passos)
                    '', // Title (vazio nas linhas de passos)
                    stepNumber.toString(), // Test Step
                    escapeCsvField(stepAction),
                    escapeCsvField(stepExpected),
                    '', // Area Path (vazio nas linhas de passos)
                    '', // Assigned To (vazio nas linhas de passos)
                    ''  // State (vazio nas linhas de passos)
                ]);
            });
        } else {
            // Se não há passos, adiciona pelo menos um passo vazio
            rows.push([
                '',
                '',
                '1',
                '',
                escapeCsvField(cenario.resultadoEsperado || cenario.resultado || ''),
                '', // Area Path (vazio nas linhas de passos)
                '', // Assigned To (vazio nas linhas de passos)
                ''  // State (vazio nas linhas de passos)
            ]);
        }
        
        // Cria CSV
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        // Adiciona BOM UTF-8 para compatibilidade com Excel/Azure DevOps
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        // Nome do arquivo no formato Azure DevOps
        const sprintNome = sprint.nome.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
        const tarefaNome = tarefa.titulo.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
        const tarefaIdParte = tarefa.id ? tarefa.id.split('-').pop() || '' : '';
        const cenarioTitulo = (cenario.titulo || 'Teste').replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
        const filename = `Bug Busters_Stories_${sprintNome}_${tarefaIdParte}_${tarefaNome}_${cenarioTitulo} - Test Case.csv`;
        
        // Download
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        
        mostrarModalSucesso('CSV exportado com sucesso!\n\nO arquivo está no formato Azure DevOps.\n\nImporte o arquivo no Azure DevOps usando a opção "Import Work Items" (CSV).', 'Exportação concluída');
    } catch (error) {
        console.error('Erro ao exportar CSV:', error);
        mostrarModalErro('Erro ao exportar CSV. Verifique a console.');
    }
};

/**
 * Detecta se o CSV está no formato Azure DevOps
 * @param {Array<string>} headers - Headers do CSV
 * @returns {boolean} True se for formato Azure DevOps
 */
const isAzureDevOpsFormat = (headers) => {
    const headersLower = headers.map(h => h.toLowerCase().trim());
    // Verifica se tem as colunas características do Azure DevOps
    const hasWorkItemType = headersLower.includes('work item type');
    const hasTitle = headersLower.includes('title');
    const hasTestStep = headersLower.includes('test step');
    const hasStepAction = headersLower.includes('step action');
    
    // É formato Azure DevOps se tiver Work Item Type e Title, e pelo menos Test Step ou Step Action
    return hasWorkItemType && hasTitle && (hasTestStep || hasStepAction);
};

/**
 * Extrai funcionalidade do título (tenta extrair do padrão [Funcionalidade] ou usar título completo)
 * @param {string} title - Título do cenário
 * @returns {string} Funcionalidade extraída
 */
const extrairFuncionalidadeDoTitulo = (title) => {
    if (!title) return 'Importado do Azure DevOps';
    
    // Tenta extrair do padrão [Funcionalidade] no início do título
    const match = title.match(/^\[([^\]]+)\]/);
    if (match) {
        return match[1].trim();
    }
    
    // Se não encontrar, usa as primeiras palavras do título
    const palavras = title.split(/\s+/).slice(0, 2).join(' ');
    return palavras || 'Importado do Azure DevOps';
};

/**
 * Parseia CSV no formato Azure DevOps
 * @param {Array<string>} lines - Linhas do CSV
 * @param {Array<string>} headers - Headers do CSV
 * @param {string} separator - Separador usado
 * @returns {Array<Object>} Array de objetos com os dados parseados
 */
const parseAzureDevOpsCSV = (lines, headers, separator) => {
    const dados = [];
    let currentTestCase = null;
    
    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i], separator);
        if (values.length === 0) continue;
        
        // Cria um objeto com os valores indexados pelos headers
        const row = {};
        headers.forEach((header, index) => {
            row[header.toLowerCase().trim()] = values[index] ? values[index].trim() : '';
        });
        
        const workItemType = row['work item type'] || '';
        const title = row['title'] || '';
        const testStep = row['test step'] || '';
        const stepAction = row['step action'] || '';
        const stepExpected = row['step expected'] || '';
        const state = row['state'] || '';
        
        // Se encontrou um novo Test Case (Work Item Type = "Test Case" e Title preenchido)
        if (workItemType.toLowerCase() === 'test case' && title) {
            // Salva o Test Case anterior se existir
            if (currentTestCase && currentTestCase.titulo) {
                dados.push(currentTestCase);
            }
            
            // Cria novo Test Case
            currentTestCase = {
                funcionalidade: extrairFuncionalidadeDoTitulo(title),
                titulo: title,
                passos: '',
                resultadoEsperado: '',
                status: normalizarStatus(state),
                observacao: ''
            };
        } else if (currentTestCase && testStep && stepAction) {
            // É um passo do Test Case atual (Title vazio mas tem Test Step e Step Action)
            const stepNumber = testStep.trim();
            let passoTexto = `${stepNumber}. ${stepAction}`;
            
            if (stepExpected) {
                passoTexto += `\n   Resultado esperado: ${stepExpected}`;
            }
            
            if (currentTestCase.passos) {
                currentTestCase.passos += '\n' + passoTexto;
            } else {
                currentTestCase.passos = passoTexto;
            }
            
            // Se há resultado esperado no passo e não há resultado geral, usa o do passo
            if (stepExpected && !currentTestCase.resultadoEsperado) {
                currentTestCase.resultadoEsperado = stepExpected;
            }
        } else if (currentTestCase && !title && !testStep && !stepAction) {
            // Linha completamente vazia - ignora
            continue;
        }
    }
    
    // Adiciona o último Test Case
    if (currentTestCase && currentTestCase.titulo) {
        dados.push(currentTestCase);
    }
    
    return dados;
};

/**
 * Parseia um arquivo CSV e retorna um array de objetos
 * @param {string} csvText - Texto do CSV
 * @returns {Array<Object>} Array de objetos com os dados parseados
 */
const parseCSV = (csvText) => {
    const lines = csvText.split(/\r?\n/).filter(line => line.trim());
    if (lines.length === 0) return [];
    
    // Detecta o separador (vírgula ou ponto e vírgula)
    const firstLine = lines[0];
    const hasSemicolon = firstLine.includes(';') && !firstLine.includes(',');
    const separator = hasSemicolon ? ';' : ',';
    
    // Parseia o header
    const headers = parseCSVLine(lines[0], separator).map(h => h.trim());
    const headersLower = headers.map(h => h.toLowerCase());
    
    // Verifica se é formato Azure DevOps
    if (isAzureDevOpsFormat(headersLower)) {
        return parseAzureDevOpsCSV(lines, headers, separator);
    }
    
    // Formato padrão (simples)
    // Mapeia nomes de colunas comuns para os campos do sistema
    const fieldMap = {
        'funcionalidade': 'funcionalidade',
        'funcionalidade/componente': 'funcionalidade',
        'componente': 'funcionalidade',
        'título': 'titulo',
        'titulo': 'titulo',
        'title': 'titulo',
        'passos': 'passos',
        'passo-a-passo': 'passos',
        'passo a passo': 'passos',
        'steps': 'passos',
        'resultado': 'resultadoEsperado',
        'resultado esperado': 'resultadoEsperado',
        'resultadoesperado': 'resultadoEsperado',
        'expected result': 'resultadoEsperado',
        'gherkin': 'gherkin',
        'status': 'status',
        'observação': 'observacao',
        'observacao': 'observacao',
        'observações': 'observacao',
        'observacoes': 'observacao',
        'notes': 'observacao',
        'note': 'observacao'
    };
    
    // Normaliza os headers
    const normalizedHeaders = headersLower.map(h => {
        const normalized = h.toLowerCase().trim();
        return fieldMap[normalized] || normalized;
    });
    
    // Parseia as linhas de dados
    const dados = [];
    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i], separator);
        if (values.length === 0 || values.every(v => !v.trim())) continue; // Pula linhas vazias
        
        const objeto = {};
        normalizedHeaders.forEach((header, index) => {
            objeto[header] = values[index] ? values[index].trim() : '';
        });
        
        // Só adiciona se tiver pelo menos funcionalidade ou título
        if (objeto.funcionalidade || objeto.titulo) {
            dados.push(objeto);
        }
    }
    
    return dados;
};

/**
 * Parseia uma linha CSV respeitando aspas e vírgulas dentro de campos
 * @param {string} line - Linha do CSV
 * @param {string} separator - Separador (vírgula ou ponto e vírgula)
 * @returns {Array<string>} Array de valores
 */
const parseCSVLine = (line, separator) => {
    const values = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        const nextChar = line[i + 1];
        
        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                // Aspas duplas escapadas
                current += '"';
                i++; // Pula o próximo caractere
            } else {
                // Toggle de aspas
                inQuotes = !inQuotes;
            }
        } else if (char === separator && !inQuotes) {
            // Separador fora de aspas
            values.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    
    // Adiciona o último valor
    values.push(current);
    
    return values;
};

/**
 * Valida os dados de um cenário antes de importar
 * @param {Object} dados - Dados do cenário
 * @returns {Object} { valido: boolean, erros: Array<string> }
 */
const validarCenarioImportado = (dados) => {
    const erros = [];
    
    if (!dados.funcionalidade || !dados.funcionalidade.trim()) {
        erros.push('Funcionalidade/Componente é obrigatório');
    }
    
    if (!dados.titulo || !dados.titulo.trim()) {
        erros.push('Título é obrigatório');
    }
    
    // Valida status se fornecido
    if (dados.status) {
        const statusValidos = ['Pendente', 'Em Progresso', 'Aprovado', 'Falhou', 'pendente', 'em progresso', 'aprovado', 'falhou'];
        const statusNormalizado = dados.status.trim();
        if (!statusValidos.some(s => s.toLowerCase() === statusNormalizado.toLowerCase())) {
            erros.push(`Status inválido: "${dados.status}". Use: Pendente, Em Progresso, Aprovado ou Falhou`);
        }
    }
    
    return {
        valido: erros.length === 0,
        erros
    };
};

/**
 * Normaliza o status para o formato do sistema
 * @param {string} status - Status do CSV
 * @returns {string} Status normalizado
 */
const normalizarStatus = (status) => {
    if (!status) return 'Pendente';
    
    const statusLower = status.trim().toLowerCase();
    if (statusLower.includes('pendente') || statusLower.includes('penden')) {
        return 'Pendente';
    } else if (statusLower.includes('progresso') || statusLower.includes('progress') || statusLower.includes('em andamento') || statusLower.includes('in progress')) {
        return 'Em Progresso';
    } else if (statusLower.includes('aprovado') || statusLower.includes('aprovad') || statusLower.includes('passou') || statusLower.includes('pass') || statusLower.includes('ready') || statusLower.includes('closed')) {
        return 'Aprovado';
    } else if (statusLower.includes('falhou') || statusLower.includes('falh') || statusLower.includes('failed') || statusLower.includes('blocked')) {
        return 'Falhou';
    }
    
    return 'Pendente'; // Padrão
};

/**
 * Importa cenários de um arquivo CSV
 * @param {File} file - Arquivo CSV
 */
const importarCenariosCSV = async (file) => {
    if (!file) {
        mostrarModalAviso('Nenhum arquivo selecionado.', 'Atenção');
        return;
    }
    
    if (!sprintSelecionadaId || !tarefaSelecionadaId) {
        mostrarModalAviso('Selecione uma Sprint e uma Tarefa antes de importar cenários.', 'Atenção');
        return;
    }
    
    try {
        console.log('[Importação CSV] Iniciando leitura do arquivo:', file.name);
        
        // Lê o arquivo
        const text = await file.text();
        console.log('[Importação CSV] Arquivo lido, tamanho:', text.length, 'caracteres');
        
        // Parseia o CSV
        const dadosCenarios = parseCSV(text);
        console.log('[Importação CSV] CSV parseado, encontrados', dadosCenarios.length, 'cenário(s)');
        
        if (dadosCenarios.length === 0) {
            console.warn('[Importação CSV] Nenhum cenário encontrado no arquivo');
            mostrarModalAviso('O arquivo CSV está vazio ou não contém dados válidos.', 'Atenção');
            return;
        }
        
        console.log('[Importação CSV] Primeiros dados parseados:', dadosCenarios.slice(0, 2));
        
        // Valida todos os cenários
        const cenariosValidos = [];
        const cenariosInvalidos = [];
        
        dadosCenarios.forEach((dados, index) => {
            const validacao = validarCenarioImportado(dados);
            if (validacao.valido) {
                cenariosValidos.push({
                    funcionalidade: dados.funcionalidade.trim(),
                    titulo: dados.titulo.trim(),
                    passos: dados.passos ? dados.passos.trim() : '',
                    resultadoEsperado: dados.resultadoEsperado ? dados.resultadoEsperado.trim() : '',
                    gherkin: dados.gherkin ? dados.gherkin.trim() : '',
                    status: normalizarStatus(dados.status),
                    observacao: dados.observacao ? dados.observacao.trim() : ''
                });
            } else {
                cenariosInvalidos.push({
                    linha: index + 2, // +2 porque index começa em 0 e pula o header
                    erros: validacao.erros,
                    dados: dados
                });
            }
        });
        
        if (cenariosValidos.length === 0) {
            const mensagemErros = cenariosInvalidos
                .map(c => `Linha ${c.linha}: ${c.erros.join(', ')}`)
                .join('\n');
            mostrarModalErro(`Nenhum cenário válido encontrado no arquivo.\n\nErros encontrados:\n${mensagemErros}`, 'Erro na Importação');
            return;
        }
        
        // Confirma a importação
        const mensagemConfirmacao = `Deseja importar ${cenariosValidos.length} cenário(s)?\n\n` +
            (cenariosInvalidos.length > 0 
                ? `⚠️ ${cenariosInvalidos.length} linha(s) serão ignoradas devido a erros.\n\n` 
                : '');
        
        if (!confirm(mensagemConfirmacao)) {
            return;
        }
        
        // Obtém IDs existentes apenas da tarefa atual para manter sequência local de cenários
        const idsExistentes = [];
        const tarefaAtual = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
        if (tarefaAtual && Array.isArray(tarefaAtual.cenarios)) {
            tarefaAtual.cenarios.forEach(c => {
                if (c && typeof c.id === 'string' && c.id.startsWith('CT-')) {
                    idsExistentes.push(c.id);
                }
            });
        }
        
        console.log(`[Importação CSV] IDs existentes coletados: ${idsExistentes.length} cenário(s) encontrado(s) em todas as sprints`);
        
        // Importa os cenários
        let sucesso = 0;
        let falhas = 0;
        const erros = [];
        
        console.log(`[Importação CSV] Iniciando importação de ${cenariosValidos.length} cenário(s)`);
        console.log(`[Importação CSV] Sprint: ${sprintSelecionadaId}, Tarefa: ${tarefaSelecionadaId}`);
        
        for (let i = 0; i < cenariosValidos.length; i++) {
            const dadosCenario = cenariosValidos[i];
            try {
                console.log(`[Importação CSV] Processando cenário ${i + 1}/${cenariosValidos.length}: "${dadosCenario.titulo}"`);
                
                // Gera ID único
                const novoId = gerarId('CT', idsExistentes);
                idsExistentes.push(novoId);
                
                console.log(`[Importação CSV] ID gerado: ${novoId}`);
                
                // Cria o objeto do cenário
                const cenarioCompleto = {
                    ...dadosCenario,
                    id: novoId,
                    evidencias: []
                };
                
                console.log(`[Importação CSV] Dados do cenário:`, cenarioCompleto);
                
                // Salva o cenário
                await salvarCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioCompleto);
                console.log(`[Importação CSV] ✅ Cenário "${dadosCenario.titulo}" salvo com sucesso`);
                
                // Atualiza o estado local imediatamente (otimista) para aparecer na UI
                const sprint = getSprint(sprintSelecionadaId);
                const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
                if (sprint && tarefa) {
                    // Adiciona o cenário ao estado local imediatamente
                    if (!tarefa.cenarios) {
                        tarefa.cenarios = [];
                    }
                    // Verifica se o cenário já não existe (evita duplicatas)
                    const existe = tarefa.cenarios.some(c => c.id === novoId);
                    if (!existe) {
                        tarefa.cenarios.push(cenarioCompleto);
                        console.log(`[Importação CSV] Estado local atualizado: ${tarefa.cenarios.length} cenário(s) na tarefa`);
                        
                        // Atualiza também o appState para garantir sincronização
                        if (appState) {
                            const sprintIndex = appState.sprints.findIndex(s => s.id === sprintSelecionadaId);
                            if (sprintIndex !== -1) {
                                const tarefaIndex = appState.sprints[sprintIndex].tarefas?.findIndex(t => t.id === tarefaSelecionadaId) ?? -1;
                                if (tarefaIndex !== -1 && appState.sprints[sprintIndex].tarefas) {
                                    if (!appState.sprints[sprintIndex].tarefas[tarefaIndex].cenarios) {
                                        appState.sprints[sprintIndex].tarefas[tarefaIndex].cenarios = [];
                                    }
                                    const existeNoAppState = appState.sprints[sprintIndex].tarefas[tarefaIndex].cenarios.some(c => c.id === novoId);
                                    if (!existeNoAppState) {
                                        appState.sprints[sprintIndex].tarefas[tarefaIndex].cenarios.push(cenarioCompleto);
                                        console.log(`[Importação CSV] AppState atualizado`);
                                    }
                                }
                            }
                        }
                    }
                }
                
                sucesso++;
                
                // Pequeno delay entre salvamentos para evitar sobrecarga
                if (i < cenariosValidos.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
            } catch (error) {
                falhas++;
                const erroMsg = error.message || String(error);
                erros.push(`Erro ao importar "${dadosCenario.titulo}": ${erroMsg}`);
                console.error(`[Importação CSV] ❌ Erro ao importar cenário "${dadosCenario.titulo}":`, error);
                console.error(`[Importação CSV] Stack trace:`, error.stack);
            }
        }
        
        console.log(`[Importação CSV] Importação concluída: ${sucesso} sucesso(s), ${falhas} falha(s)`);
        
        // Mostra resultado
        let mensagemResultado = `Importação concluída!\n\n` +
            `✅ ${sucesso} cenário(s) importado(s) com sucesso`;
        
        if (falhas > 0) {
            mensagemResultado += `\n❌ ${falhas} cenário(s) falharam`;
            if (erros.length > 0) {
                mensagemResultado += `\n\nErros:\n${erros.slice(0, 5).join('\n')}`;
                if (erros.length > 5) {
                    mensagemResultado += `\n... e mais ${erros.length - 5} erro(s)`;
                }
            }
        }
        
        if (cenariosInvalidos.length > 0) {
            mensagemResultado += `\n\n⚠️ ${cenariosInvalidos.length} linha(s) foram ignoradas (dados inválidos)`;
        }
        
        if (sucesso > 0) {
            mostrarModalSucesso(mensagemResultado, 'Importação Concluída');
            
            // Aguarda a sincronização do banco de dados
            // O listener do Firestore/Realtime Database atualiza o estado automaticamente
            // Mas pode levar alguns segundos para propagar
            console.log('[Importação CSV] Aguardando sincronização do banco de dados...');
            
            // Tenta atualizar a lista várias vezes com intervalos crescentes
            let tentativas = 0;
            const maxTentativas = 5;
            const verificarAtualizacao = async () => {
                tentativas++;
                const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
                const totalCenarios = tarefa?.cenarios?.length || 0;
                
                console.log(`[Importação CSV] Tentativa ${tentativas}/${maxTentativas}: ${totalCenarios} cenário(s) encontrado(s) na tarefa`);
                
                // Se encontrou os cenários ou já tentou várias vezes, renderiza
                if (totalCenarios > 0 || tentativas >= maxTentativas) {
                    console.log('[Importação CSV] Atualizando lista de cenários...');
                    renderizarCenarios();
                    console.log('[Importação CSV] Lista de cenários atualizada');
                    
                    // Se ainda não apareceu, força uma segunda tentativa após mais tempo
                    if (totalCenarios === 0 && tentativas < maxTentativas) {
                        setTimeout(() => {
                            console.log('[Importação CSV] Forçando segunda atualização...');
                            renderizarCenarios();
                        }, 2000);
                    }
                } else {
                    // Aguarda mais um pouco e tenta novamente
                    setTimeout(verificarAtualizacao, 1000);
                }
            };
            
            // Inicia a verificação após um pequeno delay
            setTimeout(verificarAtualizacao, 500);
            
            // Também força uma renderização imediata (caso o estado já esteja atualizado)
            renderizarCenarios();
        } else {
            mostrarModalErro(mensagemResultado, 'Erro na Importação');
        }
        
    } catch (error) {
        console.error('Erro ao importar CSV:', error);
        mostrarModalErro(`Erro ao processar o arquivo CSV: ${error.message}`, 'Erro na Importação');
    }
};

/**
 * Importa dados completos de um arquivo JSON (dados-completo.json)
 * O arquivo pode conter sprints, tarefas e cenários completos
 * @param {File} file - Arquivo JSON
 */
const importarDadosCompletoJSON = async (file) => {
    if (!file) {
        mostrarModalAviso('Nenhum arquivo selecionado.', 'Atenção');
        return;
    }
    
    try {
        console.log('[Importação JSON] Iniciando leitura do arquivo:', file.name);
        
        // Lê o arquivo
        const text = await file.text();
        console.log('[Importação JSON] Arquivo lido, tamanho:', text.length, 'caracteres');
        
        // Parseia o JSON
        let dados;
        try {
            dados = JSON.parse(text);
        } catch (parseError) {
            console.error('[Importação JSON] Erro ao parsear JSON:', parseError);
            mostrarModalErro('O arquivo JSON está inválido ou corrompido.', 'Erro na Importação');
            return;
        }
        
        console.log('[Importação JSON] JSON parseado com sucesso');
        
        // Valida estrutura básica
        if (!dados || typeof dados !== 'object') {
            mostrarModalErro('O arquivo JSON não contém dados válidos.', 'Erro na Importação');
            return;
        }
        
        // Verifica se é um array de sprints ou um objeto com sprints
        let sprintsParaImportar = [];
        
        // Formato específico: { sprint: {...}, tarefa: {...}, cenarios: [...] }
        if (dados.sprint && dados.tarefa && dados.cenarios && Array.isArray(dados.cenarios)) {
            console.log('[Importação JSON] Detectado formato: sprint + tarefa + cenarios no nível raiz');
            // Transforma no formato esperado
            const sprintFormatada = {
                nome: dados.sprint.nome || 'Sprint Importada',
                tarefas: [{
                    titulo: dados.tarefa.titulo || 'Tarefa Importada',
                    cenarios: dados.cenarios || []
                }]
            };
            sprintsParaImportar = [sprintFormatada];
        } else if (Array.isArray(dados)) {
            sprintsParaImportar = dados;
        } else if (dados.sprints && Array.isArray(dados.sprints)) {
            sprintsParaImportar = dados.sprints;
        } else if (dados.sprint && Array.isArray(dados.sprint)) {
            sprintsParaImportar = dados.sprint;
        } else {
            // Tenta usar o próprio objeto como uma sprint
            sprintsParaImportar = [dados];
        }
        
        if (sprintsParaImportar.length === 0) {
            mostrarModalAviso('O arquivo JSON não contém sprints para importar.', 'Atenção');
            return;
        }
        
        console.log(`[Importação JSON] Encontradas ${sprintsParaImportar.length} sprint(s) para importar`);
        
        // Conta total de tarefas e cenários
        let totalTarefas = 0;
        let totalCenarios = 0;
        sprintsParaImportar.forEach(sprint => {
            if (sprint.tarefas && Array.isArray(sprint.tarefas)) {
                totalTarefas += sprint.tarefas.length;
                sprint.tarefas.forEach(tarefa => {
                    if (tarefa.cenarios && Array.isArray(tarefa.cenarios)) {
                        totalCenarios += tarefa.cenarios.length;
                    }
                });
            }
        });
        
        // Confirma a importação
        const mensagemConfirmacao = `Deseja importar os seguintes dados?\n\n` +
            `📦 ${sprintsParaImportar.length} Sprint(s)\n` +
            `📋 ${totalTarefas} Tarefa(s)\n` +
            `✅ ${totalCenarios} Cenário(s)\n\n` +
            `⚠️ Atenção: As sprints serão criadas com novos IDs.`;
        
        if (!confirm(mensagemConfirmacao)) {
            return;
        }
        
        // Mostra modal de loading
        let modalLoading = mostrarModalLoading('Preparando importação...', 0);
        
        // Importa as sprints
        let sucessoSprints = 0;
        let sucessoTarefas = 0;
        let sucessoCenarios = 0;
        let falhas = 0;
        const erros = [];
        
        const currentUserId = currentUser?.uid || auth?.currentUser?.uid;
        if (!currentUserId) {
            fecharModalLoading();
            mostrarModalErro('Você precisa estar autenticado para importar dados.', 'Erro na Importação');
            return;
        }
        
        const totalItens = sprintsParaImportar.length + totalTarefas + totalCenarios;
        let itensProcessados = 0;
        
        for (let i = 0; i < sprintsParaImportar.length; i++) {
            const sprintData = sprintsParaImportar[i];
            try {
                console.log(`[Importação JSON] Processando sprint ${i + 1}/${sprintsParaImportar.length}: "${sprintData.nome || 'Sem nome'}"`);
                
                const nomeSprint = sprintData.nome || `Sprint Importada ${i + 1}`;
                
                // IMPORTANTE: Sempre cria nova sprint durante importação
                // Não faz deduplicação por nome para evitar perda de dados ou modificações inesperadas
                // Se o usuário quiser mesclar dados, deve fazer manualmente
                const progressoSprint = (i / sprintsParaImportar.length) * 20; // 0-20% para sprints
                atualizarModalLoading(progressoSprint, `Processando sprint ${i + 1}/${sprintsParaImportar.length}: "${nomeSprint}"`);
                
                // Cria nova sprint (sempre, mesmo que exista uma com o mesmo nome)
                const sprintId = await sprintService.adicionarSprint(nomeSprint, currentUserId);
                console.log(`[Importação JSON] Sprint criada: ${sprintId}`);
                sucessoSprints++;
                itensProcessados++;
                
                // Busca a sprint criada para atualizar
                let sprintCriada = getSprint(sprintId);
                if (!sprintCriada) {
                    // Aguarda um pouco para sincronização
                    await new Promise(resolve => setTimeout(resolve, 500));
                    sprintCriada = getSprint(sprintId);
                }
                
                if (!sprintCriada) {
                    throw new Error('Sprint criada não encontrada após criação');
                }
                
                // Importa tarefas e cenários
                if (sprintData.tarefas && Array.isArray(sprintData.tarefas)) {
                    const tarefasParaImportar = sprintData.tarefas;
                    
                    // Busca sprint atualizada para ter lista de tarefas atual
                    await new Promise(resolve => setTimeout(resolve, 300));
                    sprintCriada = getSprint(sprintId);
                    const tarefasExistentes = sprintCriada?.tarefas || [];
                    
                    for (let j = 0; j < tarefasParaImportar.length; j++) {
                        const tarefaData = tarefasParaImportar[j];
                        try {
                            const tituloTarefa = tarefaData.titulo || `Tarefa ${j + 1}`;
                            console.log(`[Importação JSON] Processando tarefa ${j + 1}/${tarefasParaImportar.length}: "${tituloTarefa}"`);
                            
                            const progressoTarefa = 20 + ((j / tarefasParaImportar.length) * 30); // 20-50% para tarefas
                            atualizarModalLoading(progressoTarefa, `Processando tarefa ${j + 1}/${tarefasParaImportar.length}: "${tituloTarefa}"`);
                            
                            // IMPORTANTE: Sempre cria nova tarefa durante importação
                            // Não faz deduplicação por título para evitar perda de dados ou modificações inesperadas
                            // Adiciona nova tarefa (sempre, mesmo que exista uma com o mesmo título)
                            await sprintService.adicionarTarefa(sprintId, tituloTarefa);
                            sucessoTarefas++;
                            itensProcessados++;
                            
                            // Busca a tarefa criada
                            await new Promise(resolve => setTimeout(resolve, 300));
                            sprintCriada = getSprint(sprintId);
                            const tarefaCriada = sprintCriada?.tarefas?.find(t => t.titulo === tituloTarefa);
                            
                            if (!tarefaCriada) {
                                console.warn(`[Importação JSON] Tarefa criada não encontrada: ${tituloTarefa}`);
                                continue;
                            }
                            
                            const tarefaId = tarefaCriada.id;
                            
                            // Busca tarefa atualizada para ter lista de cenários atual
                            await new Promise(resolve => setTimeout(resolve, 200));
                            sprintCriada = getSprint(sprintId);
                            const tarefaAtual = sprintCriada?.tarefas?.find(t => t.id === tarefaId);
                            const cenariosExistentes = tarefaAtual?.cenarios || [];
                            const cenariosParaImportar = tarefaData.cenarios && Array.isArray(tarefaData.cenarios) ? tarefaData.cenarios : [];
                            
                            // Importa cenários que não existem
                            if (cenariosParaImportar.length > 0) {
                                for (let k = 0; k < cenariosParaImportar.length; k++) {
                                    const cenarioData = cenariosParaImportar[k];
                                    
                                    const progressoCenario = 50 + ((k / cenariosParaImportar.length) * 45); // 50-95% para cenários
                                    atualizarModalLoading(progressoCenario, `Importando cenários... (${k + 1}/${cenariosParaImportar.length})`);
                                    
                                    try {
                                        // IMPORTANTE: Sempre cria novo cenário durante importação
                                        // Não faz deduplicação por título para evitar perda de dados ou modificações inesperadas
                                        // Remove ID antigo e preserva outros dados (novo ID será gerado)
                                        const { id, ...dadosCenario } = cenarioData;
                                        
                                        // Garante campos obrigatórios
                                        if (!dadosCenario.funcionalidade || !dadosCenario.titulo) {
                                            console.warn(`[Importação JSON] Cenário ${k + 1} ignorado: falta funcionalidade ou título`);
                                            continue;
                                        }
                                        
                                        // Salva cenário (ID será gerado automaticamente)
                                        await sprintService.salvarCenario(
                                            sprintId,
                                            tarefaId,
                                            {
                                                ...dadosCenario,
                                                evidencias: dadosCenario.evidencias || []
                                            },
                                            currentUserId
                                        );
                                        sucessoCenarios++;
                                        itensProcessados++;
                                        
                                        // Pequeno delay entre salvamentos
                                        await new Promise(resolve => setTimeout(resolve, 100));
                                    } catch (errorCenario) {
                                        falhas++;
                                        erros.push(`Erro ao importar cenário "${cenarioData.titulo || k + 1}": ${errorCenario.message}`);
                                        console.error(`[Importação JSON] Erro ao importar cenário:`, errorCenario);
                                    }
                                }
                            }
                        } catch (errorTarefa) {
                            falhas++;
                            erros.push(`Erro ao importar tarefa "${tarefaData.titulo || j + 1}": ${errorTarefa.message}`);
                            console.error(`[Importação JSON] Erro ao importar tarefa:`, errorTarefa);
                        }
                    }
                }
                
                // Pequeno delay entre sprints
                if (i < sprintsParaImportar.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            } catch (errorSprint) {
                falhas++;
                erros.push(`Erro ao importar sprint "${sprintData.nome || i + 1}": ${errorSprint.message}`);
                console.error(`[Importação JSON] Erro ao importar sprint:`, errorSprint);
            }
        }
        
        console.log(`[Importação JSON] Importação concluída: ${sucessoSprints} sprint(s), ${sucessoTarefas} tarefa(s), ${sucessoCenarios} cenário(s), ${falhas} falha(s)`);
        
        // Finaliza loading
        atualizarModalLoading(100, 'Importação concluída!');
        await new Promise(resolve => setTimeout(resolve, 500));
        fecharModalLoading();
        
        // Mostra resultado
        let mensagemResultado = `Importação concluída!\n\n` +
            `✅ ${sucessoSprints} Sprint(s) importada(s)\n` +
            `✅ ${sucessoTarefas} Tarefa(s) importada(s)\n` +
            `✅ ${sucessoCenarios} Cenário(s) importado(s)`;
        
        if (falhas > 0) {
            mensagemResultado += `\n\n❌ ${falhas} erro(s) ocorreram`;
            if (erros.length > 0) {
                mensagemResultado += `\n\nErros:\n${erros.slice(0, 5).join('\n')}`;
                if (erros.length > 5) {
                    mensagemResultado += `\n... e mais ${erros.length - 5} erro(s)`;
                }
            }
        }
        
        if (sucessoSprints > 0 || sucessoTarefas > 0 || sucessoCenarios > 0) {
            mostrarModalSucesso(mensagemResultado, 'Importação Concluída');
            
            // Atualiza a lista de sprints
            setTimeout(() => {
                if (typeof renderizarSprints === 'function') {
                    renderizarSprints();
                }
            }, 1000);
        } else {
            mostrarModalErro(mensagemResultado, 'Erro na Importação');
        }
        
    } catch (error) {
        console.error('Erro ao importar JSON:', error);
        fecharModalLoading();
        mostrarModalErro(`Erro ao processar o arquivo JSON: ${error.message}`, 'Erro na Importação');
    }
};

/**
 * Abre modal para mudar cenários de teste entre sprints
 */
const abrirModalMudarCenariosSprint = () => {
    if (!sprintSelecionadaId || !tarefaSelecionadaId) {
        mostrarModalAviso('Selecione uma Sprint e uma Tarefa primeiro.', 'Atenção');
        return;
    }
    
    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
    if (!tarefa || !tarefa.cenarios || tarefa.cenarios.length === 0) {
        mostrarModalAviso('Esta tarefa não possui cenários para mover.', 'Atenção');
        return;
    }
    
    // Cria modal dinamicamente
    const modalId = 'modal-mudar-cenarios-sprint';
    let modal = document.getElementById(modalId);
    
    if (modal) {
        modal.remove();
    }
    
    modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto" style="background: rgb(255, 255, 255);">
            <div class="p-6 border-b" style="border-bottom: 1px solid rgba(55, 53, 47, 0.16);">
                <h2 class="text-xl font-semibold" style="color: var(--color-text);">Mudar Cenários de Teste de Sprint</h2>
            </div>
            <div class="p-6">
                <p class="mb-4" style="color: var(--color-text);">
                    Selecione os cenários que deseja mover e escolha a Sprint e Tarefa de destino.
                </p>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium mb-2" style="color: var(--color-text);">Cenários da Tarefa Atual:</label>
                    <div id="lista-cenarios-mover" class="border rounded-lg p-3 max-h-60 overflow-y-auto" style="border: 1px solid rgba(55, 53, 47, 0.16);">
                        <!-- Cenários serão inseridos aqui -->
                    </div>
                </div>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium mb-2" style="color: var(--color-text);">Sprint de Destino:</label>
                    <select id="select-sprint-destino" class="w-full px-3 py-2 border rounded-lg" style="border: 1px solid rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47);">
                        <option value="">Selecione uma Sprint...</option>
                    </select>
                </div>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium mb-2" style="color: var(--color-text);">Tarefa de Destino:</label>
                    <select id="select-tarefa-destino" class="w-full px-3 py-2 border rounded-lg" style="border: 1px solid rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47);" disabled>
                        <option value="">Selecione uma Sprint primeiro...</option>
                    </select>
                </div>
            </div>
            <div class="p-6 border-t flex justify-end gap-3" style="border-top: 1px solid rgba(55, 53, 47, 0.16);">
                <button 
                    id="btn-cancelar-mudar-cenarios"
                    class="px-4 py-2 rounded-lg text-sm font-medium transition-all"
                    style="background: var(--color-bg-secondary); color: rgb(55, 53, 47);"
                    onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.1)'"
                    onmouseout="this.style.backgroundColor='rgba(55, 53, 47, 0.06)'"
                >
                    Cancelar
                </button>
                <button 
                    id="btn-confirmar-mudar-cenarios"
                    class="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all"
                    style="background: var(--color-action-primary);"
                    onmouseover="this.style.opacity='0.9'"
                    onmouseout="this.style.opacity='1'"
                    disabled
                >
                    Mover Cenários
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Preenche lista de cenários
    const listaCenarios = document.getElementById('lista-cenarios-mover');
    tarefa.cenarios.forEach(cenario => {
        const item = document.createElement('div');
        item.className = 'flex items-center gap-2 mb-2';
        item.innerHTML = `
            <input type="checkbox" class="checkbox-cenario-mover" value="${cenario.id}" data-cenario-id="${cenario.id}" checked>
            <label class="flex-1 cursor-pointer" style="color: var(--color-text);">
                <strong>${escapeHtml(cenario.titulo || 'Sem título')}</strong>
                ${cenario.funcionalidade ? `<span class="text-xs opacity-70"> - ${escapeHtml(cenario.funcionalidade)}</span>` : ''}
            </label>
        `;
        listaCenarios.appendChild(item);
    });
    
    // Preenche select de sprints (inclui todas as sprints ativas e existentes)
    const selectSprint = document.getElementById('select-sprint-destino');
    const sprints = appState?.sprints || estado || [];
    sprints.forEach(sprint => {
        if (!sprint.excluida) {
            const option = document.createElement('option');
            option.value = sprint.id;
            option.textContent = sprint.nome || 'Sprint sem nome';
            selectSprint.appendChild(option);
        }
    });
    
    // Atualiza tarefas quando sprint é selecionada
    selectSprint.addEventListener('change', () => {
        const sprintId = selectSprint.value;
        const selectTarefa = document.getElementById('select-tarefa-destino');
        const btnConfirmar = document.getElementById('btn-confirmar-mudar-cenarios');
        
        selectTarefa.innerHTML = '<option value="">Selecione uma tarefa...</option>';
        selectTarefa.disabled = !sprintId;
        btnConfirmar.disabled = !sprintId;
        
        if (sprintId) {
            const sprintDestino = getSprint(sprintId);
            if (sprintDestino && sprintDestino.tarefas) {
                sprintDestino.tarefas.forEach(tarefa => {
                    const option = document.createElement('option');
                    option.value = tarefa.id;
                    option.textContent = tarefa.titulo || 'Tarefa sem título';
                    selectTarefa.appendChild(option);
                });
                selectTarefa.disabled = false;
            }
        }
        
        // Habilita botão quando tudo estiver selecionado
        atualizarEstadoBotaoConfirmar();
    });
    
    const selectTarefa = document.getElementById('select-tarefa-destino');
    selectTarefa.addEventListener('change', atualizarEstadoBotaoConfirmar);
    
    // Atualiza estado do botão confirmar
    function atualizarEstadoBotaoConfirmar() {
        const btnConfirmar = document.getElementById('btn-confirmar-mudar-cenarios');
        const checkboxes = document.querySelectorAll('.checkbox-cenario-mover:checked');
        const temSprint = selectSprint.value;
        const temTarefa = selectTarefa.value;
        const temCenarios = checkboxes.length > 0;
        
        btnConfirmar.disabled = !(temSprint && temTarefa && temCenarios);
    }
    
    // Event listeners
    document.querySelectorAll('.checkbox-cenario-mover').forEach(checkbox => {
        checkbox.addEventListener('change', atualizarEstadoBotaoConfirmar);
    });
    
    document.getElementById('btn-cancelar-mudar-cenarios').addEventListener('click', () => {
        modal.remove();
    });
    
    document.getElementById('btn-confirmar-mudar-cenarios').addEventListener('click', async () => {
        const sprintDestinoId = selectSprint.value;
        const tarefaDestinoId = selectTarefa.value;
        const checkboxes = document.querySelectorAll('.checkbox-cenario-mover:checked');
        const cenarioIds = Array.from(checkboxes).map(cb => cb.value);
        
        if (!sprintDestinoId || !tarefaDestinoId || cenarioIds.length === 0) {
            mostrarModalAviso('Selecione sprint, tarefa e pelo menos um cenário.', 'Atenção');
            return;
        }
        
        await moverCenariosEntreSprints(sprintSelecionadaId, tarefaSelecionadaId, sprintDestinoId, tarefaDestinoId, cenarioIds);
        modal.remove();
    });
    
    // Fecha ao clicar fora
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
};

/**
 * Move cenários entre sprints/tarefas
 */
const moverCenariosEntreSprints = async (sprintOrigemId, tarefaOrigemId, sprintDestinoId, tarefaDestinoId, cenarioIds) => {
    let modalLoading = null;
    
    try {
        console.log(`[Mover Cenários] Movendo ${cenarioIds.length} cenário(s) de ${sprintOrigemId}/${tarefaOrigemId} para ${sprintDestinoId}/${tarefaDestinoId}`);
        
        const sprintOrigem = getSprint(sprintOrigemId);
        const tarefaOrigem = getTarefa(sprintOrigemId, tarefaOrigemId);
        
        if (!sprintOrigem || !tarefaOrigem) {
            mostrarModalErro('Sprint ou tarefa de origem não encontrada.', 'Erro');
            return;
        }
        
        const sprintDestino = getSprint(sprintDestinoId);
        const tarefaDestino = getTarefa(sprintDestinoId, tarefaDestinoId);
        
        if (!sprintDestino || !tarefaDestino) {
            mostrarModalErro('Sprint ou tarefa de destino não encontrada.', 'Erro');
            return;
        }
        
        // Confirmação
        if (!confirm(`Deseja mover ${cenarioIds.length} cenário(s) de "${tarefaOrigem.titulo}" para "${tarefaDestino.titulo}"?`)) {
            return;
        }
        
        // Coleta cenários a mover
        const cenariosParaMover = tarefaOrigem.cenarios.filter(c => cenarioIds.includes(c.id));
        
        if (cenariosParaMover.length === 0) {
            mostrarModalAviso('Nenhum cenário válido encontrado para mover.', 'Atenção');
            return;
        }
        
        // Mostra modal de loading APÓS todas as validações e confirmação
        modalLoading = mostrarModalLoading('Movendo cenários...', 0);
        
        // Move cada cenário
        let sucesso = 0;
        let falhas = 0;
        const erros = [];
        const totalCenarios = cenariosParaMover.length;
        
        const currentUserId = currentUser?.uid || auth?.currentUser?.uid;
        
        for (let i = 0; i < cenariosParaMover.length; i++) {
            const cenario = cenariosParaMover[i];
            const progressoAtual = Math.floor((i / totalCenarios) * 90) + 5; // 5% a 95%
            
            atualizarModalLoading(
                progressoAtual,
                `Movendo cenários... (${i + 1}/${totalCenarios})`
            );
            
            try {
                // Remove ID para gerar novo na tarefa destino
                const { id: idOriginal, ...dadosCenario } = cenario;
                
                // Adiciona na tarefa destino (novo ID será gerado automaticamente)
                await sprintService.salvarCenario(
                    sprintDestinoId,
                    tarefaDestinoId,
                    {
                        ...dadosCenario,
                        evidencias: dadosCenario.evidencias || []
                    },
                    currentUserId
                );
                
                // Remove da tarefa origem usando o ID original
                await sprintService.excluirCenario(sprintOrigemId, tarefaOrigemId, idOriginal);
                
                sucesso++;
                
                // Pequeno delay
                await new Promise(resolve => setTimeout(resolve, 100));
            } catch (error) {
                falhas++;
                erros.push(`Erro ao mover "${cenario.titulo}": ${error.message}`);
                console.error(`[Mover Cenários] Erro:`, error);
            }
        }
        
        // Fecha modal de loading
        atualizarModalLoading(100, 'Concluído!');
        await new Promise(resolve => setTimeout(resolve, 500));
        fecharModalLoading();
        
        // Mostra resultado
        let mensagem = `Movimentação concluída!\n\n✅ ${sucesso} cenário(s) movido(s) com sucesso`;
        
        if (falhas > 0) {
            mensagem += `\n❌ ${falhas} cenário(s) falharam`;
            if (erros.length > 0) {
                mensagem += `\n\nErros:\n${erros.slice(0, 3).join('\n')}`;
            }
        }
        
        if (sucesso > 0) {
            mostrarModalSucesso(mensagem, 'Movimentação Concluída');
            
            // Atualiza a lista de cenários
            setTimeout(() => {
                if (typeof renderizarCenarios === 'function') {
                    renderizarCenarios();
                }
            }, 500);
        } else {
            mostrarModalErro(mensagem, 'Erro na Movimentação');
        }
        
    } catch (error) {
        console.error('Erro ao mover cenários:', error);
        if (modalLoading) {
            fecharModalLoading();
        }
        mostrarModalErro(`Erro ao mover cenários: ${error.message}`, 'Erro');
    }
};

/**
 * Abre modal para mudar tarefa de sprint
 */
window.abrirModalMudarTarefaSprint = (sprintId, tarefaId) => {
    if (!sprintId || !tarefaId) {
        mostrarModalAviso('Sprint ou tarefa não selecionada.', 'Atenção');
        return;
    }
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa) {
        mostrarModalAviso('Tarefa não encontrada.', 'Atenção');
        return;
    }
    
    const sprint = getSprint(sprintId);
    if (!sprint) {
        mostrarModalAviso('Sprint não encontrada.', 'Atenção');
        return;
    }
    
    // Cria modal dinamicamente
    const modalId = 'modal-mudar-tarefa-sprint';
    let modal = document.getElementById(modalId);
    
    if (modal) {
        modal.remove();
    }
    
    modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto" style="background: rgb(255, 255, 255);">
            <div class="p-6 border-b" style="border-bottom: 1px solid rgba(55, 53, 47, 0.16);">
                <h2 class="text-xl font-semibold" style="color: var(--color-text);">Mover Tarefa para outra Sprint</h2>
            </div>
            <div class="p-6">
                <p class="mb-4" style="color: var(--color-text);">
                    A tarefa <strong>"${escapeHtml(tarefa.titulo)}"</strong> e todos os seus ${tarefa.cenarios?.length || 0} cenário(s) serão movidos para a Sprint de destino.
                </p>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium mb-2" style="color: var(--color-text);">Sprint de Destino:</label>
                    <select id="select-sprint-destino-tarefa" class="w-full px-3 py-2 border rounded-lg" style="border: 1px solid rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47);">
                        <option value="">Selecione uma Sprint...</option>
                    </select>
                </div>
            </div>
            <div class="p-6 border-t flex justify-end gap-3" style="border-top: 1px solid rgba(55, 53, 47, 0.16);">
                <button 
                    id="btn-cancelar-mudar-tarefa"
                    class="px-4 py-2 rounded-lg text-sm font-medium transition-all"
                    style="background: var(--color-bg-secondary); color: rgb(55, 53, 47);"
                    onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.1)'"
                    onmouseout="this.style.backgroundColor='rgba(55, 53, 47, 0.06)'"
                >
                    Cancelar
                </button>
                <button 
                    id="btn-confirmar-mudar-tarefa"
                    class="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all"
                    style="background: var(--color-action-primary);"
                    onmouseover="this.style.opacity='0.9'"
                    onmouseout="this.style.opacity='1'"
                    disabled
                >
                    Mover Tarefa
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Preenche select de sprints (exclui a sprint atual)
    const selectSprint = document.getElementById('select-sprint-destino-tarefa');
    const sprints = appState?.sprints || estado || [];
    sprints.forEach(s => {
        if (s.id !== sprintId && !s.excluida) {
            const option = document.createElement('option');
            option.value = s.id;
            option.textContent = s.nome || 'Sprint sem nome';
            selectSprint.appendChild(option);
        }
    });
    
    // Atualiza estado do botão confirmar
    function atualizarEstadoBotaoConfirmar() {
        const btnConfirmar = document.getElementById('btn-confirmar-mudar-tarefa');
        const temSprint = selectSprint.value;
        btnConfirmar.disabled = !temSprint;
    }
    
    selectSprint.addEventListener('change', atualizarEstadoBotaoConfirmar);
    
    // Event listeners
    document.getElementById('btn-cancelar-mudar-tarefa').addEventListener('click', () => {
        modal.remove();
    });
    
    document.getElementById('btn-confirmar-mudar-tarefa').addEventListener('click', async () => {
        const sprintDestinoId = selectSprint.value;
        
        if (!sprintDestinoId) {
            mostrarModalAviso('Selecione uma sprint de destino.', 'Atenção');
            return;
        }
        
        await moverTarefaEntreSprints(sprintId, tarefaId, sprintDestinoId);
        modal.remove();
    });
    
    // Fecha ao clicar fora
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
};

/**
 * Mostra modal de carregamento com progresso
 */
const mostrarModalLoading = (mensagem, progresso = null) => {
    const modalId = 'modal-loading';
    let modal = document.getElementById(modalId);
    
    if (modal) {
        modal.remove();
    }
    
    modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg shadow-xl max-w-md w-full mx-4" style="background: rgb(255, 255, 255);">
            <div class="p-6">
                <div class="flex flex-col items-center">
                    <div class="w-16 h-16 rounded-full mb-4 animate-spin" style="border: 4px solid rgba(46, 170, 220, 0.2); border-top-color: rgb(46, 170, 220);"></div>
                    <h3 class="text-lg font-semibold mb-2 text-center" style="color: var(--color-text);">${escapeHtml(mensagem)}</h3>
                    ${progresso !== null ? `
                    <div class="w-full rounded-full h-2.5 mb-2" style="background: rgba(55, 53, 47, 0.1);">
                        <div id="modal-loading-progress-bar" class="h-2.5 rounded-full transition-all duration-300" style="background: rgb(46, 170, 220); width: ${Math.min(100, Math.max(0, progresso))}%;"></div>
                    </div>
                    <p id="modal-loading-progress-text" class="text-sm" style="color: var(--color-text-secondary);">${progresso.toFixed(0)}%</p>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    return modal;
};

/**
 * Atualiza progresso do modal de loading
 */
const atualizarModalLoading = (progresso, mensagem = null) => {
    const modal = document.getElementById('modal-loading');
    if (!modal) return;
    
    // Usa IDs específicos para evitar problemas com seletores CSS complexos
    const progressoBar = document.getElementById('modal-loading-progress-bar');
    const progressoTexto = document.getElementById('modal-loading-progress-text');
    const mensagemEl = modal.querySelector('h3');
    
    if (progressoBar) {
        progressoBar.style.width = `${Math.min(100, Math.max(0, progresso))}%`;
    }
    
    if (progressoTexto) {
        progressoTexto.textContent = `${progresso.toFixed(0)}%`;
    }
    
    if (mensagem && mensagemEl) {
        mensagemEl.textContent = mensagem;
    }
};

/**
 * Fecha modal de loading
 */
const fecharModalLoading = () => {
    const modal = document.getElementById('modal-loading');
    if (modal) {
        modal.remove();
    }
};

/**
 * Move tarefa entre sprints (incluindo todos os cenários)
 */
const moverTarefaEntreSprints = async (sprintOrigemId, tarefaId, sprintDestinoId) => {
    let modalLoading = null;
    
    try {
        console.log(`[Mover Tarefa] Movendo tarefa ${tarefaId} de ${sprintOrigemId} para ${sprintDestinoId}`);
        
        // Busca dados atualizados diretamente do banco antes de mover
        // NOTA: Validações iniciais acontecem ANTES de criar o modal de loading
        const sprintOrigem = await sprintService.firestore.get(SPRINT_COLLECTION, sprintOrigemId);
        if (!sprintOrigem) {
            mostrarModalErro('Sprint de origem não encontrada.', 'Erro');
            return;
        }
        
        const tarefa = sprintOrigem.tarefas?.find(t => t.id === tarefaId);
        if (!tarefa) {
            mostrarModalErro('Tarefa não encontrada.', 'Erro');
            return;
        }
        
        const sprintDestino = await sprintService.firestore.get(SPRINT_COLLECTION, sprintDestinoId);
        if (!sprintDestino) {
            mostrarModalErro('Sprint de destino não encontrada.', 'Erro');
            return;
        }
        
        // Garante que temos os cenários atualizados
        const totalCenarios = tarefa.cenarios?.length || 0;
        console.log(`[Mover Tarefa] Tarefa encontrada com ${totalCenarios} cenário(s)`);
        
        // Confirmação
        if (!confirm(`Deseja mover a tarefa "${tarefa.titulo}" e seus ${totalCenarios} cenário(s) de "${sprintOrigem.nome}" para "${sprintDestino.nome}"?`)) {
            return;
        }
        
        // Mostra modal de loading APÓS todas as validações e confirmação
        modalLoading = mostrarModalLoading('Movendo tarefa...', 0);
        
        // Cria uma cópia da tarefa sem o ID (será gerado novo)
        const { id: idTarefaOriginal, ...dadosTarefa } = tarefa;
        
        // Passo 1: Adiciona a tarefa na sprint destino
        atualizarModalLoading(10, 'Criando tarefa na sprint destino...');
        await sprintService.adicionarTarefa(sprintDestinoId, tarefa.titulo);
        
        // Busca a tarefa criada na sprint destino (busca direto do banco)
        await new Promise(resolve => setTimeout(resolve, 500));
        let sprintDestinoAtualizada = await sprintService.firestore.get(SPRINT_COLLECTION, sprintDestinoId);
        let tarefaCriada = sprintDestinoAtualizada?.tarefas?.find(t => t.titulo === tarefa.titulo);
        
        // Se não encontrou, tenta mais algumas vezes
        if (!tarefaCriada) {
            for (let tentativa = 0; tentativa < 3; tentativa++) {
                await new Promise(resolve => setTimeout(resolve, 500));
                sprintDestinoAtualizada = await sprintService.firestore.get(SPRINT_COLLECTION, sprintDestinoId);
                tarefaCriada = sprintDestinoAtualizada?.tarefas?.find(t => t.titulo === tarefa.titulo);
                if (tarefaCriada) break;
            }
        }
        
        if (!tarefaCriada) {
            fecharModalLoading();
            mostrarModalErro('Erro ao criar tarefa na sprint destino.', 'Erro');
            return;
        }
        
        console.log(`[Mover Tarefa] Tarefa criada na sprint destino: ${tarefaCriada.id}`);
        
        // Passo 2: Move todos os cenários da tarefa
        let sucessoCenarios = 0;
        let falhasCenarios = 0;
        const errosCenarios = [];
        
        const currentUserId = currentUser?.uid || auth?.currentUser?.uid;
        
        // Garante que temos a lista completa de cenários
        const cenariosParaMover = tarefa.cenarios && Array.isArray(tarefa.cenarios) ? [...tarefa.cenarios] : [];
        console.log(`[Mover Tarefa] Preparando para mover ${cenariosParaMover.length} cenário(s)`);
        
        if (cenariosParaMover.length > 0) {
            const total = cenariosParaMover.length;
            const progressoInicial = 20;
            const progressoPorCenario = 60 / total; // 60% do progresso total para cenários
            
            for (let i = 0; i < cenariosParaMover.length; i++) {
                const cenario = cenariosParaMover[i];
                const progressoAtual = progressoInicial + (i * progressoPorCenario);
                
                atualizarModalLoading(
                    progressoAtual,
                    `Movendo cenários... (${i + 1}/${total})`
                );
                
                try {
                    if (!cenario.id) {
                        console.warn(`[Mover Tarefa] Cenário sem ID, pulando:`, cenario);
                        falhasCenarios++;
                        continue;
                    }
                    
                    const idCenarioOriginal = cenario.id;
                    const { id, ...dadosCenario } = cenario;
                    
                    console.log(`[Mover Tarefa] Movendo cenário ${i + 1}/${total}: "${cenario.titulo}" (ID: ${idCenarioOriginal})`);
                    
                    // Adiciona cenário na tarefa destino PRIMEIRO
                    await sprintService.salvarCenario(
                        sprintDestinoId,
                        tarefaCriada.id,
                        {
                            ...dadosCenario,
                            evidencias: dadosCenario.evidencias || []
                        },
                        currentUserId
                    );
                    
                    console.log(`[Mover Tarefa] Cenário adicionado na sprint destino`);
                    
                    // Aguarda um pouco para garantir que foi salvo
                    await new Promise(resolve => setTimeout(resolve, 200));
                    
                    // Remove cenário da tarefa origem DEPOIS
                    await sprintService.excluirCenario(sprintOrigemId, tarefaId, idCenarioOriginal);
                    
                    console.log(`[Mover Tarefa] Cenário removido da sprint origem`);
                    
                    sucessoCenarios++;
                    
                    // Pequeno delay entre movimentações
                    await new Promise(resolve => setTimeout(resolve, 150));
                } catch (error) {
                    falhasCenarios++;
                    errosCenarios.push(`Erro ao mover cenário "${cenario.titulo || i + 1}": ${error.message}`);
                    console.error(`[Mover Tarefa] Erro ao mover cenário:`, error);
                }
            }
        }
        
        // Passo 3: Atualiza a tarefa criada com os dados originais
        atualizarModalLoading(85, 'Finalizando movimentação...');
        
        // Busca sprint destino atualizada para ter os cenários recém-movidos
        await new Promise(resolve => setTimeout(resolve, 500));
        const sprintDestinoAtualizadaFinal = await sprintService.firestore.get(SPRINT_COLLECTION, sprintDestinoId);
        const tarefaCriadaAtualizada = sprintDestinoAtualizadaFinal?.tarefas?.find(t => t.id === tarefaCriada.id);
        
        const dadosTarefaAtualizados = {
            ...dadosTarefa,
            cenarios: tarefaCriadaAtualizada?.cenarios || [] // Usa os cenários já movidos
        };
        
        // Remove campos que não devem ser copiados
        delete dadosTarefaAtualizados.ownerId;
        delete dadosTarefaAtualizados.sharedWith;
        delete dadosTarefaAtualizados.sharedWithIds;
        
        // Atualiza a tarefa na sprint destino com os dados completos
        const tarefasDestino = sprintDestinoAtualizadaFinal.tarefas.map(t => 
            t.id === tarefaCriada.id ? { ...t, ...dadosTarefaAtualizados } : t
        );
        await sprintService.atualizarTarefas(sprintDestinoId, tarefasDestino);
        
        // Passo 4: Remove a tarefa da sprint origem
        atualizarModalLoading(95, 'Removendo tarefa da sprint origem...');
        await sprintService.excluirTarefa(sprintOrigemId, tarefaId);
        
        // Fecha modal de loading
        atualizarModalLoading(100, 'Concluído!');
        await new Promise(resolve => setTimeout(resolve, 500));
        fecharModalLoading();
        
        // Mostra resultado
        let mensagem = `Tarefa movida com sucesso!\n\n✅ Tarefa "${tarefa.titulo}" movida de "${sprintOrigem.nome}" para "${sprintDestino.nome}"`;
        
        if (totalCenarios > 0) {
            mensagem += `\n\n✅ ${sucessoCenarios} cenário(s) movido(s) com sucesso`;
            
            if (falhasCenarios > 0) {
                mensagem += `\n❌ ${falhasCenarios} cenário(s) falharam`;
                if (errosCenarios.length > 0) {
                    mensagem += `\n\nErros:\n${errosCenarios.slice(0, 3).join('\n')}`;
                }
            }
        }
        
        mostrarModalSucesso(mensagem, 'Movimentação Concluída');
        
        // Atualiza a UI
        setTimeout(() => {
            if (typeof renderizarTarefas === 'function') {
                renderizarTarefas();
            }
            if (typeof renderizarSprints === 'function') {
                renderizarSprints();
            }
            if (typeof renderizarSprintsDashboard === 'function') {
                renderizarSprintsDashboard();
            }
        }, 500);
        
    } catch (error) {
        console.error('Erro ao mover tarefa:', error);
        fecharModalLoading();
        mostrarModalErro(`Erro ao mover tarefa: ${error.message}`, 'Erro');
    }
};

// Função auxiliar para obter cores do status usando variáveis CSS
const getStatusColor = (status) => {
    if (!status) return { bg: 'var(--color-status-pendente)', text: 'var(--color-text)', opacity: '0.2' };
    const statusLower = status.toLowerCase();
    if (statusLower.includes('pendente') || statusLower.includes('penden')) {
        return { bg: 'var(--color-status-pendente)', text: 'var(--color-text)', opacity: '0.2' };
    } else if (statusLower.includes('progresso') || statusLower.includes('progress')) {
        return { bg: 'rgb(59, 130, 246)', text: 'var(--color-text)', opacity: '0.2' };
    } else if (statusLower.includes('aprovado') || statusLower.includes('aprovad')) {
        return { bg: 'var(--color-status-aprovado)', text: 'var(--color-text)', opacity: '0.2' };
    } else if (statusLower.includes('falhou') || statusLower.includes('falh')) {
        return { bg: 'var(--color-status-falhou)', text: 'var(--color-text)', opacity: '0.2' };
    }
    return { bg: 'var(--color-status-pendente)', text: 'var(--color-text)', opacity: '0.2' };
};

// Função auxiliar para rastrear mudanças em cenários
const rastrearMudancasCenario = (cenarioAntigo, cenarioNovo, userId) => {
    const mudancas = [];
    const campos = ['titulo', 'funcionalidade', 'passos', 'resultadoEsperado', 'gherkin', 'observacao', 'status'];
    
    campos.forEach(campo => {
        const valorAntigo = cenarioAntigo[campo] || '';
        const valorNovo = cenarioNovo[campo] || '';
        
        if (valorAntigo !== valorNovo) {
            mudancas.push({
                campo: campo,
                valorAntigo: valorAntigo,
                valorNovo: valorNovo,
                tipo: campo === 'status' ? 'status' : 'edicao'
            });
        }
    });
    
    // Verifica mudanças em evidências
    const evidenciasAntigas = JSON.stringify(normalizarEvidencias(cenarioAntigo.evidencias || cenarioAntigo.evidencia || []));
    const evidenciasNovas = JSON.stringify(normalizarEvidencias(cenarioNovo.evidencias || cenarioNovo.evidencia || []));
    
    if (evidenciasAntigas !== evidenciasNovas) {
        const countAntigo = (cenarioAntigo.evidencias || cenarioAntigo.evidencia || []).length;
        const countNovo = (cenarioNovo.evidencias || cenarioNovo.evidencia || []).length;
        mudancas.push({
            campo: 'evidencias',
            valorAntigo: `${countAntigo} evidência(s)`,
            valorNovo: `${countNovo} evidência(s)`,
            tipo: 'evidencias'
        });
    }
    
    if (mudancas.length > 0) {
        return {
            data: new Date().toISOString(),
            usuarioId: userId || null,
            mudancas: mudancas
        };
    }
    
    return null;
};

// Função para ver histórico do cenário
const verHistoricoCenario = () => {
    const cenarioId = document.getElementById('cenario-id-view')?.value;
    if (!cenarioId || !sprintSelecionadaId || !tarefaSelecionadaId) {
        mostrarModalAviso('Nenhum cenário selecionado.', 'Atenção');
        return;
    }
    
    const sprint = getSprint(sprintSelecionadaId);
    const tarefa = getTarefa(sprintSelecionadaId, tarefaSelecionadaId);
    const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
    
    if (!sprint || !tarefa || !cenario) {
        mostrarModalAviso('Cenário não encontrado.', 'Erro');
        return;
    }
    
    // Monta informações do histórico com melhor formatação
    const criadoEm = cenario.criadoEm ? formatarData(new Date(cenario.criadoEm)) : '-';
    const atualizadoEm = cenario.atualizadoEm ? formatarData(new Date(cenario.atualizadoEm)) : (cenario.criadoEm ? formatarData(new Date(cenario.criadoEm)) : '-');
    const criadoPor = cenario.ownerId ? (currentUser?.uid === cenario.ownerId ? 'Você' : 'Outro usuário') : '-';
    const statusColor = getStatusColor(cenario.status || 'Pendente');
    
    let historicoHTML = `
        <div class="max-w-2xl mx-auto">
            <div class="bg-white rounded-lg p-6 space-y-6" style="background: var(--color-bg);">
                <!-- Informações Principais -->
                <div class="space-y-4">
                    <div class="flex items-center gap-3 pb-4 border-b" style="border-color: var(--color-border);">
                        <div class="w-10 h-10 rounded-full flex items-center justify-center" style="background: rgba(79, 70, 229, 0.1);">
                            <svg class="w-5 h-5" style="color: rgb(79, 70, 229);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                            </svg>
                        </div>
                        <div>
                            <h3 class="text-lg font-semibold" style="color: var(--color-text);">${escapeHtml(cenario.titulo || 'Cenário sem título')}</h3>
                            <p class="text-sm" style="color: var(--color-text-secondary);">ID: ${escapeHtml(cenario.id || '-')}</p>
                        </div>
                    </div>
                    
                    <!-- Detalhes do Cenário -->
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="space-y-3">
                            <div>
                                <p class="text-xs font-medium mb-1" style="color: var(--color-text-secondary);">FUNCIONALIDADE</p>
                                <p class="text-sm font-medium" style="color: var(--color-text);">${escapeHtml(cenario.funcionalidade || '-')}</p>
                            </div>
                            <div>
                                <p class="text-xs font-medium mb-1" style="color: var(--color-text-secondary);">STATUS</p>
                                <span class="inline-block px-2 py-1 rounded text-xs font-medium" style="background: ${statusColor.bg}; color: ${statusColor.text};">
                                    ${escapeHtml(cenario.status || 'Pendente')}
                                </span>
                            </div>
                        </div>
                        <div class="space-y-3">
                            <div>
                                <p class="text-xs font-medium mb-1" style="color: var(--color-text-secondary);">SPRINT</p>
                                <p class="text-sm" style="color: var(--color-text);">${escapeHtml(sprint.nome || '-')}</p>
                            </div>
                            <div>
                                <p class="text-xs font-medium mb-1" style="color: var(--color-text-secondary);">TAREFA</p>
                                <p class="text-sm" style="color: var(--color-text);">${escapeHtml(tarefa.titulo || '-')}</p>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Informações de Data -->
                    <div class="pt-4 border-t" style="border-color: var(--color-border);">
                        <div class="space-y-3">
                            <div class="flex items-start gap-3">
                                <svg class="w-5 h-5 mt-0.5" style="color: var(--color-text-tertiary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                </svg>
                                <div class="flex-1">
                                    <p class="text-xs font-medium mb-1" style="color: var(--color-text-secondary);">CRIADO EM</p>
                                    <p class="text-sm" style="color: var(--color-text);">${escapeHtml(criadoEm)}</p>
                                </div>
                            </div>
                            <div class="flex items-start gap-3">
                                <svg class="w-5 h-5 mt-0.5" style="color: var(--color-text-tertiary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                </svg>
                                <div class="flex-1">
                                    <p class="text-xs font-medium mb-1" style="color: var(--color-text-secondary);">ÚLTIMA ATUALIZAÇÃO</p>
                                    <p class="text-sm" style="color: var(--color-text);">${escapeHtml(atualizadoEm)}</p>
                                </div>
                            </div>
                            ${cenario.ownerId ? `
                            <div class="flex items-start gap-3">
                                <svg class="w-5 h-5 mt-0.5" style="color: var(--color-text-tertiary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                                </svg>
                                <div class="flex-1">
                                    <p class="text-xs font-medium mb-1" style="color: var(--color-text-secondary);">CRIADO POR</p>
                                    <p class="text-sm" style="color: var(--color-text);">${escapeHtml(criadoPor)}</p>
                                </div>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                    
                    <!-- Histórico Detalhado -->
                    <div class="pt-4 border-t" style="border-color: var(--color-border);">
                        <h4 class="text-sm font-semibold mb-3" style="color: var(--color-text);">Histórico de Alterações</h4>
                        ${cenario.historico && Array.isArray(cenario.historico) && cenario.historico.length > 0 ? `
                            <div class="space-y-3 max-h-96 overflow-y-auto">
                                ${cenario.historico.slice().reverse().map((entrada, idx) => {
                                    const dataFormatada = formatarData(new Date(entrada.data));
                                    const nomeCampo = {
                                        'titulo': 'Título',
                                        'funcionalidade': 'Funcionalidade',
                                        'passos': 'Passos',
                                        'resultadoEsperado': 'Resultado Esperado',
                                        'gherkin': 'Gherkin',
                                        'observacao': 'Observação',
                                        'status': 'Status',
                                        'evidencias': 'Evidências'
                                    };
                                    
                                    return `
                                        <div class="p-3 rounded-lg border" style="border-color: var(--color-border); background: rgba(55, 53, 47, 0.02);">
                                            <div class="flex items-center justify-between mb-2">
                                                <span class="text-xs font-medium" style="color: var(--color-text-secondary);">${escapeHtml(dataFormatada)}</span>
                                                ${entrada.usuarioId && currentUser?.uid === entrada.usuarioId ? `
                                                    <span class="text-xs px-2 py-0.5 rounded" style="background: rgba(59, 130, 246, 0.1); color: rgb(59, 130, 246);">Você</span>
                                                ` : entrada.usuarioId ? `
                                                    <span class="text-xs px-2 py-0.5 rounded" style="background: rgba(55, 53, 47, 0.1); color: rgba(55, 53, 47, 0.65);">Outro usuário</span>
                                                ` : ''}
                                            </div>
                                            <div class="space-y-2">
                                                ${entrada.mudancas.map(mudanca => {
                                                    const campoNome = nomeCampo[mudanca.campo] || mudanca.campo;
                                                    const valorAntigo = mudanca.valorAntigo || '(vazio)';
                                                    const valorNovo = mudanca.valorNovo || '(vazio)';
                                                    
                                                    if (mudanca.tipo === 'status') {
                                                        const statusColorAntigo = getStatusColor(valorAntigo);
                                                        const statusColorNovo = getStatusColor(valorNovo);
                                                        return `
                                                            <div class="flex items-center gap-2 text-xs">
                                                                <span class="font-medium" style="color: var(--color-text-secondary);">${escapeHtml(campoNome)}:</span>
                                                                <span class="px-1.5 py-0.5 rounded text-xs" style="background: ${statusColorAntigo.bg}; color: ${statusColorAntigo.text};">${escapeHtml(valorAntigo)}</span>
                                                                <svg class="w-3 h-3" style="color: var(--color-text-tertiary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                                                                </svg>
                                                                <span class="px-1.5 py-0.5 rounded text-xs" style="background: ${statusColorNovo.bg}; color: ${statusColorNovo.text};">${escapeHtml(valorNovo)}</span>
                                                            </div>
                                                        `;
                                                    } else {
                                                        return `
                                                            <div class="text-xs">
                                                                <span class="font-medium" style="color: var(--color-text-secondary);">${escapeHtml(campoNome)}:</span>
                                                                <div class="mt-1 pl-3 border-l-2" style="border-color: rgba(55, 53, 47, 0.1);">
                                                                    <div class="text-xs mb-1" style="color: rgba(239, 68, 68, 0.8);">
                                                                        <span class="font-medium">Removido:</span> ${valorAntigo.length > 100 ? escapeHtml(valorAntigo.substring(0, 100)) + '...' : escapeHtml(valorAntigo)}
                                                                    </div>
                                                                    <div class="text-xs" style="color: rgba(34, 197, 94, 0.8);">
                                                                        <span class="font-medium">Adicionado:</span> ${valorNovo.length > 100 ? escapeHtml(valorNovo.substring(0, 100)) + '...' : escapeHtml(valorNovo)}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        `;
                                                    }
                                                }).join('')}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        ` : `
                            <div class="flex items-start gap-2 p-3 rounded" style="background: rgba(55, 53, 47, 0.02);">
                                <svg class="w-4 h-4 mt-0.5 flex-shrink-0" style="color: var(--color-text-tertiary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                </svg>
                                <p class="text-xs" style="color: var(--color-text-secondary);">
                                    Nenhuma alteração registrada ainda. O histórico será atualizado quando o cenário for editado.
                                </p>
                            </div>
                        `}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    mostrarModalInfo(historicoHTML, 'Histórico do Cenário');
};

// Expor funções globalmente para uso em onclick no HTML
window.duplicarCenario = duplicarCenario;
window.exportarCenarioPDF = exportarCenarioPDF;
window.exportarCenarioCSV = exportarCenarioCSV;
window.exportarTarefaPDF = exportarTarefaPDF;
window.importarCenariosCSV = importarCenariosCSV;
window.verHistoricoCenario = verHistoricoCenario;
window.toggleSectionCenario = toggleSectionCenario;
window.exportarCenariosParaImportacaoControlQA = () => {
    if (!sprintSelecionadaId || !tarefaSelecionadaId) {
        mostrarModalAviso('Selecione uma Sprint e uma Tarefa antes de exportar cenários.', 'Atenção');
        return;
    }
    exportarCenariosParaImportacaoControlQAWrapper(sprintSelecionadaId, tarefaSelecionadaId);
};
window.insertGherkinTemplate = insertGherkinTemplate;
window.updateCharCountCenario = updateCharCountCenario;
window.atualizarStatusBadge = atualizarStatusBadge;

// ===============================
// CONTROLE DE HORAS - FUNÇÕES
// ===============================

// Função para calcular dia da semana
function obterDiaSemana(data) {
    const dias = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const dataObj = new Date(data + 'T00:00:00');
    return dias[dataObj.getDay()];
}

// Função para calcular total de horas
function calcularTotalHoras(horaInicio, horaFim) {
    if (!horaInicio || !horaFim) return '00:00';
    
    const [hInicio, mInicio] = horaInicio.split(':').map(Number);
    const [hFim, mFim] = horaFim.split(':').map(Number);
    
    const totalMinutos = (hFim * 60 + mFim) - (hInicio * 60 + mInicio);
    
    if (totalMinutos < 0) {
        return '00:00'; // Hora fim menor que início
    }
    
    const horas = Math.floor(totalMinutos / 60);
    const minutos = totalMinutos % 60;
    
    return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
}

// Função para atualizar total calculado no modal
function atualizarTotalCalculado() {
    const horaInicio = document.getElementById('registro-hora-inicio')?.value || '';
    const horaFim = document.getElementById('registro-hora-fim')?.value || '';
    const totalCalculado = document.getElementById('registro-total-calculado');
    
    if (totalCalculado) {
        totalCalculado.textContent = calcularTotalHoras(horaInicio, horaFim);
    }
}

// Função para abrir modal de novo registro
async function abrirModalRegistroHoras(registroId = null) {
    const modal = document.getElementById('modal-novo-registro-horas');
    const form = document.getElementById('form-registro-horas');
    const titulo = document.getElementById('modal-titulo-horas');
    
    if (!modal || !form) {
        console.error('Modal ou formulário não encontrado');
        return;
    }
    
    // Limpar formulário
    form.reset();
    
    // Definir data padrão como hoje
    const hoje = new Date().toISOString().split('T')[0];
    const dataInput = document.getElementById('registro-data');
    if (dataInput) {
        dataInput.value = hoje;
    }
    
    // Atualizar título
    if (titulo) {
        titulo.textContent = registroId ? 'Editar Registro de Horas' : 'Novo Registro de Horas';
    }
    
    // Armazenar ID do registro para edição
    form.dataset.registroId = registroId || '';
    
    // Se for edição, carregar dados do registro
    if (registroId) {
        try {
            const TIME_ENTRIES_COLLECTION = 'timeEntries';
            const firestoreSvc = window.firestoreService;
            let registro = null;
            
            if (firestoreSvc && firestoreSvc.get) {
                registro = await firestoreSvc.get(TIME_ENTRIES_COLLECTION, registroId);
            } else {
                const { getDoc, doc } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
                const docRef = doc(db, TIME_ENTRIES_COLLECTION, registroId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    registro = { id: docSnap.id, ...docSnap.data() };
                }
            }
            
            if (registro && !registro.excluido) {
                // Preencher formulário com dados do registro
                if (document.getElementById('registro-data')) {
                    document.getElementById('registro-data').value = registro.data || hoje;
                }
                if (document.getElementById('registro-tipo')) {
                    document.getElementById('registro-tipo').value = registro.tipo || 'Testing';
                }
                if (document.getElementById('registro-id-externo')) {
                    document.getElementById('registro-id-externo').value = registro.idExterno || '';
                }
                if (document.getElementById('registro-atividade')) {
                    document.getElementById('registro-atividade').value = registro.nomeAtividade || '';
                }
                if (document.getElementById('registro-descricao')) {
                    document.getElementById('registro-descricao').value = registro.tarefaDescricao || '';
                }
                if (document.getElementById('registro-hora-inicio')) {
                    document.getElementById('registro-hora-inicio').value = registro.horaInicio || '';
                }
                if (document.getElementById('registro-hora-fim')) {
                    document.getElementById('registro-hora-fim').value = registro.horaFim || '';
                }
                
                // Atualizar total calculado
                atualizarTotalCalculado();
            } else {
                mostrarModalErro('Registro não encontrado ou foi excluído.');
                return;
            }
        } catch (error) {
            console.error('Erro ao carregar registro para edição:', error);
            mostrarModalErro('Erro ao carregar registro para edição: ' + (error.message || 'Erro desconhecido'));
            return;
        }
    }
    
    // Mostrar modal
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
}

// Função para fechar modal
function fecharModalRegistroHoras() {
    const modal = document.getElementById('modal-novo-registro-horas');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
}

// Função para salvar registro
async function salvarRegistroHoras(dados, registroId = null) {
    try {
        // Validações básicas
        if (!dados.data || !dados.tipo || !dados.nomeAtividade || !dados.tarefaDescricao || !dados.horaInicio || !dados.horaFim) {
            mostrarModalErro('Por favor, preencha todos os campos obrigatórios.');
            return;
        }
        
        // Validar que hora fim é maior que hora início
        const total = calcularTotalHoras(dados.horaInicio, dados.horaFim);
        if (total === '00:00' && dados.horaInicio && dados.horaFim) {
            const [hInicio] = dados.horaInicio.split(':').map(Number);
            const [hFim] = dados.horaFim.split(':').map(Number);
            if (hFim <= hInicio) {
                mostrarModalErro('A hora de fim deve ser maior que a hora de início.');
                return;
            }
        }
        
        // Obtém o usuário atual de múltiplas fontes para garantir que está disponível
        let user = currentUser;
        if (!user || !user.uid) {
            // Tenta obter do appState
            if (appState && appState.currentUser) {
                user = appState.currentUser;
            }
            // Tenta obter diretamente do auth
            if ((!user || !user.uid) && typeof auth !== 'undefined' && auth.currentUser) {
                user = auth.currentUser;
            }
        }
        
        if (!user || !user.uid) {
            mostrarModalErro('Você precisa estar autenticado para salvar registros. Por favor, faça login novamente.');
            return;
        }
        
        // Garante que ownerId é uma string válida
        // Prioriza auth.currentUser.uid se disponível, pois é a fonte mais confiável
        let ownerId = null;
        if (typeof auth !== 'undefined' && auth.currentUser && auth.currentUser.uid) {
            ownerId = String(auth.currentUser.uid).trim();
        } else if (user && user.uid) {
            ownerId = String(user.uid).trim();
        }
        
        if (!ownerId || ownerId.length === 0) {
            console.error('Erro: Não foi possível obter o ID do usuário autenticado.', {
                hasAuth: typeof auth !== 'undefined',
                hasCurrentUser: typeof auth !== 'undefined' && auth.currentUser,
                authUid: typeof auth !== 'undefined' && auth.currentUser ? auth.currentUser.uid : null,
                userUid: user ? user.uid : null
            });
            mostrarModalErro('Erro: ID do usuário inválido. Por favor, faça login novamente.');
            return;
        }
        
        // Validação final: garante que ownerId corresponde ao usuário autenticado
        if (typeof auth !== 'undefined' && auth.currentUser && auth.currentUser.uid !== ownerId) {
            console.warn('Aviso: ownerId não corresponde ao usuário autenticado. Corrigindo...', {
                ownerId,
                authUid: auth.currentUser.uid
            });
            ownerId = String(auth.currentUser.uid).trim();
        }
        
        // Calcular dia da semana
        const diaSemana = obterDiaSemana(dados.data);
        
        const registro = {
            data: dados.data,
            diaSemana,
            tipo: dados.tipo,
            idExterno: dados.idExterno || '',
            nomeAtividade: dados.nomeAtividade.trim(),
            tarefaDescricao: dados.tarefaDescricao.trim(),
            horaInicio: dados.horaInicio,
            horaFim: dados.horaFim,
            total,
            ownerId: ownerId, // Garantido como string válida e correspondente ao usuário autenticado
            atualizadoEm: new Date().toISOString(),
            excluido: false
        };
        
        // Se for novo registro, adiciona criadoEm
        if (!registroId) {
            registro.criadoEm = new Date().toISOString();
        }
        
        // Validação final antes de salvar: garante que ownerId está presente e é válido
        if (!registro.ownerId || typeof registro.ownerId !== 'string' || registro.ownerId.trim().length === 0) {
            console.error('Erro crítico: ownerId inválido antes de salvar', registro);
            mostrarModalErro('Erro interno: ID do usuário inválido. Por favor, recarregue a página e tente novamente.');
            return;
        }
        
        // Salvar no Firestore
        const TIME_ENTRIES_COLLECTION = 'timeEntries';
        
        // Log de debug (apenas em desenvolvimento)
        if (localStorage.getItem('controlqa_debug') === 'true') {
            console.log('Salvando registro de horas:', {
                registroId,
                ownerId: registro.ownerId,
                hasOwnerId: !!registro.ownerId,
                ownerIdType: typeof registro.ownerId,
                ownerIdLength: registro.ownerId ? registro.ownerId.length : 0
            });
        }
        
        // Tenta usar firestoreService se disponível
        const firestoreSvc = window.firestoreService;
        try {
            if (registroId) {
                // Atualizar registro existente
                if (firestoreSvc && firestoreSvc.update) {
                    await firestoreSvc.update(TIME_ENTRIES_COLLECTION, registroId, registro);
                } else {
                    // Fallback: usa Firestore diretamente
                    const { updateDoc, doc } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
                    await updateDoc(doc(db, TIME_ENTRIES_COLLECTION, registroId), registro);
                }
                mostrarModalSucesso('Registro de horas atualizado com sucesso!');
            } else {
                // Criar novo registro
                if (firestoreSvc && firestoreSvc.add) {
                    await firestoreSvc.add(TIME_ENTRIES_COLLECTION, registro);
                } else {
                    // Fallback: usa Firestore diretamente (db já está importado)
                    await addDoc(collection(db, TIME_ENTRIES_COLLECTION), registro);
                }
                mostrarModalSucesso('Registro de horas salvo com sucesso!');
            }
        } catch (firestoreError) {
            // Tratamento específico para erros de permissão
            if (firestoreError.code === 'permission-denied') {
                console.error('Erro de permissão ao salvar registro:', {
                    code: firestoreError.code,
                    message: firestoreError.message,
                    ownerId: registro.ownerId,
                    authUid: typeof auth !== 'undefined' && auth.currentUser ? auth.currentUser.uid : null,
                    registro: { ...registro, ownerId: '[REDACTED]' } // Não loga ownerId completo por segurança
                });
                mostrarModalErro('Erro de permissão: Você não tem permissão para criar este registro. Verifique se está autenticado corretamente e tente fazer login novamente.');
                return;
            }
            throw firestoreError; // Re-lança outros erros para tratamento geral
        }
        
        fecharModalRegistroHoras();
        
        // Recarregar lista
        if (typeof carregarRegistrosHoras === 'function') {
            carregarRegistrosHoras();
        }
        
    } catch (error) {
        console.error('Erro ao salvar registro:', error);
        
        // Mensagem de erro mais detalhada
        let mensagemErro = 'Erro ao salvar registro.';
        if (error.code === 'permission-denied' || error.message?.includes('permission')) {
            mensagemErro = 'Erro de permissão: Você não tem permissão para salvar este registro. Verifique se está autenticado corretamente.';
        } else if (error.message) {
            mensagemErro = `Erro ao salvar registro: ${error.message}`;
        }
        
        mostrarModalErro(mensagemErro);
    }
}

// Função formatarData já existe anteriormente no código (linha 13862)
// Removida duplicação para evitar erro de sintaxe

// Função para obter cor do badge por tipo
function obterCorBadgeTipo(tipo) {
    const cores = {
        'Testing': { bg: 'rgba(79, 70, 229, 0.1)', text: 'rgb(79, 70, 229)' },
        'Suporte': { bg: 'rgba(239, 68, 68, 0.1)', text: 'rgb(239, 68, 68)' },
        'Reunião': { bg: 'rgba(34, 197, 94, 0.1)', text: 'rgb(34, 197, 94)' },
        'Outro': { bg: 'rgba(107, 114, 128, 0.1)', text: 'rgb(107, 114, 128)' }
    };
    return cores[tipo] || cores['Outro'];
}

// Função para renderizar registros na tabela
function renderizarRegistrosHoras(registros) {
    const tbody = document.getElementById('tabela-registros-horas');
    if (!tbody) return;
    
    if (!registros || registros.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="px-4 py-8 text-center text-sm" style="color: var(--color-text-secondary);">
                    Nenhum registro encontrado. Clique em "Novo Registro" para começar.
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = registros.map(registro => {
        const corBadge = obterCorBadgeTipo(registro.tipo);
        return `
            <tr class="hover:bg-gray-50 transition-colors">
                <td class="px-4 py-3 text-sm" style="color: var(--color-text);">${formatarData(registro.data)}</td>
                <td class="px-4 py-3 text-sm" style="color: var(--color-text);">${registro.diaSemana || ''}</td>
                <td class="px-4 py-3">
                    <span class="px-2 py-1 text-xs font-medium rounded" style="background: ${corBadge.bg}; color: ${corBadge.text};">${registro.tipo || ''}</span>
                </td>
                <td class="px-4 py-3 text-sm" style="color: var(--color-text);">${registro.idExterno || '-'}</td>
                <td class="px-4 py-3 text-sm" style="color: var(--color-text);">${registro.nomeAtividade || ''}</td>
                <td class="px-4 py-3 text-sm" style="color: var(--color-text);">${registro.tarefaDescricao || ''}</td>
                <td class="px-4 py-3 text-sm" style="color: var(--color-text);">${registro.horaInicio || ''}</td>
                <td class="px-4 py-3 text-sm" style="color: var(--color-text);">${registro.horaFim || ''}</td>
                <td class="px-4 py-3 text-sm font-semibold" style="color: var(--color-text);">${registro.total || '00:00'}</td>
                <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                        <button onclick="editarRegistroHoras('${registro.id}')" class="p-1 rounded hover:bg-gray-100" title="Editar">
                            <svg class="w-4 h-4" style="color: var(--color-text-secondary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                            </svg>
                        </button>
                        <button onclick="excluirRegistroHoras('${registro.id}')" class="p-1 rounded hover:bg-red-50" title="Excluir">
                            <svg class="w-4 h-4" style="color: var(--color-action-danger);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Função para converter horas:minutos em minutos
function converterParaMinutos(tempo) {
    if (!tempo || tempo === '00:00') return 0;
    const [horas, minutos] = tempo.split(':').map(Number);
    return horas * 60 + minutos;
}

// Função para formatar minutos em horas:minutos
function formatarMinutos(minutos) {
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Função para calcular totais e métricas avançadas
function calcularTotaisHoras(registros) {
    const hoje = new Date().toISOString().split('T')[0];
    const hojeObj = new Date(hoje);
    const inicioSemana = new Date(hojeObj);
    inicioSemana.setDate(hojeObj.getDate() - hojeObj.getDay());
    const inicioMes = new Date(hojeObj.getFullYear(), hojeObj.getMonth(), 1);
    
    let totalHoje = 0;
    let totalSemana = 0;
    let totalMes = 0;
    let totalAcumulado = 0;
    let diasComRegistro = new Set();
    let diasSemanaComRegistro = new Set();
    let diasMesComRegistro = new Set();
    
    registros.forEach(registro => {
        if (registro.excluido) return;
        
        const totalMinutos = converterParaMinutos(registro.total);
        totalAcumulado += totalMinutos;
        
        const dataRegistro = new Date(registro.data + 'T00:00:00');
        
        if (registro.data === hoje) {
            totalHoje += totalMinutos;
            diasComRegistro.add(registro.data);
        }
        
        if (dataRegistro >= inicioSemana) {
            totalSemana += totalMinutos;
            diasSemanaComRegistro.add(registro.data);
        }
        
        if (dataRegistro >= inicioMes) {
            totalMes += totalMinutos;
            diasMesComRegistro.add(registro.data);
        }
    });
    
    // Calcula médias
    const mediaHoje = totalHoje; // Já é o total do dia
    const mediaSemana = diasSemanaComRegistro.size > 0 ? totalSemana / diasSemanaComRegistro.size : 0;
    const mediaMes = diasMesComRegistro.size > 0 ? totalMes / diasMesComRegistro.size : 0;
    
    // Atualiza elementos
    const totalHojeEl = document.getElementById('total-hoje');
    const totalSemanaEl = document.getElementById('total-semana');
    const totalMesEl = document.getElementById('total-mes');
    const totalAcumuladoEl = document.getElementById('total-acumulado');
    const mediaHojeEl = document.getElementById('media-hoje');
    const mediaSemanaEl = document.getElementById('media-semana');
    const mediaMesEl = document.getElementById('media-mes');
    const registrosTotalEl = document.getElementById('registros-total');
    
    if (totalHojeEl) totalHojeEl.textContent = formatarMinutos(totalHoje);
    if (totalSemanaEl) totalSemanaEl.textContent = formatarMinutos(totalSemana);
    if (totalMesEl) totalMesEl.textContent = formatarMinutos(totalMes);
    if (totalAcumuladoEl) totalAcumuladoEl.textContent = formatarMinutos(totalAcumulado);
    if (mediaHojeEl) mediaHojeEl.textContent = `Hoje: ${formatarMinutos(mediaHoje)}`;
    if (mediaSemanaEl) mediaSemanaEl.textContent = `Média diária: ${formatarMinutos(Math.round(mediaSemana))}`;
    if (mediaMesEl) mediaMesEl.textContent = `Média diária: ${formatarMinutos(Math.round(mediaMes))}`;
    if (registrosTotalEl) registrosTotalEl.textContent = `${registros.filter(r => !r.excluido).length} registros`;
    
    // Atualiza gráficos e estatísticas
    atualizarGraficosHoras(registros);
    atualizarEstatisticasProjetos(registros);
}

// Variáveis globais para gráficos
let chartHorasTipo = null;
let chartEvolucaoHoras = null;

// Função para atualizar gráfico de distribuição por tipo
function atualizarGraficoDistribuicaoTipo(registros) {
    const ctx = document.getElementById('chart-horas-tipo');
    if (!ctx) return;
    
    // Verifica se Chart.js está disponível
    if (typeof Chart === 'undefined') {
        ctx.parentElement.innerHTML = '<div class="text-center py-12 text-sm" style="color: var(--color-text-secondary);">Chart.js não está disponível. Gráficos não podem ser exibidos.</div>';
        return;
    }
    
    // Agrupa por tipo
    const horasPorTipo = {};
    registros.forEach(registro => {
        if (registro.excluido) return;
        const tipo = registro.tipo || 'Outro';
        const minutos = converterParaMinutos(registro.total);
        horasPorTipo[tipo] = (horasPorTipo[tipo] || 0) + minutos;
    });
    
    const tipos = Object.keys(horasPorTipo);
    const valores = Object.values(horasPorTipo);
    
    if (tipos.length === 0) {
        ctx.parentElement.innerHTML = '<div class="text-center py-12 text-sm" style="color: var(--color-text-secondary);">Nenhum dado para exibir</div>';
        return;
    }
    
    // Cores para cada tipo
    const cores = {
        'Testing': 'rgba(46, 170, 220, 0.8)',
        'Suporte': 'rgba(34, 197, 94, 0.8)',
        'Reunião': 'rgba(168, 85, 247, 0.8)',
        'Outro': 'rgba(251, 146, 60, 0.8)'
    };
    
    const coresArray = tipos.map(tipo => cores[tipo] || 'rgba(156, 163, 175, 0.8)');
    
    try {
        if (chartHorasTipo) {
            chartHorasTipo.destroy();
        }
        
        chartHorasTipo = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: tipos,
                datasets: [{
                    data: valores,
                    backgroundColor: coresArray,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            font: { size: 12 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const minutos = context.parsed;
                                const horas = Math.floor(minutos / 60);
                                const mins = minutos % 60;
                                const total = valores.reduce((a, b) => a + b, 0);
                                const porcentagem = total > 0 ? ((minutos / total) * 100).toFixed(1) : 0;
                                return `${context.label}: ${horas}h ${mins}m (${porcentagem}%)`;
                            }
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Erro ao criar gráfico de distribuição:', error);
        ctx.parentElement.innerHTML = '<div class="text-center py-12 text-sm" style="color: rgba(235, 87, 87, 0.8);">Erro ao renderizar gráfico</div>';
    }
}

// Função para atualizar gráfico de evolução temporal
function atualizarGraficoEvolucaoHoras(registros) {
    const ctx = document.getElementById('chart-evolucao-horas');
    if (!ctx) return;
    
    // Verifica se Chart.js está disponível
    if (typeof Chart === 'undefined') {
        ctx.parentElement.innerHTML = '<div class="text-center py-12 text-sm" style="color: var(--color-text-secondary);">Chart.js não está disponível. Gráficos não podem ser exibidos.</div>';
        return;
    }
    
    const periodo = parseInt(document.getElementById('chart-evolucao-periodo')?.value || '30');
    const hoje = new Date();
    const dataInicio = new Date(hoje);
    dataInicio.setDate(hoje.getDate() - periodo);
    
    // Agrupa por data
    const horasPorData = {};
    registros.forEach(registro => {
        if (registro.excluido) return;
        const dataRegistro = new Date(registro.data + 'T00:00:00');
        if (dataRegistro >= dataInicio) {
            const dataStr = registro.data;
            const minutos = converterParaMinutos(registro.total);
            horasPorData[dataStr] = (horasPorData[dataStr] || 0) + minutos;
        }
    });
    
    // Cria array de datas ordenadas
    const datas = Object.keys(horasPorData).sort();
    const valores = datas.map(data => horasPorData[data]);
    
    if (datas.length === 0) {
        ctx.parentElement.innerHTML = '<div class="text-center py-12 text-sm" style="color: var(--color-text-secondary);">Nenhum dado para exibir</div>';
        return;
    }
    
    // Formata datas para exibição
    const datasFormatadas = datas.map(data => {
        const d = new Date(data + 'T00:00:00');
        return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    });
    
    try {
        if (chartEvolucaoHoras) {
            chartEvolucaoHoras.destroy();
        }
        
        chartEvolucaoHoras = new Chart(ctx, {
            type: 'line',
            data: {
                labels: datasFormatadas,
                datasets: [{
                    label: 'Horas Trabalhadas',
                    data: valores,
                    borderColor: 'rgb(46, 170, 220)',
                    backgroundColor: 'rgba(46, 170, 220, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: 'rgb(46, 170, 220)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const minutos = context.parsed.y;
                                const horas = Math.floor(minutos / 60);
                                const mins = minutos % 60;
                                return `Horas: ${horas}h ${mins}m`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                const horas = Math.floor(value / 60);
                                const mins = value % 60;
                                return `${horas}h ${mins}m`;
                            }
                        },
                        grid: { color: 'rgba(55, 53, 47, 0.05)' }
                    },
                    x: { grid: { display: false } }
                }
            }
        });
    } catch (error) {
        console.error('Erro ao criar gráfico de evolução:', error);
        ctx.parentElement.innerHTML = '<div class="text-center py-12 text-sm" style="color: rgba(235, 87, 87, 0.8);">Erro ao renderizar gráfico</div>';
    }
}

// Função para atualizar todos os gráficos
function atualizarGraficosHoras(registros) {
    atualizarGraficoDistribuicaoTipo(registros);
    atualizarGraficoEvolucaoHoras(registros);
}

// Função para atualizar estatísticas por projeto
function atualizarEstatisticasProjetos(registros) {
    const container = document.getElementById('estatisticas-projetos');
    if (!container) return;
    
    // Agrupa por projeto/atividade
    const horasPorProjeto = {};
    registros.forEach(registro => {
        if (registro.excluido) return;
        const projeto = registro.nomeAtividade || 'Sem projeto';
        const minutos = converterParaMinutos(registro.total);
        if (!horasPorProjeto[projeto]) {
            horasPorProjeto[projeto] = {
                total: 0,
                registros: 0,
                tipos: {}
            };
        }
        horasPorProjeto[projeto].total += minutos;
        horasPorProjeto[projeto].registros += 1;
        const tipo = registro.tipo || 'Outro';
        horasPorProjeto[projeto].tipos[tipo] = (horasPorProjeto[projeto].tipos[tipo] || 0) + minutos;
    });
    
    // Ordena por total de horas (decrescente)
    const projetosOrdenados = Object.entries(horasPorProjeto)
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 10); // Top 10 projetos
    
    if (projetosOrdenados.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-sm" style="color: var(--color-text-secondary);">
                Nenhum projeto encontrado nos registros.
            </div>
        `;
        return;
    }
    
    // Calcula total geral para porcentagem
    const totalGeral = projetosOrdenados.reduce((sum, [_, data]) => sum + data.total, 0);
    
    container.innerHTML = projetosOrdenados.map(([projeto, data]) => {
        const porcentagem = totalGeral > 0 ? ((data.total / totalGeral) * 100).toFixed(1) : 0;
        const barraWidth = totalGeral > 0 ? (data.total / totalGeral) * 100 : 0;
        
        return `
            <div class="border rounded-lg p-4 hover:shadow-md transition-shadow mb-3" style="border-color: var(--color-border);">
                <div class="flex items-center justify-between mb-2">
                    <div class="flex-1">
                        <h4 class="font-semibold text-sm" style="color: var(--color-text);">${escapeHtml(projeto)}</h4>
                        <p class="text-xs mt-1" style="color: var(--color-text-secondary);">
                            ${data.registros} registro${data.registros !== 1 ? 's' : ''} • ${porcentagem}% do total
                        </p>
                    </div>
                    <div class="text-right">
                        <div class="text-lg font-bold" style="color: var(--color-text);">${formatarMinutos(data.total)}</div>
                        <div class="text-xs" style="color: var(--color-text-secondary);">
                            Média: ${formatarMinutos(Math.round(data.total / data.registros))}
                        </div>
                    </div>
                </div>
                <div class="mt-3">
                    <div class="h-2 bg-gray-200 rounded-full overflow-hidden" style="background: var(--color-bg-secondary);">
                        <div class="h-full rounded-full transition-all" style="background: rgb(46, 170, 220); width: ${barraWidth}%;"></div>
                    </div>
                </div>
                <div class="mt-3 flex flex-wrap gap-2">
                    ${Object.entries(data.tipos).map(([tipo, minutos]) => {
                        const corBadge = obterCorBadgeTipo(tipo);
                        return `
                            <span class="px-2 py-1 text-xs rounded" style="background: ${corBadge.bg}; color: ${corBadge.text};">
                                ${tipo}: ${formatarMinutos(minutos)}
                            </span>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }).join('');
}

// Função para exportar relatório CSV
function exportarRelatorioHorasCSV(registros) {
    if (!registros || registros.length === 0) {
        mostrarModalAviso('Não há registros para exportar.');
        return;
    }
    
    // Headers
    const headers = ['Data', 'Dia da Semana', 'Tipo', 'ID Externo', 'Atividade/Projeto', 'Tarefa/Descrição', 'Hora Início', 'Hora Fim', 'Total'];
    
    // Linhas
    const linhas = registros
        .filter(r => !r.excluido)
        .map(registro => [
            registro.data || '',
            registro.diaSemana || '',
            registro.tipo || '',
            registro.idExterno || '',
            registro.nomeAtividade || '',
            registro.tarefaDescricao || '',
            registro.horaInicio || '',
            registro.horaFim || '',
            registro.total || '00:00'
        ]);
    
    // Cria CSV
    const csvContent = [
        headers.join(','),
        ...linhas.map(linha => linha.map(campo => `"${String(campo).replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    // Download
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_horas_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    mostrarModalSucesso('Relatório CSV exportado com sucesso!');
}

// Função para exportar relatório PDF (usando jsPDF se disponível)
function exportarRelatorioHorasPDF(registros) {
    if (!registros || registros.length === 0) {
        mostrarModalAviso('Não há registros para exportar.');
        return;
    }
    
    // Verifica se jsPDF está disponível
    if (typeof window.jspdf === 'undefined' && typeof window.jsPDF === 'undefined') {
        mostrarModalAviso('Biblioteca jsPDF não está disponível. Exportando como CSV.');
        exportarRelatorioHorasCSV(registros);
        return;
    }
    
    try {
        const { jsPDF } = window.jspdf || window;
        const doc = new jsPDF();
        
        // Título
        doc.setFontSize(18);
        doc.text('Relatório de Horas Trabalhadas', 14, 20);
        
        // Data de geração
        doc.setFontSize(10);
        doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 30);
        
        // Resumo
        let totalAcumulado = 0;
        registros.filter(r => !r.excluido).forEach(r => {
            totalAcumulado += converterParaMinutos(r.total);
        });
        
        doc.setFontSize(12);
        doc.text(`Total de Registros: ${registros.filter(r => !r.excluido).length}`, 14, 40);
        doc.text(`Total de Horas: ${formatarMinutos(totalAcumulado)}`, 14, 46);
        
        // Tabela
        let y = 56;
        doc.setFontSize(9);
        
        // Headers
        const headers = ['Data', 'Tipo', 'Projeto', 'Total'];
        doc.setFont(undefined, 'bold');
        doc.text(headers[0], 14, y);
        doc.text(headers[1], 50, y);
        doc.text(headers[2], 90, y);
        doc.text(headers[3], 160, y);
        
        y += 6;
        doc.setDrawColor(200, 200, 200);
        doc.line(14, y, 200, y);
        y += 4;
        
        // Dados
        doc.setFont(undefined, 'normal');
        registros
            .filter(r => !r.excluido)
            .slice(0, 30) // Limita a 30 registros por página
            .forEach(registro => {
                if (y > 280) {
                    doc.addPage();
                    y = 20;
                }
                
                doc.text(registro.data || '', 14, y);
                doc.text((registro.tipo || '').substring(0, 15), 50, y);
                doc.text((registro.nomeAtividade || '').substring(0, 25), 90, y);
                doc.text(registro.total || '00:00', 160, y);
                y += 6;
            });
        
        // Download
        doc.save(`relatorio_horas_${new Date().toISOString().split('T')[0]}.pdf`);
        mostrarModalSucesso('Relatório PDF gerado com sucesso!');
    } catch (error) {
        console.error('Erro ao gerar PDF:', error);
        mostrarModalErro('Erro ao gerar PDF. Exportando como CSV.');
        exportarRelatorioHorasCSV(registros);
    }
}

// Função para carregar registros do Firestore
async function carregarRegistrosHoras() {
    try {
        if (!currentUser || !currentUser.uid) {
            renderizarRegistrosHoras([]);
            calcularTotaisHoras([]);
            return;
        }
        
        const TIME_ENTRIES_COLLECTION = 'timeEntries';
        
        // Tenta usar firestoreService se disponível
        const firestoreSvc = window.firestoreService;
        let registros = [];
        
        if (firestoreSvc && firestoreSvc.getAll) {
            try {
                // Busca apenas por ownerId - filtra excluídos no cliente
                registros = await firestoreSvc.getAll(TIME_ENTRIES_COLLECTION, [
                    { field: 'ownerId', operator: '==', value: currentUser.uid }
                ]);
                // Filtra excluídos no cliente
                registros = registros.filter(reg => !reg.excluido);
            } catch (error) {
                console.warn('Erro ao usar firestoreService.getAll, tentando método direto:', error);
                // Fallback para método direto
                const q = query(
                    collection(db, TIME_ENTRIES_COLLECTION),
                    where('ownerId', '==', currentUser.uid)
                );
                const snapshot = await getDocs(q);
                registros = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                })).filter(reg => !reg.excluido); // Filtra excluídos no cliente
            }
        } else {
            // Usa Firestore diretamente - busca apenas por ownerId
            // Filtra excluídos no cliente para evitar necessidade de índice composto
            const q = query(
                collection(db, TIME_ENTRIES_COLLECTION),
                where('ownerId', '==', currentUser.uid)
            );
            const snapshot = await getDocs(q);
            registros = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })).filter(reg => !reg.excluido); // Filtra excluídos no cliente
        }
        
        // Ordena por data (mais recente primeiro)
        registros.sort((a, b) => {
            const dataA = new Date(a.data + 'T00:00:00');
            const dataB = new Date(b.data + 'T00:00:00');
            return dataB - dataA;
        });
        
        // Armazena registros globalmente para uso em gráficos e exportação
        window.registrosHorasGlobal = registros;
        registrosHorasFiltrados = registros;
        
        // Aplica filtros padrão (este mês)
        aplicarFiltrosHoras();
        
    } catch (error) {
        console.error('Erro ao carregar registros:', error);
        console.error('Detalhes do erro:', {
            message: error.message,
            code: error.code,
            stack: error.stack
        });
        mostrarModalErro(`Erro ao carregar registros de horas: ${error.message || 'Erro desconhecido'}`);
        // Renderiza lista vazia em caso de erro
        renderizarRegistrosHoras([]);
        calcularTotaisHoras([]);
    }
}

// Funções para editar e excluir
window.editarRegistroHoras = async function(registroId) {
    if (!registroId) {
        console.error('ID do registro não fornecido');
        return;
    }
    await abrirModalRegistroHoras(registroId);
};

window.excluirRegistroHoras = async function(registroId) {
    if (!confirm('Tem certeza que deseja excluir este registro?')) {
        return;
    }
    
    try {
        const TIME_ENTRIES_COLLECTION = 'timeEntries';
        const firestoreSvc = window.firestoreService;
        
        if (firestoreSvc && firestoreSvc.update) {
            await firestoreSvc.update(TIME_ENTRIES_COLLECTION, registroId, { excluido: true });
        } else {
            const { updateDoc: updateDocFn, doc: docFn } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
            await updateDocFn(docFn(db, TIME_ENTRIES_COLLECTION, registroId), { excluido: true });
        }
        
        mostrarModalSucesso('Registro excluído com sucesso!');
        carregarRegistrosHoras();
    } catch (error) {
        console.error('Erro ao excluir registro:', error);
        mostrarModalErro('Erro ao excluir registro.');
    }
};

// Event Listeners para Controle de Horas (adicionar ao DOMContentLoaded existente)
// Variável global para armazenar registros filtrados
let registrosHorasFiltrados = [];

// Função para aplicar filtros de horas
function aplicarFiltrosHoras() {
    const registros = window.registrosHorasGlobal || [];
    if (!registros || registros.length === 0) {
        registrosHorasFiltrados = [];
        renderizarRegistrosHoras([]);
        calcularTotaisHoras([]);
        return;
    }
    
    const filtroData = document.getElementById('filtro-data')?.value || '';
    const filtroTipo = document.getElementById('filtro-tipo')?.value || '';
    const filtroPeriodo = document.getElementById('filtro-periodo')?.value || 'mes';
    
    let registrosFiltrados = [...registros];
    
    // Filtro por data específica
    if (filtroData) {
        registrosFiltrados = registrosFiltrados.filter(r => r.data === filtroData);
    }
    
    // Filtro por tipo
    if (filtroTipo) {
        registrosFiltrados = registrosFiltrados.filter(r => r.tipo === filtroTipo);
    }
    
    // Filtro por período
    if (filtroPeriodo && !filtroData) {
        const hoje = new Date();
        const hojeStr = hoje.toISOString().split('T')[0];
        let dataInicio;
        
        switch (filtroPeriodo) {
            case 'hoje':
                registrosFiltrados = registrosFiltrados.filter(r => r.data === hojeStr);
                break;
            case 'semana':
                dataInicio = new Date(hoje);
                dataInicio.setDate(hoje.getDate() - hoje.getDay());
                registrosFiltrados = registrosFiltrados.filter(r => {
                    const dataRegistro = new Date(r.data + 'T00:00:00');
                    return dataRegistro >= dataInicio;
                });
                break;
            case 'mes':
                dataInicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
                registrosFiltrados = registrosFiltrados.filter(r => {
                    const dataRegistro = new Date(r.data + 'T00:00:00');
                    return dataRegistro >= dataInicio;
                });
                break;
            case 'custom':
                // Para período customizado, precisa de duas datas (implementar depois)
                break;
        }
    }
    
    // Ordena por data (mais recente primeiro)
    registrosFiltrados.sort((a, b) => {
        const dataA = new Date(a.data + 'T00:00:00');
        const dataB = new Date(b.data + 'T00:00:00');
        return dataB - dataA;
    });
    
    registrosHorasFiltrados = registrosFiltrados;
    renderizarRegistrosHoras(registrosFiltrados);
    calcularTotaisHoras(registrosFiltrados);
}

const initControleHoras = () => {
    // Botão novo registro
    const btnNovoRegistro = document.getElementById('btn-novo-registro-horas');
    if (btnNovoRegistro) {
        btnNovoRegistro.addEventListener('click', () => {
            abrirModalRegistroHoras();
        });
    }
    
    // Botão exportar
    const btnExportar = document.getElementById('btn-exportar-horas');
    if (btnExportar) {
        btnExportar.addEventListener('click', () => {
            const registros = registrosHorasFiltrados.length > 0 ? registrosHorasFiltrados : window.registrosHorasGlobal || [];
            if (registros.length === 0) {
                mostrarModalAviso('Não há registros para exportar.');
                return;
            }
            
            // Menu de exportação
            const opcao = confirm('Escolha o formato:\n\nOK = PDF\nCancelar = CSV');
            if (opcao) {
                exportarRelatorioHorasPDF(registros);
            } else {
                exportarRelatorioHorasCSV(registros);
            }
        });
    }
    
    // Botão aplicar filtros
    const btnAplicarFiltros = document.getElementById('btn-aplicar-filtros');
    if (btnAplicarFiltros) {
        btnAplicarFiltros.addEventListener('click', () => {
            aplicarFiltrosHoras();
        });
    }
    
    // Listener para mudança de período no gráfico
    const selectPeriodo = document.getElementById('chart-evolucao-periodo');
    if (selectPeriodo) {
        selectPeriodo.addEventListener('change', () => {
            const registros = window.registrosHorasGlobal || [];
            atualizarGraficoEvolucaoHoras(registros);
        });
    }
    
    // Botão refresh gráfico tipo
    const btnRefreshTipo = document.getElementById('btn-refresh-chart-tipo');
    if (btnRefreshTipo) {
        btnRefreshTipo.addEventListener('click', () => {
            const registros = window.registrosHorasGlobal || [];
            atualizarGraficoDistribuicaoTipo(registros);
        });
    }
    
    // Botão fechar modal
    const btnFecharModal = document.getElementById('btn-fechar-modal-horas');
    if (btnFecharModal) {
        btnFecharModal.addEventListener('click', fecharModalRegistroHoras);
    }
    
    // Botão cancelar
    const btnCancelar = document.getElementById('btn-cancelar-registro-horas');
    if (btnCancelar) {
        btnCancelar.addEventListener('click', fecharModalRegistroHoras);
    }
    
    // Form submit
    const formRegistro = document.getElementById('form-registro-horas');
    if (formRegistro) {
        formRegistro.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const registroId = formRegistro.dataset.registroId || null;
            
            const dados = {
                data: document.getElementById('registro-data').value,
                tipo: document.getElementById('registro-tipo').value,
                idExterno: document.getElementById('registro-id-externo').value || '',
                nomeAtividade: document.getElementById('registro-atividade').value,
                tarefaDescricao: document.getElementById('registro-descricao').value,
                horaInicio: document.getElementById('registro-hora-inicio').value,
                horaFim: document.getElementById('registro-hora-fim').value
            };
            
            await salvarRegistroHoras(dados, registroId);
        });
    }
    
    // Atualizar total quando horas mudarem
    const horaInicio = document.getElementById('registro-hora-inicio');
    const horaFim = document.getElementById('registro-hora-fim');
    
    if (horaInicio) {
        horaInicio.addEventListener('change', atualizarTotalCalculado);
        horaInicio.addEventListener('input', atualizarTotalCalculado);
    }
    
    if (horaFim) {
        horaFim.addEventListener('change', atualizarTotalCalculado);
        horaFim.addEventListener('input', atualizarTotalCalculado);
    }
};

// Expor funções globalmente
window.carregarRegistrosHoras = carregarRegistrosHoras;
window.renderizarRegistrosHoras = renderizarRegistrosHoras;
window.calcularTotaisHoras = calcularTotaisHoras;
window.aplicarFiltrosHoras = aplicarFiltrosHoras;
window.exportarRelatorioHorasCSV = exportarRelatorioHorasCSV;
window.exportarRelatorioHorasPDF = exportarRelatorioHorasPDF;

// Inicializar quando DOM estiver pronto
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initControleHoras);
} else {
    initControleHoras();
}

// =================================================================
// 5. EVENT LISTENERS
// =================================================================

// BLOCO DOMContentLoaded DUPLICADO REMOVIDO
// Este bloco estava duplicando todos os event listeners, causando duplicação de sprints
// Todos os listeners já estão registrados no primeiro bloco DOMContentLoaded (linha ~4526)

// Código duplicado removido - todos os event listeners já estão no primeiro bloco DOMContentLoaded
