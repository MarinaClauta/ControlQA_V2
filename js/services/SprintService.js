// =================================================================
// SERVIÇO DE OPERAÇÕES DE SPRINTS
// =================================================================

import { SPRINT_COLLECTION, LOGS_COLLECTION } from '../config/constants.js';
import { gerarId } from '../utils/helpers.js';

/**
 * Serviço para operações relacionadas a sprints, tarefas e cenários
 */
export class SprintService {
    constructor(appState, firestoreServiceInstance) {
        this.appState = appState;
        this.firestore = firestoreServiceInstance;
    }
    
    /**
     * Adiciona uma nova sprint
     * @param {string} nome - Nome da sprint
     * @param {string} ownerId - ID do usuário proprietário
     * @returns {Promise<string>} ID da sprint criada
     */
    async adicionarSprint(nome, ownerId) {
        if (!nome || !nome.trim()) {
            throw new Error('Nome da sprint é obrigatório');
        }
        
        if (!ownerId) {
            throw new Error('ID do proprietário é obrigatório');
        }
        
        const sprintData = {
            nome: nome.trim(),
            tarefas: [],
            ownerId: ownerId,
            sharedWith: {},
            sharedWithIds: [],
            criadaEm: new Date().toISOString()
        };
        
        const sprintId = await this.firestore.add(SPRINT_COLLECTION, sprintData);
        return sprintId;
    }
    
