// =================================================================
// MÓDULO: MODAIS DE TAREFA
// =================================================================

/**
 * Abre o modal de tarefa (criar nova)
 * @param {Object} dependencies - Dependências injetadas
 */
export const abrirModalTarefa = (dependencies) => {
    const { sprintSelecionadaId, mostrarModalAviso } = dependencies;
    
    if (!sprintSelecionadaId) {
        mostrarModalAviso('Selecione uma Sprint antes de criar uma Tarefa.', 'Atenção');
        return;
    }
    
    const modal = document.getElementById('modal-tarefa');
    const input = document.getElementById('tarefa-titulo');
    const form = document.getElementById('form-tarefa');
    
    if (!modal || !input || !form) return;
    
    form.reset();
    modal.classList.remove('hidden');
    setTimeout(() => input.focus(), 0);
};

/**
 * Fecha o modal de tarefa
 */
export const fecharModalTarefa = () => {
    const modal = document.getElementById('modal-tarefa');
    const form = document.getElementById('form-tarefa');
    
    if (modal) modal.classList.add('hidden');
    if (form) form.reset();
};

