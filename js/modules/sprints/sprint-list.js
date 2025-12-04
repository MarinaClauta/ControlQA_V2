// =================================================================
// MÓDULO: LISTA E RENDERIZAÇÃO DE SPRINTS
// =================================================================

/**
 * Renderiza a lista de sprints na sidebar
 * @param {Object} dependencies - Dependências injetadas
 */
export const renderizarSprints = (dependencies) => {
    const {
        mostrarLixeira,
        sprintsExcluidas,
        estado,
        renderizarSprintsExcluidas,
        renderizarSprintsAtivas,
        renderizarSprintsDashboard
    } = dependencies;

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
        if (renderizarSprintsExcluidas) {
            renderizarSprintsExcluidas(listaExcluidas, lixeiraVazia);
        }
        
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
        if (renderizarSprintsAtivas) {
            renderizarSprintsAtivas(lista);
        }
        
        // Habilita botão de adicionar sprint quando em sprints ativas
        const btnAdicionar = document.getElementById('btn-adicionar-sprint');
        if (btnAdicionar) {
            btnAdicionar.disabled = false;
            btnAdicionar.classList.remove('opacity-50', 'cursor-not-allowed');
        }
    }
    
    // Renderiza também o dashboard de sprints
    if (renderizarSprintsDashboard) {
        renderizarSprintsDashboard();
    }
};

/**
 * Configura os event listeners do módulo de sprints
 * @param {Object} dependencies - Dependências injetadas
 */
export const setupSprintListeners = (dependencies) => {
    const {
        abrirModalSprint,
        fecharModalSprint,
        adicionarSprint,
        atualizarTituloSprint,
        getSprint,
        podeEditarRecurso,
        mostrarModalAviso,
        mostrarModalErro,
        renderizarSprintsDashboard,
        sprintService,
        firestoreService,
        currentUser,
        SPRINT_COLLECTION,
        db,
        updateDoc,
        doc
    } = dependencies;

    // Botão Nova Sprint
    const btnNovaSprint = document.getElementById('btn-adicionar-sprint');
    if (btnNovaSprint) {
        btnNovaSprint.addEventListener('click', () => {
            abrirModalSprint(null, { getSprint });
        });
    }

    // Botão Cancelar Sprint
    const btnCancelarSprint = document.getElementById('btn-cancelar-sprint');
    if (btnCancelarSprint) {
        btnCancelarSprint.addEventListener('click', () => {
            fecharModalSprint();
        });
    }

    // Formulário Sprint
    const formSprint = document.getElementById('form-sprint');
    if (formSprint) {
        formSprint.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nome = document.getElementById('sprint-nome')?.value.trim();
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
                    await atualizarTituloSprint(sprintId, nome, {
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
                    });
                    
                    fecharModalSprint();
                    if (renderizarSprintsDashboard) {
                        renderizarSprintsDashboard();
                    }
                } else {
                    // Criando nova sprint
                    await adicionarSprint(nome, {
                        sprintService,
                        firestoreService,
                        currentUser,
                        mostrarModalAviso,
                        mostrarModalErro,
                        SPRINT_COLLECTION,
                        db,
                        addDoc: window.addDoc,
                        collection: window.collection
                    });
                    fecharModalSprint();
                }
            } catch (error) {
                console.error('Erro ao salvar sprint:', error);
                mostrarModalErro(error.message || 'Erro ao salvar sprint. Tente novamente.');
            }
        });
    }
};

