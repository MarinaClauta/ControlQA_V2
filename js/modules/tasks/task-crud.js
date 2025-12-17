// =================================================================
// MÓDULO: CRUD DE TAREFAS
// =================================================================

/**
 * Adiciona uma nova Tarefa ao array de tarefas da Sprint
 * @param {string} sprintId - ID da sprint
 * @param {string} titulo - Título da tarefa
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const adicionarTarefa = async (sprintId, titulo, dependencies) => {
    const {
        getSprint,
        sprintService,
        currentUser,
        podeEditarRecurso,
        gerarId,
        atualizarTarefasDaSprint,
        mostrarModalAviso,
        mostrarModalErro
    } = dependencies;

    const sprint = getSprint(sprintId);
    if (!sprint) return;
    
    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso("Você precisa estar autenticado para criar uma Tarefa.", "Autenticação necessária");
        return;
    }
    
    // Verifica se o usuário pode editar a sprint
    if (!podeEditarRecurso(sprint)) {
        mostrarModalAviso('Você não tem permissão para adicionar tarefas nesta Sprint.', 'Permissão negada');
        return;
    }

    // Usa sprintService se disponível
    if (sprintService && sprintService.adicionarTarefa) {
        try {
            await sprintService.adicionarTarefa(sprintId, titulo);
            // onSnapshot cuidará da atualização da UI
        } catch (e) {
            console.error("Erro ao adicionar Tarefa:", e);
            mostrarModalErro("Não foi possível adicionar a Tarefa. Verifique a console.");
        }
        return;
    }
    
    // Fallback para implementação legada
    try {
        const novaTarefa = { 
            id: gerarId('T'), 
            titulo: titulo.trim(), 
            cenarios: [],
            ownerId: currentUser.uid,
            sharedWith: {},
            sharedWithIds: []
        };

        const tarefasAtualizadas = [...sprint.tarefas, novaTarefa];
        await atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
    } catch (e) {
        console.error("Erro ao adicionar Tarefa:", e);
        mostrarModalErro("Não foi possível adicionar a Tarefa. Verifique a console.");
    }
};

/**
 * Remove uma Tarefa do array de tarefas da Sprint
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const excluirTarefa = async (sprintId, tarefaId, dependencies) => {
    const {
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
    } = dependencies;

    debugLog?.('excluirTarefa chamado com sprintId:', sprintId, 'tarefaId:', tarefaId);
    
    // Validação: garante que ambos os IDs estão presentes
    if (!sprintId || !tarefaId) {
        console.error('excluirTarefa: sprintId ou tarefaId não fornecido');
        mostrarModalErro('Erro: IDs de sprint ou tarefa não fornecidos.');
        return;
    }
    
    const sprint = getSprint(sprintId);
    if (!sprint) {
        console.error('excluirTarefa: Sprint não encontrada com ID:', sprintId);
        mostrarModalErro('Sprint não encontrada.');
        return;
    }
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa) {
        console.error('excluirTarefa: Tarefa não encontrada com ID:', tarefaId);
        mostrarModalErro('Tarefa não encontrada.');
        return;
    }
    
    debugLog?.('excluirTarefa: Excluindo tarefa:', tarefa.titulo, 'da sprint:', sprint.nome);
    
    // Verifica se é apenas visualizador da tarefa (bloqueia exclusão)
    const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
    if (apenasVisualizadorTarefa) {
        mostrarModalAviso('Você não tem permissão para excluir esta Tarefa. Você é apenas visualizador.', 'Permissão negada');
        return;
    }
    
    // Verifica permissões: owner da sprint OU owner da tarefa OU editor da sprint OU editor da tarefa
    const podeExcluir = ehOwnerRecurso(sprint) || 
                        (tarefa.ownerId === currentUser?.uid) || 
                        podeEditarRecurso(sprint) ||
                        (tarefa.sharedWith && tarefa.sharedWith[currentUser?.uid] === 'editor');
    
    if (!podeExcluir) {
        mostrarModalAviso('Você não tem permissão para excluir esta Tarefa.', 'Permissão negada');
        return;
    }

    const cenariosCount = Array.isArray(tarefa.cenarios) ? tarefa.cenarios.length : 0;
    if (!confirm(`Tem certeza que deseja EXCLUIR a Tarefa "${tarefa.titulo}" e seus ${cenariosCount} Cenários?`)) {
        return;
    }
    
    // Atualização otimista da UI (antes da chamada ao servidor)
    atualizarUIOtimista('tarefa', tarefaId, 'excluir', { sprintId });
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.excluirTarefa) {
        try {
            await sprintService.excluirTarefa(sprintId, tarefaId);
            // A UI já foi atualizada otimisticamente, o onSnapshot sincronizará quando o Firestore atualizar
        } catch (e) {
            console.error("Erro ao excluir Tarefa:", e);
            mostrarModalErro("Não foi possível excluir a Tarefa. Verifique a console.");
            // Em caso de erro, força re-renderização para reverter estado otimista
            if (renderizarTarefas) renderizarTarefas();
            if (renderizarCenarios) renderizarCenarios();
        }
        return;
    }
    
    // Fallback para implementação legada
    try {
        const tarefasAtualizadas = sprint.tarefas.filter(t => t.id !== tarefaId);
        await atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
        // A UI já foi atualizada otimisticamente
    } catch (e) {
        console.error("Erro ao excluir Tarefa:", e);
        mostrarModalErro("Não foi possível excluir a Tarefa. Verifique a console.");
        // Em caso de erro, força re-renderização para reverter estado otimista
        if (renderizarTarefas) renderizarTarefas();
        if (renderizarCenarios) renderizarCenarios();
    }
};

/**
 * Atualiza o título de uma Tarefa
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {string} novoTitulo - Novo título da tarefa
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 * @throws {Error} Se sprint/tarefa não encontrada, sem permissão, ou erro ao salvar
 */
