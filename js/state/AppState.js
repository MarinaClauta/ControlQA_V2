// =================================================================
// GERENCIAMENTO DE ESTADO DA APLICAÇÃO
// =================================================================

/**
 * Classe para gerenciar o estado global da aplicação
 */
export class AppState {
    constructor() {
        this.sprints = []; // Array de Sprints sincronizado com o Firestore
        this.selectedSprintId = null;
        this.selectedTarefaId = null;
        this.currentUser = null;
        this.currentUserProfile = null; // { uid, displayName, email, teamId, roles[] }
        this.currentTheme = 'light'; // Tema atual: 'light' ou 'dark'
        this.chartStatus = null;
        this.cenarioFormInitialState = null; // Estado inicial do formulário de cenário para detectar mudanças
        this.chartSprints = null;
        this.releaseEditor = null; // Instância do Toast UI Editor
        this.tiptapEditor = null; // Instância do editor TipTap
        this.tiptapDocumentId = null; // ID do documento sendo editado no TipTap
        this.tiptapDocumentsList = []; // Lista de documentos TipTap do usuário
        this.unsubscribeTipTapDocuments = null; // Unsubscribe listener da biblioteca
        this.tiptapFoldersList = []; // Lista de pastas TipTap do usuário
        this.unsubscribeTipTapFolders = null; // Unsubscribe listener de pastas
        this.pastaAtualId = null; // ID da pasta atual sendo visualizada (null = raiz)
        this.unsubscribeSprints = null; // Guarda a função de unsubscribe do Firestore
        this.keepAliveInterval = null; // Interval para manter sessão ativa
    }

    /**
     * Busca uma sprint por ID
     * @param {string} id - ID da sprint
     * @returns {object|null} Sprint encontrada ou null
     */
    getSprint(id) {
        return this.sprints.find(s => s.id === id) || null;
    }

    /**
     * Busca uma tarefa por ID dentro de uma sprint
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @returns {object|null} Tarefa encontrada ou null
     */
    getTarefa(sprintId, tarefaId) {
        const sprint = this.getSprint(sprintId);
        return sprint ? (sprint.tarefas || []).find(t => t.id === tarefaId) || null : null;
    }

    /**
     * Busca um cenário por ID dentro de uma tarefa
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {string} cenarioId - ID do cenário
     * @returns {object|null} Cenário encontrado ou null
     */
    getCenario(sprintId, tarefaId, cenarioId) {
        const tarefa = this.getTarefa(sprintId, tarefaId);
        return tarefa ? (tarefa.cenarios || []).find(c => c.id === cenarioId) || null : null;
    }

    /**
     * Atualiza o estado das sprints
     * @param {Array} sprints - Array de sprints
     */
    setSprints(sprints) {
        this.sprints = sprints;
    }

    /**
     * Seleciona uma sprint
     * @param {string|null} sprintId - ID da sprint ou null para desselecionar
     */
    selectSprint(sprintId) {
        this.selectedSprintId = sprintId;
        // Se a sprint selecionada não existe mais, desseleciona também a tarefa
        if (sprintId && !this.getSprint(sprintId)) {
            this.selectedTarefaId = null;
        }
    }

    /**
     * Seleciona uma tarefa
     * @param {string|null} tarefaId - ID da tarefa ou null para desselecionar
     */
    selectTarefa(tarefaId) {
        this.selectedTarefaId = tarefaId;
        // Se a tarefa selecionada não existe mais, desseleciona
        if (tarefaId && this.selectedSprintId && !this.getTarefa(this.selectedSprintId, tarefaId)) {
            this.selectedTarefaId = null;
        }
    }

    /**
     * Define o usuário atual
     * @param {object|null} user - Objeto do usuário do Firebase Auth ou null
     */
    setCurrentUser(user) {
        this.currentUser = user;
    }

    /**
     * Define o perfil do usuário atual
     * @param {object|null} profile - Perfil do usuário do Firestore ou null
     */
    setCurrentUserProfile(profile) {
        this.currentUserProfile = profile;
    }

    /**
     * Limpa o estado quando o usuário faz logout
     */
    clearOnLogout() {
        this.sprints = [];
        this.selectedSprintId = null;
        this.selectedTarefaId = null;
        this.currentUser = null;
        this.currentUserProfile = null;
        // Mantém currentTheme ao fazer logout (preferência do usuário)
        // this.currentTheme = 'light'; // Não limpa tema ao fazer logout
        this.chartStatus = null;
        this.chartSprints = null;
        
        // Limpa listeners
        if (this.unsubscribeSprints) {
            try {
                this.unsubscribeSprints();
            } catch (e) {
                // Ignora erros ao fazer unsubscribe
            }
            this.unsubscribeSprints = null;
        }
        
        if (this.keepAliveInterval) {
            clearInterval(this.keepAliveInterval);
            this.keepAliveInterval = null;
        }
    }
    
    /**
     * Limpa o estado (alias para clearOnLogout para compatibilidade)
     */
    clear() {
        this.clearOnLogout();
    }
    
    /**
     * Atualiza múltiplas propriedades do estado de uma vez
     * @param {Object} updates - Objeto com as propriedades a atualizar
     */
    update(updates) {
        Object.assign(this, updates);
    }
}

// Instância singleton do estado
export const appState = new AppState();
