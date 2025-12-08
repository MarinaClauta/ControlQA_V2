// =================================================================
// MÓDULO: CRUD DE SPRINTS
// =================================================================

/**
 * Adiciona uma nova Sprint ao Firestore
 * @param {string} nome - Nome da sprint
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const adicionarSprint = async (nome, dependencies) => {
    const {
        sprintService,
        firestoreService,
        currentUser,
        mostrarModalAviso,
        mostrarModalErro,
        SPRINT_COLLECTION,
        db,
        addDoc,
        collection
    } = dependencies;

    if (!nome || !nome.trim()) {
        return;
    }
    
    if (!currentUser || !currentUser.uid) {
        mostrarModalAviso("Você precisa estar autenticado para criar uma Sprint.", "Autenticação necessária");
        return;
    }
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.adicionarSprint) {
        try {
            await sprintService.adicionarSprint(nome.trim(), currentUser.uid);
            // onSnapshot cuidará da atualização do estado local e da UI
        } catch (e) {
            console.error("Erro ao adicionar Sprint:", e);
            mostrarModalErro("Não foi possível adicionar a Sprint. Tente novamente.");
        }
        return;
    }
    
    // Fallback para implementação legada
    try {
        if (firestoreService && firestoreService.add) {
            await firestoreService.add(SPRINT_COLLECTION, {
                nome: nome.trim(),
                tarefas: [],
                ownerId: currentUser.uid,
                sharedWith: {},
                sharedWithIds: []
            });
        } else {
            await addDoc(collection(db, SPRINT_COLLECTION), {
                nome: nome.trim(),
                tarefas: [],
                ownerId: currentUser.uid,
                sharedWith: {},
                sharedWithIds: []
            });
        }
    } catch (e) {
        console.error("Erro ao adicionar Sprint:", e);
        mostrarModalErro("Não foi possível adicionar a Sprint. Tente novamente.");
    }
};

/**
 * Exclui uma Sprint usando soft delete
 * @param {string} sprintId - ID da sprint
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const excluirSprint = async (sprintId, dependencies) => {
    const {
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
    } = dependencies;

    const sprint = getSprint(sprintId);
    if (!sprint) return;
    
    // Verifica se o usuário é o owner (apenas owner pode excluir)
    if (!ehOwnerRecurso(sprint)) {
        mostrarModalAviso('Apenas o proprietário pode excluir esta Sprint.', 'Permissão negada');
        return;
    }

    if (!confirm(`Tem certeza que deseja EXCLUIR a Sprint "${sprint.nome}" e todas as suas Tarefas/Cenários? A Sprint será marcada como excluída e não aparecerá mais no dashboard.`)) {
        return;
    }
    
    // Atualização otimista da UI (antes da chamada ao servidor)
    atualizarUIOtimista('sprint', sprintId, 'excluir');
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.excluirSprint && currentUser) {
        try {
            await sprintService.excluirSprint(sprintId, currentUser.uid);
            // A UI já foi atualizada otimisticamente, o onSnapshot sincronizará quando o Firestore atualizar
        } catch (e) {
            console.error("Erro ao excluir Sprint:", e);
            mostrarModalErro(e.message || "Não foi possível excluir a Sprint. Verifique a console.");
            // Em caso de erro, força re-renderização para reverter estado otimista
            renderizarUI();
        }
        return;
    }
    
    // Fallback para implementação legada
    try {
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(SPRINT_COLLECTION, sprintId, {
                excluida: true,
                excluidaEm: new Date().toISOString(),
                excluidaPor: currentUser ? currentUser.uid : null
            });
        } else {
            await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), {
                excluida: true,
                excluidaEm: new Date().toISOString(),
                excluidaPor: currentUser ? currentUser.uid : null
            });
        }

        try {
            // Cria log de exclusão usando createLog (idempotente)
            if (firestoreService && firestoreService.createLog) {
                await firestoreService.createLog('sprint_excluida', {
                    sprintId: sprintId,
                    sprintNome: sprint.nome,
                    usuarioId: currentUser ? currentUser.uid : null,
                    usuarioEmail: currentUser ? currentUser.email : null,
                    dados: {
                        totalTarefas: sprint.tarefas ? sprint.tarefas.length : 0,
                        totalCenarios: sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios ? t.cenarios.length : 0), 0) : 0
                    }
                });
            } else if (firestoreService && firestoreService.add) {
                // Fallback: usar add com tratamento de erro para "already exists"
                try {
                    await firestoreService.add(LOGS_COLLECTION, {
                        tipo: 'sprint_excluida',
                        sprintId: sprintId,
                        sprintNome: sprint.nome,
                        usuarioId: currentUser ? currentUser.uid : null,
                        usuarioEmail: currentUser ? currentUser.email : null,
                        timestamp: new Date().toISOString(),
                        dados: {
                            totalTarefas: sprint.tarefas ? sprint.tarefas.length : 0,
                            totalCenarios: sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios ? t.cenarios.length : 0), 0) : 0
                        }
                    });
                } catch (addError) {
                    // Ignora erro se documento já existe (idempotência)
                    if (addError.code !== 'already-exists' && !addError.message?.includes('already exists')) {
                        throw addError;
                    }
                }
            }
        } catch (logError) {
            // Ignora erros de log para não bloquear a operação principal
            // Apenas loga se não for erro de "already exists"
            if (logError.code !== 'already-exists' && !logError.message?.includes('already exists')) {
                console.error("Erro ao criar log de exclusão:", logError);
            }
        }
    } catch (e) {
        console.error("Erro ao excluir Sprint:", e);
        mostrarModalErro("Não foi possível excluir a Sprint. Verifique a console.");
        renderizarUI();
    }
};

/**
 * Restaura uma Sprint excluída (reverte soft delete)
 * @param {string} sprintId - ID da sprint
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const restaurarSprint = async (sprintId, dependencies) => {
    const {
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
    } = dependencies;

    // Busca a sprint nas excluídas para verificar se existe
    const sprint = sprintsExcluidas.find(s => s.id === sprintId);
    if (!sprint) {
        mostrarModalAviso('Sprint não encontrada na lixeira.', 'Sprint não encontrada');
        return;
    }
    
    // Verifica se o usuário é o owner
    if (!ehOwnerRecurso(sprint)) {
        mostrarModalAviso('Apenas o proprietário pode restaurar esta Sprint.', 'Permissão negada');
        return;
    }
    
    if (!confirm(`Deseja restaurar a Sprint "${sprint.nome}"?`)) {
        return;
    }
    
    // Atualização otimista da UI (antes da chamada ao servidor)
    atualizarUIOtimista('sprint', sprintId, 'restaurar');
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.restaurarSprint && currentUser) {
        try {
            await sprintService.restaurarSprint(sprintId, currentUser.uid);
        } catch (e) {
            console.error("Erro ao restaurar Sprint:", e);
            mostrarModalErro(e.message || "Não foi possível restaurar a Sprint. Verifique a console.");
            renderizarUI();
        }
        return;
    }
    
    // Fallback para implementação legada
    try {
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(SPRINT_COLLECTION, sprintId, {
                excluida: false,
                excluidaEm: null,
                excluidaPor: null
            });
        } else {
            await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), {
                excluida: false,
                excluidaEm: null,
                excluidaPor: null
            });
        }
    } catch (e) {
        console.error("Erro ao restaurar Sprint:", e);
        mostrarModalErro("Não foi possível restaurar a Sprint. Verifique a console.");
        renderizarUI();
    }
};

/**
 * Atualiza o título (nome) de uma Sprint
 * @param {string} sprintId - ID da sprint
 * @param {string} novoTitulo - Novo título da sprint
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Promise<void>}
 */
