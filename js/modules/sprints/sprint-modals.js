// =================================================================
// MÓDULO: MODAIS DE SPRINT
// =================================================================

/**
 * Abre o modal de sprint (criar ou editar)
 * @param {string|null} sprintId - ID da sprint (null para criar nova)
 * @param {Object} dependencies - Dependências injetadas
 */
export const abrirModalSprint = (sprintId = null, dependencies) => {
    const { getSprint } = dependencies;
    
    const modal = document.getElementById('modal-sprint');
    const input = document.getElementById('sprint-nome');
    const form = document.getElementById('form-sprint');
    const btnSubmit = form?.querySelector('button[type="submit"]');
    const modalTitle = modal?.querySelector('h3');
    
    if (!modal || !input || !form) return;
    
    form.reset();
    
    // Se está editando, preenche o formulário
    if (sprintId) {
        const sprint = getSprint(sprintId);
        if (sprint) {
            input.value = sprint.nome || '';
            // Armazena o ID da sprint sendo editada
            form.setAttribute('data-editing-sprint-id', sprintId);
            if (btnSubmit) btnSubmit.textContent = 'Salvar';
            if (modalTitle) modalTitle.textContent = 'Editar Sprint';
        }
    } else {
        // Criando nova sprint
        form.removeAttribute('data-editing-sprint-id');
        if (btnSubmit) btnSubmit.textContent = 'Criar';
        if (modalTitle) modalTitle.textContent = 'Criar Nova Sprint';
    }
    
    modal.classList.remove('hidden');
    setTimeout(() => input.focus(), 0);
};

/**
 * Fecha o modal de sprint
 */
export const fecharModalSprint = () => {
    const modal = document.getElementById('modal-sprint');
    const form = document.getElementById('form-sprint');
    const btnSubmit = form?.querySelector('button[type="submit"]');
    const modalTitle = modal?.querySelector('h3');
    
    if (!modal || !form) return;
    
    modal.classList.add('hidden');
    form.reset();
    form.removeAttribute('data-editing-sprint-id');
    if (btnSubmit) btnSubmit.textContent = 'Criar';
    if (modalTitle) modalTitle.textContent = 'Criar Nova Sprint';
};

