// =================================================================
// SISTEMA DE NOTIFICAÇÕES - MODAIS
// =================================================================

/**
 * Exibe um modal de notificação genérico
 * @param {string} tipo - Tipo do modal: 'success', 'error', 'warning', 'info'
 * @param {string} mensagem - Mensagem a ser exibida
 * @param {string} titulo - Título do modal (opcional)
 * @param {number} autoFechar - Tempo em ms para auto-fechar (0 = não fecha automaticamente)
 */
export function mostrarModal(tipo = 'info', mensagem = '', titulo = null, autoFechar = 0) {
    const modal = document.getElementById('modal-notificacao');
    const iconeDiv = document.getElementById('modal-notificacao-icone');
    const tituloEl = document.getElementById('modal-notificacao-titulo');
    const mensagemEl = document.getElementById('modal-notificacao-mensagem');
    const btnOk = document.getElementById('btn-ok-modal-notificacao');
    
    if (!modal || !iconeDiv || !tituloEl || !mensagemEl || !btnOk) {
        console.error('Elementos do modal de notificação não encontrados');
        // Fallback para console se o modal não existir
        console.warn('Modal de notificação não disponível:', mensagem);
        return;
    }
    
    // Configurações por tipo
    const configs = {
        success: {
            titulo: titulo || 'Sucesso',
            corTitulo: 'text-green-700',
            corBotao: 'bg-green-600 hover:bg-green-700',
            icone: `
                <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                </div>
            `
        },
        error: {
            titulo: titulo || 'Erro',
            corTitulo: 'text-red-700',
            corBotao: 'bg-red-600 hover:bg-red-700',
            icone: `
                <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                    <svg class="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </div>
            `
        },
        warning: {
            titulo: titulo || 'Aviso',
            corTitulo: 'text-yellow-700',
            corBotao: 'bg-yellow-600 hover:bg-yellow-700',
            icone: `
                <div class="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                    <svg class="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                    </svg>
                </div>
            `
        },
        info: {
            titulo: titulo || 'Informação',
            corTitulo: 'text-blue-700',
            corBotao: 'bg-indigo-600 hover:bg-indigo-700',
            icone: `
                <div class="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                </div>
            `
        }
    };
    
    const config = configs[tipo] || configs.info;
    
    // Preenche o modal
    iconeDiv.innerHTML = config.icone;
    tituloEl.textContent = config.titulo;
    tituloEl.className = `text-xl font-bold ${config.corTitulo}`;
    mensagemEl.textContent = mensagem;
    btnOk.className = `px-6 py-2 ${config.corBotao} text-white rounded-lg font-medium transition`;
    
    // Exibe o modal
    modal.classList.remove('hidden');
    
    // Auto-fechar se configurado
    if (autoFechar > 0) {
        setTimeout(() => {
            fecharModalNotificacao();
        }, autoFechar);
    }
}

/**
 * Exibe modal de sucesso
 * @param {string} mensagem - Mensagem de sucesso
 * @param {string} titulo - Título opcional (padrão: "Sucesso")
 */
export function mostrarModalSucesso(mensagem, titulo = null) {
    mostrarModal('success', mensagem, titulo);
}

/**
 * Exibe modal de erro
 * @param {string} mensagem - Mensagem de erro
 * @param {string} titulo - Título opcional (padrão: "Erro")
 */
export function mostrarModalErro(mensagem, titulo = null) {
    mostrarModal('error', mensagem, titulo);
}

/**
 * Exibe modal de aviso
 * @param {string} mensagem - Mensagem de aviso
 * @param {string} titulo - Título opcional (padrão: "Aviso")
 */
export function mostrarModalAviso(mensagem, titulo = null) {
    mostrarModal('warning', mensagem, titulo);
}

/**
 * Exibe modal de informação
 * @param {string} mensagem - Mensagem informativa
 * @param {string} titulo - Título opcional (padrão: "Informação")
 */
export function mostrarModalInfo(mensagem, titulo = null) {
    mostrarModal('info', mensagem, titulo);
}

/**
 * Fecha o modal de notificação
 */
export function fecharModalNotificacao() {
    const modal = document.getElementById('modal-notificacao');
    if (modal) {
        modal.classList.add('hidden');
    }
}