    /**
     * Exclui uma sprint (soft delete)
     * @param {string} sprintId - ID da sprint
     * @param {string} userId - ID do usuário que está excluindo
     * @returns {Promise<void>}
     */
    async excluirSprint(sprintId, userId) {
        // Tenta buscar do appState primeiro (mais rápido)
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        
        // Se não encontrou no appState, busca diretamente do banco
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        // Verifica se o usuário é o owner
        if (sprint.ownerId !== userId) {
            throw new Error('Apenas o proprietário pode excluir esta Sprint.');
        }
        
        // Soft delete
        await this.firestore.update(SPRINT_COLLECTION, sprintId, {
            excluida: true,
            excluidaEm: new Date().toISOString(),
            excluidaPor: userId
        });
        
        // Cria log da exclusão
        try {
            await this.firestore.createLog('sprint_excluida', {
                sprintId: sprintId,
                sprintNome: sprint.nome || 'Sprint desconhecida',
                usuarioId: userId,
                dados: {
                    totalTarefas: sprint.tarefas ? (Array.isArray(sprint.tarefas) ? sprint.tarefas.length : 0) : 0,
                    totalCenarios: sprint.tarefas && Array.isArray(sprint.tarefas) 
                        ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios && Array.isArray(t.cenarios) ? t.cenarios.length : 0), 0) 
                        : 0
                }
            });
        } catch (logError) {
            console.error("Erro ao criar log de exclusão:", logError);
            // Não bloqueia a exclusão se o log falhar
        }
        
        // Limpa seleção
        if (this.appState && this.appState.selectedSprintId === sprintId) {
            this.appState.selectSprint(null);
        }
    }
    
    /**
     * Restaura uma sprint excluída (reverte soft delete)
     * @param {string} sprintId - ID da sprint
     * @param {string} userId - ID do usuário que está restaurando
     * @returns {Promise<void>}
     */
    async restaurarSprint(sprintId, userId) {
        // Busca a sprint excluída do Firestore para verificar ownerId
        // (pode não estar no appState se estiver excluída)
        const sprintDoc = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        
        if (!sprintDoc) {
            throw new Error('Sprint não encontrada.');
        }
        
        // Verifica se a sprint está realmente excluída
        if (!sprintDoc.excluida) {
            throw new Error('Esta sprint não está excluída.');
        }
        
        // Verifica se o usuário é o owner
        if (sprintDoc.ownerId !== userId) {
            throw new Error('Apenas o proprietário pode restaurar esta Sprint.');
        }
        
        // Restaura a sprint (remove flags de exclusão)
        await this.firestore.update(SPRINT_COLLECTION, sprintId, {
            excluida: false,
            excluidaEm: null,
            excluidaPor: null
        });
        
        // Cria log da restauração
        try {
            await this.firestore.createLog('sprint_restaurada', {
                sprintId: sprintId,
                sprintNome: sprintDoc.nome || 'Sprint desconhecida',
                usuarioId: userId
            });
        } catch (logError) {
            console.error("Erro ao criar log de restauração:", logError);
            // Não bloqueia a restauração se o log falhar
        }
    }
    
    /**
     * Faz deep copy das tarefas para evitar referências compartilhadas
     * Garante que cada tarefa tenha seu próprio array de cenários
     * @param {Array} tarefas - Array de tarefas
     * @returns {Array} Array de tarefas com deep copy
     */
    _deepCopyTarefas(tarefas) {
        if (!Array.isArray(tarefas)) {
            return [];
        }
        return tarefas.map(tarefa => {
            // Cria uma cópia da tarefa
            const tarefaCopia = { ...tarefa };
            // Garante que o array de cenários seja uma cópia independente
            if (Array.isArray(tarefa.cenarios)) {
                tarefaCopia.cenarios = tarefa.cenarios.map(cenario => ({ ...cenario }));
            } else {
                tarefaCopia.cenarios = [];
            }
            return tarefaCopia;
        });
    }

    /**
     * Atualiza as tarefas de uma sprint
     * @param {string} sprintId - ID da sprint
     * @param {Array} tarefas - Array de tarefas atualizado
     * @returns {Promise<void>}
     */
    async atualizarTarefas(sprintId, tarefas) {
        // Sempre busca a versão mais recente do banco para evitar conflitos
        // Isso garante que estamos atualizando com os dados mais atuais
        const sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        // Faz deep copy das tarefas para evitar referências compartilhadas
        const tarefasCopiadas = this._deepCopyTarefas(tarefas);
        
        // Atualiza apenas o campo tarefas, preservando outros campos da sprint
        await this.firestore.update(SPRINT_COLLECTION, sprintId, {
            tarefas: tarefasCopiadas
        });
    }
    
    /**
     * Adiciona uma tarefa a uma sprint
     * @param {string} sprintId - ID da sprint
     * @param {string} titulo - Título da tarefa
     * @returns {Promise<void>}
     */
    async adicionarTarefa(sprintId, titulo) {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        const novaTarefa = {
            id: gerarId('T'),
            titulo: titulo.trim(),
            cenarios: [], // Array vazio novo para cada tarefa
            criadaEm: new Date().toISOString()
        };
        
        // Cria uma cópia do array de tarefas para evitar mutação acidental
        // Faz deep copy para garantir que cada tarefa tenha seu próprio array de cenários
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []);
        tarefas.push(novaTarefa);
        
        await this.atualizarTarefas(sprintId, tarefas);
    }
    
    /**
     * Exclui uma tarefa de uma sprint
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @returns {Promise<void>}
     */
    async excluirTarefa(sprintId, tarefaId) {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        // Faz deep copy antes de filtrar para garantir cópias independentes
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []).filter(t => t.id !== tarefaId);
        await this.atualizarTarefas(sprintId, tarefas);
    }
    
    /**
     * Coleta todos os IDs de cenários de todas as sprints (global)
     * @returns {Promise<Array<string>>} Array com todos os IDs de cenários existentes
     */
    async coletarTodosIdsCenarios() {
        const idsExistentes = [];
        
        // Primeiro tenta usar appState (mais rápido, já está em memória)
        if (this.appState && this.appState.sprints && Array.isArray(this.appState.sprints)) {
            this.appState.sprints.forEach(sprint => {
                if (!sprint || !sprint.tarefas) return;
                sprint.tarefas.forEach(tarefa => {
                    if (!tarefa || !tarefa.cenarios) return;
                    tarefa.cenarios.forEach(cenario => {
                        if (cenario && cenario.id && typeof cenario.id === 'string') {
                            idsExistentes.push(cenario.id);
                        }
                    });
                });
            });
            return idsExistentes;
        }
        
        // Fallback: busca todas as sprints do banco
        try {
            const todasSprints = await this.firestore.getAll(SPRINT_COLLECTION, []);
            if (todasSprints && Array.isArray(todasSprints)) {
                todasSprints.forEach(sprint => {
                    if (!sprint || !sprint.tarefas) return;
                    sprint.tarefas.forEach(tarefa => {
                        if (!tarefa || !tarefa.cenarios) return;
                        tarefa.cenarios.forEach(cenario => {
                            if (cenario && cenario.id && typeof cenario.id === 'string') {
                                idsExistentes.push(cenario.id);
                            }
                        });
                    });
                });
            }
        } catch (error) {
            console.warn('Erro ao buscar todas as sprints para coletar IDs de cenários:', error);
            // Continua mesmo com erro, usando apenas os IDs já coletados do appState
        }
        
        return idsExistentes;
    }
    
    /**
     * Adiciona um cenário a uma tarefa
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {Object} cenarioData - Dados do cenário
     * @returns {Promise<void>}
     */
    async adicionarCenario(sprintId, tarefaId, cenarioData) {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        const tarefa = (sprint.tarefas || []).find(t => t.id === tarefaId);
        if (!tarefa) {
            throw new Error('Tarefa não encontrada');
        }
        
        // Coleta IDs existentes de TODAS as sprints para garantir unicidade global
        const idsExistentes = await this.coletarTodosIdsCenarios();
        
        // Gera ID obrigatoriamente - formato CT-XXXXXX (sequencial global), verificando IDs existentes
        const cenarioId = gerarId('CT', idsExistentes);
        
        // Remove id do cenarioData se existir (para garantir que o ID gerado seja usado)
        const { id, ...dadosSemId } = cenarioData;
        
        const novoCenario = {
            ...dadosSemId,
            id: cenarioId, // ID gerado sempre tem prioridade
            criadoEm: new Date().toISOString()
        };
        
        // Valida que o ID foi gerado corretamente
        if (!novoCenario.id || !novoCenario.id.startsWith('CT-')) {
            throw new Error('Erro ao gerar ID do cenário. O ID é obrigatório.');
        }
        
        // Cria uma cópia do array de cenários para evitar mutação acidental
        const cenarios = [...(tarefa.cenarios || [])];
        cenarios.push(novoCenario);
        
        // Faz deep copy de todas as tarefas antes de atualizar
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []).map(t => 
            t.id === tarefaId ? { ...t, cenarios } : t
        );
        
        await this.atualizarTarefas(sprintId, tarefas);
    }
    
    /**
     * Atualiza um cenário
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {string} cenarioId - ID do cenário
     * @param {Object} cenarioData - Dados atualizados do cenário
     * @param {string|null} currentUserId - ID do usuário atual (para preservar ownerId se necessário)
     * @returns {Promise<void>}
     */
    async atualizarCenario(sprintId, tarefaId, cenarioId, cenarioData, currentUserId = null) {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        const tarefa = (sprint.tarefas || []).find(t => t.id === tarefaId);
        if (!tarefa) {
            throw new Error('Tarefa não encontrada');
        }
        
        // Valida que o cenarioId foi fornecido
        if (!cenarioId || !cenarioId.trim()) {
            throw new Error('ID do cenário é obrigatório para atualização.');
        }
        
        // Cria uma cópia do array de cenários antes de modificar
        const cenarios = (tarefa.cenarios || []).map(c => {
            if (c.id !== cenarioId) return { ...c }; // Cria cópia do cenário não modificado
            // Preserva ownerId, sharedWith e sharedWithIds se existirem
            const cenarioExistente = c;
            // Remove id do cenarioData para garantir que o ID original seja preservado
            const { id, ...dadosSemId } = cenarioData;
            const cenarioAtualizado = {
                ...dadosSemId,
                id: cenarioId, // Preserva o ID original
                ownerId: cenarioExistente.ownerId || currentUserId || null,
                sharedWith: cenarioExistente.sharedWith || {},
                sharedWithIds: cenarioExistente.sharedWithIds || [],
                criadoEm: cenarioExistente.criadoEm || new Date().toISOString(), // Preserva data de criação
                atualizadoEm: new Date().toISOString() // Atualiza data de atualização
            };
            
            // Rastreia mudanças e adiciona ao histórico
            const entradaHistorico = this._rastrearMudancasCenario(cenarioExistente, cenarioAtualizado, currentUserId);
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
        
        // Faz deep copy de todas as tarefas antes de atualizar
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []).map(t => 
            t.id === tarefaId ? { ...t, cenarios } : t
        );
        
        await this.atualizarTarefas(sprintId, tarefas);
    }
    
    /**
     * Salva ou atualiza um cenário (adiciona se não tiver ID, atualiza se tiver)
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {Object} dadosCenario - Dados do cenário (com ou sem ID)
     * @param {string|null} currentUserId - ID do usuário atual
     * @returns {Promise<void>}
     */
    async salvarCenario(sprintId, tarefaId, dadosCenario, currentUserId = null) {
        // Normaliza ID: remove null, undefined ou string vazia
        const cenarioId = dadosCenario.id && typeof dadosCenario.id === 'string' 
            ? dadosCenario.id.trim() 
            : dadosCenario.id;
        const temIdValido = cenarioId && 
                           typeof cenarioId === 'string' && 
                           cenarioId !== 'null' && 
                           cenarioId !== '' &&
                           cenarioId.startsWith('CT-');
        
        if (temIdValido) {
            // Atualiza cenário existente
            await this.atualizarCenario(sprintId, tarefaId, cenarioId, dadosCenario, currentUserId);
        } else {
            // Adiciona novo cenário - ID será gerado automaticamente no formato CT-YYYYMMDD-XXX
            // Remove id null/undefined/vazio dos dados para garantir que será gerado
            const { id, ...dadosSemId } = dadosCenario;
            const novoCenario = {
                ...dadosSemId,
                ownerId: currentUserId || null,
                sharedWith: {},
                sharedWithIds: []
            };
            await this.adicionarCenario(sprintId, tarefaId, novoCenario);
        }
    }
    
    /**
     * Exclui um cenário
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {string} cenarioId - ID do cenário
     * @returns {Promise<void>}
     */
    async excluirCenario(sprintId, tarefaId, cenarioId) {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        const tarefa = (sprint.tarefas || []).find(t => t.id === tarefaId);
        if (!tarefa) {
            throw new Error('Tarefa não encontrada');
        }
        
        // Cria uma cópia do array de cenários antes de filtrar
        const cenarios = [...(tarefa.cenarios || [])].filter(c => c.id !== cenarioId);
        
        // Faz deep copy de todas as tarefas antes de atualizar
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []).map(t => 
            t.id === tarefaId ? { ...t, cenarios } : t
        );
        
        await this.atualizarTarefas(sprintId, tarefas);
    }
    
    /**
     * Reordena cenários de uma tarefa e atualiza IDs baseado na nova ordem
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {Array<Object>} cenariosOrdenados - Array de cenários já ordenados e com IDs atualizados
     * @returns {Promise<void>}
     */
    async reordenarCenarios(sprintId, tarefaId, cenariosOrdenados) {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        const tarefa = (sprint.tarefas || []).find(t => t.id === tarefaId);
        if (!tarefa) {
            throw new Error('Tarefa não encontrada');
        }
        
        // Valida que o número de cenários não mudou
        if (cenariosOrdenados.length !== (tarefa.cenarios || []).length) {
            throw new Error('Número de cenários não corresponde ao esperado');
        }
        
        // Valida que todos os IDs são únicos
        const ids = cenariosOrdenados.map(c => c.id);
        const idsUnicos = new Set(ids);
        if (ids.length !== idsUnicos.size) {
            throw new Error('IDs duplicados encontrados após reordenação');
        }
        
        // Faz deep copy de todas as tarefas antes de atualizar
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []).map(t => 
            t.id === tarefaId ? { ...t, cenarios: [...cenariosOrdenados] } : t
        );
        
        await this.atualizarTarefas(sprintId, tarefas);
    }
    
    /**
     * Rastreia mudanças entre dois cenários e retorna entrada de histórico
     * @private
     * @param {Object} cenarioAntigo - Cenário antes da atualização
     * @param {Object} cenarioNovo - Cenário após a atualização
     * @param {string|null} userId - ID do usuário que fez a alteração
     * @returns {Object|null} Entrada de histórico ou null se não houver mudanças
     */
    _rastrearMudancasCenario(cenarioAntigo, cenarioNovo, userId) {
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
        
        // Verifica mudanças em evidências (compara arrays)
        const evidenciasAntigas = Array.isArray(cenarioAntigo.evidencias) ? cenarioAntigo.evidencias : 
                                  (cenarioAntigo.evidencia ? (Array.isArray(cenarioAntigo.evidencia) ? cenarioAntigo.evidencia : []) : []);
        const evidenciasNovas = Array.isArray(cenarioNovo.evidencias) ? cenarioNovo.evidencias : 
                                (cenarioNovo.evidencia ? (Array.isArray(cenarioNovo.evidencia) ? cenarioNovo.evidencia : []) : []);
        
        if (JSON.stringify(evidenciasAntigas) !== JSON.stringify(evidenciasNovas)) {
            mudancas.push({
                campo: 'evidencias',
                valorAntigo: `${evidenciasAntigas.length} evidência(s)`,
                valorNovo: `${evidenciasNovas.length} evidência(s)`,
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
    }
    
    /**
     * Adiciona um registro de tempo gasto em uma tarefa
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa (opcional se tarefaNome for fornecido)
     * @param {number} horas - Horas trabalhadas (ex: 2.5 = 2h30min)
     * @param {string} data - Data do registro (ISO date string)
     * @param {string} observacoes - Observações opcionais
     * @param {string} usuarioId - ID do usuário que registrou
     * @param {string} userStory - Nome da User Story (opcional)
     * @param {string} tarefaNome - Nome da tarefa (opcional, usado se tarefaId não for fornecido)
     * @returns {Promise<void>}
     */
    async adicionarTempoTarefa(sprintId, tarefaId, horas, data, observacoes = '', usuarioId, userStory = '', tarefaNome = '', horaInicio = '', horaFim = '') {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        // Se não tiver tarefaId mas tiver tarefaNome, busca ou cria a tarefa
        let tarefa = null;
        if (tarefaId) {
            tarefa = (sprint.tarefas || []).find(t => t.id === tarefaId);
        }
        
        // Se não encontrou por ID e tem nome, busca por nome
        if (!tarefa && tarefaNome) {
            tarefa = (sprint.tarefas || []).find(t => t.titulo === tarefaNome);
        }
        
        // Se ainda não encontrou e tem nome, cria uma nova tarefa
        if (!tarefa && tarefaNome) {
            const novaTarefa = {
                id: gerarId('T'),
                titulo: tarefaNome,
                descricao: '',
                status: 'pendente',
                tempoGasto: [],
                tempoTotal: 0,
                cenarios: [],
                criadoEm: new Date().toISOString()
            };
            
            const tarefas = this._deepCopyTarefas(sprint.tarefas || []);
            tarefas.push(novaTarefa);
            await this.atualizarTarefas(sprintId, tarefas);
            tarefa = novaTarefa;
            tarefaId = novaTarefa.id;
        }
        
        if (!tarefa) {
            throw new Error('Tarefa não encontrada e não foi possível criar uma nova');
        }
        
        // Inicializa array de tempoGasto se não existir
        if (!tarefa.tempoGasto) {
            tarefa.tempoGasto = [];
        }
        
        // Cria novo registro de tempo
        const novoRegistro = {
            id: gerarId('TG'), // TG = Time Gasto
            horas: horas,
            data: data,
            observacoes: observacoes || '',
            usuarioId: usuarioId || null,
            userStory: userStory || '',
            tarefaNome: tarefaNome || tarefa.titulo || '',
            horaInicio: horaInicio || '',
            horaFim: horaFim || '',
            criadoEm: new Date().toISOString()
        };
        
        // Adiciona registro ao array
        tarefa.tempoGasto.push(novoRegistro);
        
        // Calcula tempo total
        tarefa.tempoTotal = tarefa.tempoGasto.reduce((total, r) => total + (r.horas || 0), 0);
        
        // Atualiza tarefas da sprint
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []);
        const tarefaIndex = tarefas.findIndex(t => t.id === tarefaId);
        if (tarefaIndex !== -1) {
            tarefas[tarefaIndex] = tarefa;
        }
        
        await this.atualizarTarefas(sprintId, tarefas);
    }
    
    /**
     * Atualiza um registro de tempo gasto existente
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {string} registroId - ID do registro de tempo
     * @param {number} horas - Novas horas trabalhadas
     * @param {string} data - Nova data do registro
     * @param {string} observacoes - Novas observações
     * @param {string} userStory - Nome da User Story (opcional)
     * @param {string} tarefaNome - Nome da tarefa (opcional)
     * @returns {Promise<void>}
     */
    async atualizarTempoTarefa(sprintId, tarefaId, registroId, horas, data, observacoes = '', userStory = '', tarefaNome = '', horaInicio = '', horaFim = '') {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        const tarefa = (sprint.tarefas || []).find(t => t.id === tarefaId);
        if (!tarefa) {
            throw new Error('Tarefa não encontrada');
        }
        
        if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) {
            throw new Error('Registro de tempo não encontrado');
        }
        
        // Atualiza registro
        const registroIndex = tarefa.tempoGasto.findIndex(r => r.id === registroId);
        if (registroIndex === -1) {
            throw new Error('Registro de tempo não encontrado');
        }
        
        tarefa.tempoGasto[registroIndex] = {
            ...tarefa.tempoGasto[registroIndex],
            horas: horas,
            data: data,
            observacoes: observacoes || '',
            userStory: userStory || tarefa.tempoGasto[registroIndex].userStory || '',
            tarefaNome: tarefaNome || tarefa.tempoGasto[registroIndex].tarefaNome || tarefa.titulo || '',
            horaInicio: horaInicio || tarefa.tempoGasto[registroIndex].horaInicio || '',
            horaFim: horaFim || tarefa.tempoGasto[registroIndex].horaFim || ''
        };
        
        // Recalcula tempo total
        tarefa.tempoTotal = tarefa.tempoGasto.reduce((total, r) => total + (r.horas || 0), 0);
        
        // Atualiza tarefas da sprint
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []);
        const tarefaIndex = tarefas.findIndex(t => t.id === tarefaId);
        if (tarefaIndex !== -1) {
            tarefas[tarefaIndex] = tarefa;
        }
        
        await this.atualizarTarefas(sprintId, tarefas);
    }
    
    /**
     * Remove um registro de tempo gasto
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {string} registroId - ID do registro de tempo
     * @returns {Promise<void>}
     */
    async removerTempoTarefa(sprintId, tarefaId, registroId) {
        // Tenta buscar do appState primeiro, senão busca do banco
        let sprint = this.appState ? this.appState.getSprint(sprintId) : null;
        if (!sprint) {
            sprint = await this.firestore.get(SPRINT_COLLECTION, sprintId);
        }
        
        if (!sprint) {
            throw new Error('Sprint não encontrada');
        }
        
        const tarefa = (sprint.tarefas || []).find(t => t.id === tarefaId);
        if (!tarefa) {
            throw new Error('Tarefa não encontrada');
        }
        
        if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) {
            throw new Error('Registro de tempo não encontrado');
        }
        
        // Remove registro
        tarefa.tempoGasto = tarefa.tempoGasto.filter(r => r.id !== registroId);
        
        // Recalcula tempo total
        tarefa.tempoTotal = tarefa.tempoGasto.reduce((total, r) => total + (r.horas || 0), 0);
        
        // Atualiza tarefas da sprint
        const tarefas = this._deepCopyTarefas(sprint.tarefas || []);
        const tarefaIndex = tarefas.findIndex(t => t.id === tarefaId);
        if (tarefaIndex !== -1) {
            tarefas[tarefaIndex] = tarefa;
        }
        
        await this.atualizarTarefas(sprintId, tarefas);
    }
}

// Exporta uma instância singleton (será inicializada no main.js)
export let sprintService = null;

/**
 * Inicializa o serviço de sprints
 * @param {AppState} appState - Instância do AppState
 * @param {FirestoreService} firestoreService - Instância do FirestoreService
 */
export function initSprintService(appStateInstance, firestoreServiceInstance) {
    sprintService = new SprintService(appStateInstance, firestoreServiceInstance);
    return sprintService;
}

