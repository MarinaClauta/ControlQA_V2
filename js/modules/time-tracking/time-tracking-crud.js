// =================================================================
// MÓDULO: CRUD DE REGISTROS DE TEMPO GASTO
// =================================================================

/**
 * Adiciona um registro de tempo gasto em uma tarefa
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa (opcional se tarefaNome for fornecido)
 * @param {number} horas - Horas trabalhadas (ex: 2.5 = 2h30min)
 * @param {string} data - Data do registro (ISO date string)
 * @param {string} observacoes - Observações opcionais
 * @param {Object} dependencies - Dependências injetadas
 * @param {string} userStory - Nome da User Story (opcional)
 * @param {string} tarefaNome - Nome da tarefa (opcional)
 * @returns {Promise<void>}
 */
export const adicionarRegistroTempo = async (sprintId, tarefaId, horas, data, observacoes = '', dependencies, userStory = '', tarefaNome = '', horaInicio = '', horaFim = '') => {
    const {
        sprintService,
        currentUser,
        mostrarModalErro,
        mostrarModalAviso,
        showToast
    } = dependencies;

    // Validações
    if (!sprintId) {
        mostrarModalErro('Sprint é obrigatória.');
        return;
    }
    
    if (!tarefaId && !tarefaNome) {
        mostrarModalErro('Tarefa é obrigatória (ID ou nome).');
        return;
    }

    if (!horas || horas <= 0) {
        mostrarModalErro('As horas devem ser maiores que zero.');
        return;
    }

    if (!data) {
        mostrarModalErro('A data é obrigatória.');
        return;
    }

    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso('Você precisa estar autenticado para registrar tempo.', 'Autenticação necessária');
        return;
    }

    try {
        await sprintService.adicionarTempoTarefa(
            sprintId,
            tarefaId || null,
            horas,
            data,
            observacoes || '',
            currentUser.uid,
            userStory || '',
            tarefaNome || '',
            horaInicio || '',
            horaFim || ''
        );
        
        if (showToast) {
            showToast('Tempo registrado com sucesso!', 'success');
        }
    } catch (error) {
        console.error('Erro ao adicionar registro de tempo:', error);
        mostrarModalErro(error.message || 'Não foi possível registrar o tempo. Tente novamente.');
    }
};

/**
 * Edita um registro de tempo gasto existente
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {string} registroId - ID do registro de tempo
 * @param {number} horas - Novas horas trabalhadas
 * @param {string} data - Nova data do registro
 * @param {string} observacoes - Novas observações
 * @param {Object} dependencies - Dependências injetadas
 * @param {string} userStory - Nome da User Story (opcional)
 * @param {string} tarefaNome - Nome da tarefa (opcional)
 * @returns {Promise<void>}
 */
export const editarRegistroTempo = async (sprintId, tarefaId, registroId, horas, data, observacoes = '', dependencies, userStory = '', tarefaNome = '', horaInicio = '', horaFim = '') => {
    const {
        sprintService,
        currentUser,
        mostrarModalErro,
        mostrarModalAviso,
        showToast
    } = dependencies;

    // Validações
    if (!sprintId || !tarefaId || !registroId) {
        mostrarModalErro('IDs de sprint, tarefa e registro são obrigatórios.');
        return;
    }

    if (!horas || horas <= 0) {
        mostrarModalErro('As horas devem ser maiores que zero.');
        return;
    }

    if (!data) {
        mostrarModalErro('A data é obrigatória.');
        return;
    }

    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso('Você precisa estar autenticado para editar registros de tempo.', 'Autenticação necessária');
        return;
    }

    try {
        await sprintService.atualizarTempoTarefa(
            sprintId,
            tarefaId,
            registroId,
            horas,
            data,
            observacoes || '',
            userStory || '',
            tarefaNome || '',
            horaInicio || '',
            horaFim || ''
        );
        
        if (showToast) {
            showToast('Registro de tempo atualizado com sucesso!', 'success');
        }
    } catch (error) {
        console.error('Erro ao editar registro de tempo:', error);
        mostrarModalErro(error.message || 'Não foi possível atualizar o registro de tempo. Tente novamente.');
    }
};

/**
 * Exclui um registro de tempo gasto
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {string} registroId - ID do registro de tempo
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const excluirRegistroTempo = async (sprintId, tarefaId, registroId, dependencies) => {
    const {
        sprintService,
        mostrarModalErro,
        showToast
    } = dependencies;

    if (!sprintId || !tarefaId || !registroId) {
        mostrarModalErro('IDs de sprint, tarefa e registro são obrigatórios.');
        return;
    }

    if (!confirm('Tem certeza que deseja excluir este registro de tempo?')) {
        return;
    }

    try {
        await sprintService.removerTempoTarefa(sprintId, tarefaId, registroId);
        
        if (showToast) {
            showToast('Registro de tempo excluído com sucesso!', 'success');
        }
    } catch (error) {
        console.error('Erro ao excluir registro de tempo:', error);
        mostrarModalErro(error.message || 'Não foi possível excluir o registro de tempo. Tente novamente.');
    }
};

/**
 * Calcula o tempo total gasto em uma tarefa
 * @param {Object} tarefa - Objeto da tarefa
 * @param {Object} dependencies - Dependências injetadas
 * @returns {number} Total de horas
 */
export const calcularTempoTotal = (tarefa, dependencies) => {
    if (!tarefa || !tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) {
        return 0;
    }

    return tarefa.tempoGasto.reduce((total, registro) => {
        return total + (registro.horas || 0);
    }, 0);
};
