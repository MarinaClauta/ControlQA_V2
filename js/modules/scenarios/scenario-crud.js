// =================================================================
// MÓDULO: CRUD DE CENÁRIOS
// =================================================================

/**
 * Salva ou edita um Cenário dentro da Tarefa da Sprint
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {Object} dadosCenario - Dados do cenário
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const salvarCenario = async (sprintId, tarefaId, dadosCenario, dependencies) => {
    const {
        getSprint,
        getTarefa,
        sprintService,
        currentUser,
        ehOwnerRecurso,
        podeEditarRecurso,
        ehApenasVisualizadorTarefa,
        gerarId,
        normalizarEvidencias,
        atualizarTarefasDaSprint,
        appState,
        estado,
        mostrarModalAviso,
        mostrarModalErro,
        debugLog
    } = dependencies;

    debugLog?.('salvarCenario chamado:', { sprintId, tarefaId, cenarioId: dadosCenario.id, titulo: dadosCenario.titulo });
    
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
    
    debugLog?.('Tarefa encontrada:', { id: tarefa.id, titulo: tarefa.titulo, cenariosCount: (tarefa.cenarios || []).length });
    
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
    
    // Fallback para implementação legada (mantido para compatibilidade)
    // Nota: Esta implementação é complexa e será mantida no script.js original
    // até que seja totalmente migrada para o SprintService
    throw new Error('Implementação legada de salvarCenario deve ser mantida no script.js até migração completa');
};

/**
 * Exclui um Cenário de uma Tarefa
 * @param {string} cenarioId - ID do cenário
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const excluirCenario = async (cenarioId, dependencies) => {
    const {
        sprintSelecionadaId,
        tarefaSelecionadaId,
        getCenario,
        sprintService,
        atualizarUIOtimista,
        renderizarCenarios,
        mostrarModalAviso,
        mostrarModalErro
    } = dependencies;

    const cenario = getCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
    if (!cenario) return;

    if (!confirm(`Tem certeza que deseja EXCLUIR o Cenário "${cenario.titulo}"?`)) {
        return;
    }
    
    // Atualização otimista da UI (antes da chamada ao servidor)
    atualizarUIOtimista('cenario', cenarioId, 'excluir', { 
        sprintId: sprintSelecionadaId, 
        tarefaId: tarefaSelecionadaId 
    });
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.excluirCenario) {
        try {
            await sprintService.excluirCenario(sprintSelecionadaId, tarefaSelecionadaId, cenarioId);
            // A UI já foi atualizada otimisticamente, o onSnapshot sincronizará quando o Firestore atualizar
        } catch (e) {
            console.error("Erro ao excluir Cenário:", e);
            mostrarModalErro("Não foi possível excluir o Cenário. Verifique a console.");
            // Em caso de erro, força re-renderização para reverter estado otimista
            if (renderizarCenarios) renderizarCenarios();
        }
        return;
    }
    
    // Fallback para implementação legada
    throw new Error('Implementação legada de excluirCenario deve ser mantida no script.js até migração completa');
};

