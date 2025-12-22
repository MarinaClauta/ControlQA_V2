// =================================================================
// GERENCIADOR DE LOADING STATES
// =================================================================

/**
 * Gerencia estados de carregamento de forma centralizada
 */
class LoadingStateManager {
    constructor() {
        this.activeLoadings = new Map();
    }
    
    /**
     * Mostra estado de loading em um elemento
     * @param {string|HTMLElement} element - ID do elemento ou elemento DOM
     * @param {Object} options - Opções de configuração
     * @returns {string} ID único do loading
     */
    show(element, options = {}) {
        const {
            text = 'Carregando...',
            spinner = true,
            disableElement = true,
            preserveContent = false
        } = options;
        
        const el = typeof element === 'string' ? document.getElementById(element) : element;
        if (!el) {
            console.warn('Elemento não encontrado para mostrar loading:', element);
            return null;
        }
        
        const loadingId = `loading-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Salva estado original
        const originalState = {
            disabled: el.disabled,
            innerHTML: preserveContent ? el.innerHTML : null,
            cursor: el.style.cursor
        };
        
        // Cria overlay de loading
        const loadingOverlay = document.createElement('div');
        loadingOverlay.className = 'loading-overlay';
        loadingOverlay.id = loadingId;
        loadingOverlay.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(255, 255, 255, 0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            gap: 0.5rem;
            z-index: 1000;
            border-radius: inherit;
        `;
        
        if (spinner) {
            const spinnerEl = document.createElement('div');
            spinnerEl.className = 'loading-spinner';
            spinnerEl.style.cssText = `
                width: 24px;
                height: 24px;
                border: 3px solid rgba(79, 70, 229, 0.2);
                border-top-color: rgb(79, 70, 229);
                border-radius: 50%;
                animation: spin 0.8s linear infinite;
            `;
            loadingOverlay.appendChild(spinnerEl);
        }
        
        if (text) {
            const textEl = document.createElement('span');
            textEl.className = 'loading-text';
            textEl.textContent = text;
            textEl.style.cssText = `
                font-size: 0.875rem;
                color: rgb(55, 53, 47);
            `;
            loadingOverlay.appendChild(textEl);
        }
        
        // Adiciona animação CSS se não existir
        if (!document.getElementById('loading-spinner-animation')) {
            const style = document.createElement('style');
            style.id = 'loading-spinner-animation';
            style.textContent = `
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Aplica estilos ao elemento pai
        const parent = el.parentElement;
        if (parent) {
            parent.style.position = 'relative';
        }
        
        // Adiciona overlay
        if (preserveContent) {
            el.appendChild(loadingOverlay);
        } else {
            if (parent) {
                parent.appendChild(loadingOverlay);
            } else {
                el.appendChild(loadingOverlay);
            }
        }
        
        // Desabilita elemento se necessário
        if (disableElement && el.tagName === 'BUTTON') {
            el.disabled = true;
        }
        
        // Armazena estado
        this.activeLoadings.set(loadingId, {
            element: el,
            overlay: loadingOverlay,
            originalState,
            parent
        });
        
        return loadingId;
    }
    
    /**
     * Remove estado de loading
     * @param {string} loadingId - ID do loading
     */
    hide(loadingId) {
        const loading = this.activeLoadings.get(loadingId);
        if (!loading) {
            console.warn('Loading não encontrado:', loadingId);
            return;
        }
        
        const { element, overlay, originalState, parent } = loading;
        
        // Remove overlay
        if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
        }
        
        // Restaura estado original
        if (element) {
            if (originalState.disabled !== undefined) {
                element.disabled = originalState.disabled;
            }
            if (originalState.cursor) {
                element.style.cursor = originalState.cursor;
            }
        }
        
        // Remove do mapa
        this.activeLoadings.delete(loadingId);
    }
    
    /**
     * Remove todos os loadings ativos
     */
    hideAll() {
        this.activeLoadings.forEach((_, loadingId) => {
            this.hide(loadingId);
        });
    }
    
    /**
     * Verifica se há loading ativo
     * @param {string|HTMLElement} element - Elemento a verificar (opcional)
     * @returns {boolean}
     */
    isActive(element = null) {
        if (!element) {
            return this.activeLoadings.size > 0;
        }
        
        const el = typeof element === 'string' ? document.getElementById(element) : element;
        if (!el) return false;
        
        return Array.from(this.activeLoadings.values()).some(
            loading => loading.element === el
        );
    }
}

// Instância singleton
export const loadingStateManager = new LoadingStateManager();

/**
 * Helper para mostrar loading em botão
 * @param {string|HTMLElement} button - Botão
 * @param {string} text - Texto do loading
 * @returns {string} ID do loading
 */
export const showButtonLoading = (button, text = 'Carregando...') => {
    const btn = typeof button === 'string' ? document.getElementById(button) : button;
    if (!btn) return null;
    
    const btnText = btn.querySelector('span:not(.hidden)') || btn;
    const originalText = btnText.textContent;
    
    // Salva texto original
    if (!btn.dataset.originalText) {
        btn.dataset.originalText = originalText;
    }
    
    // Atualiza texto
    if (btnText) {
        btnText.textContent = text;
    }
    
    // Desabilita botão
    btn.disabled = true;
    
    // Adiciona spinner se não existir
    let spinner = btn.querySelector('.button-spinner');
    if (!spinner) {
        spinner = document.createElement('span');
        spinner.className = 'button-spinner';
        spinner.style.cssText = `
            display: inline-block;
            width: 16px;
            height: 16px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-top-color: white;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
            margin-left: 0.5rem;
            vertical-align: middle;
        `;
        btn.appendChild(spinner);
    } else {
        spinner.style.display = 'inline-block';
    }
    
    return btn.id || `btn-${Date.now()}`;
};

/**
 * Helper para esconder loading de botão
 * @param {string|HTMLElement} button - Botão
 */
export const hideButtonLoading = (button) => {
    const btn = typeof button === 'string' ? document.getElementById(button) : button;
    if (!btn) return;
    
    // Restaura texto original
    const originalText = btn.dataset.originalText;
    if (originalText) {
        const btnText = btn.querySelector('span:not(.hidden)') || btn;
        if (btnText) {
            btnText.textContent = originalText;
        }
        delete btn.dataset.originalText;
    }
    
    // Remove spinner
    const spinner = btn.querySelector('.button-spinner');
    if (spinner) {
        spinner.remove();
    }
    
    // Habilita botão
    btn.disabled = false;
};