export const atualizarTituloTarefa = async (sprintId, tarefaId, novoTitulo, dependencies) => {
    const {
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
    } = dependencies;

    // Validação de parâmetros
    if (!sprintId || !tarefaId) {
        throw new Error('Sprint ID e Tarefa ID são obrigatórios.');
    }
    
    // IMPORTANTE: Busca a sprint atualizada diretamente do banco para garantir dados atualizados
    // Isso evita problemas de sincronização onde o appState pode estar desatualizado
    // Usa esta referência consistentemente em todo o código
    let sprint = null;
    if (firestoreService && SPRINT_COLLECTION) {
        try {
            sprint = await firestoreService.get(SPRINT_COLLECTION, sprintId);
        } catch (error) {
            console.warn('Erro ao buscar sprint do banco, tentando appState:', error);
            // Fallback para appState se houver erro ao buscar do banco
            sprint = getSprint(sprintId);
        }
    } else {
        // Fallback para appState se firestoreService não estiver disponível
        sprint = getSprint(sprintId);
    }
    
    if (!sprint) {
        throw new Error('Sprint não encontrada.');
    }
    
    // Busca a tarefa da sprint atualizada
    const tarefa = (sprint.tarefas || []).find(t => t.id === tarefaId);
    if (!tarefa) {
        throw new Error('Tarefa não encontrada.');
    }
    
    // Valida título (já validado no frontend, mas valida novamente por segurança)
    const tituloTrimmed = novoTitulo?.trim();
    if (!tituloTrimmed) {
        throw new Error('O título da tarefa não pode estar vazio.');
    }
    
    // Verifica se é apenas visualizador da tarefa (bloqueia edição)
    const apenasVisualizadorTarefa = ehApenasVisualizadorTarefa(tarefa, sprint);
    if (apenasVisualizadorTarefa) {
        throw new Error('Você não tem permissão para editar esta Tarefa. Você é apenas visualizador.');
    }
    
    // Verifica permissões: owner da sprint OU owner da tarefa OU editor da sprint OU editor da tarefa
    const podeEditar = ehOwnerRecurso(sprint) || 
                      (tarefa.ownerId === currentUser?.uid) || 
                      podeEditarRecurso(sprint) ||
                      (tarefa.sharedWith && tarefa.sharedWith[currentUser?.uid] === 'editor');
    
    if (!podeEditar) {
        throw new Error('Você não tem permissão para editar esta Tarefa.');
    }
    
    // Verifica se o título realmente mudou (otimização)
    if (tarefa.titulo === tituloTrimmed) {
        // Título não mudou, não precisa salvar
        return;
    }
    
    // Cria uma cópia atualizada do array de tarefas (imutabilidade)
    // Usa a sprint atualizada para garantir que estamos atualizando os dados corretos
    const tarefasAtualizadas = (sprint.tarefas || []).map(t => {
        if (t.id === tarefaId) {
            // Cria um novo objeto com o título atualizado, preservando todos os outros campos
            return { ...t, titulo: tituloTrimmed };
        }
        return { ...t }; // Garante cópia de todas as tarefas
    });
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.atualizarTarefas) {
        try {
            await sprintService.atualizarTarefas(sprintId, tarefasAtualizadas);
            // Aguarda um pouco para garantir que o update foi processado
            await new Promise(resolve => setTimeout(resolve, 100));
            // onSnapshot cuidará da atualização da UI
            return;
        } catch (error) {
            console.error("Erro ao atualizar título da Tarefa:", error);
            // Propaga erro com mensagem mais específica
            const mensagemErro = error.message || "Não foi possível atualizar o título da Tarefa. Verifique a console.";
            throw new Error(mensagemErro);
        }
    }
    
    // Fallback para implementação legada
    try {
        await atualizarTarefasDaSprint(sprintId, tarefasAtualizadas);
    } catch (error) {
        console.error("Erro ao atualizar título da Tarefa:", error);
        // Propaga erro com mensagem mais específica
        const mensagemErro = error.message || "Não foi possível atualizar o título da Tarefa. Verifique a console.";
        throw new Error(mensagemErro);
    }
};