export const atualizarTituloSprint = async (sprintId, novoTitulo, dependencies) => {
    const {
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
    } = dependencies;

    const sprint = getSprint(sprintId);
    if (!sprint) {
        throw new Error('Sprint não encontrada.');
    }
    
    const tituloTrimmed = novoTitulo.trim();
    if (!tituloTrimmed) {
        throw new Error('Título da sprint é obrigatório.');
    }
    
    // Verifica permissão
    if (!podeEditarRecurso(sprint)) {
        throw new Error('Você não tem permissão para editar esta Sprint.');
    }
    
    // Verifica se o título realmente mudou (otimização)
    if (sprint.nome === tituloTrimmed) {
        return; // Título não mudou, não precisa salvar
    }
    
    // Usa sprintService se disponível
    if (sprintService && sprintService.atualizarSprint) {
        try {
            const currentUser = window.currentUser || null;
            await sprintService.atualizarSprint(sprintId, { nome: tituloTrimmed }, currentUser?.uid);
        } catch (error) {
            console.error("Erro ao atualizar título da Sprint:", error);
            throw new Error(error.message || "Não foi possível atualizar o título da Sprint.");
        }
        return;
    }
    
    // Fallback para implementação legada
    try {
        if (firestoreService && firestoreService.update) {
            await firestoreService.update(SPRINT_COLLECTION, sprintId, { nome: tituloTrimmed });
        } else {
            await updateDoc(doc(db, SPRINT_COLLECTION, sprintId), { nome: tituloTrimmed });
        }
    } catch (error) {
        console.error("Erro ao atualizar título da Sprint:", error);
        throw new Error(error.message || "Não foi possível atualizar o título da Sprint.");
    }
};

