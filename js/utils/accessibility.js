// =================================================================
// UTILITÁRIOS DE ACESSIBILIDADE
// =================================================================

/**
 * Adiciona atributos ARIA a um elemento
 * @param {HTMLElement} element - Elemento a ser modificado
 * @param {Object} attributes - Objeto com atributos ARIA
 */
export const addAriaAttributes = (element, attributes) => {
    if (!element) return;
    
    Object.entries(attributes).forEach(([key, value]) => {
        if (key.startsWith('aria-') || key === 'role' || key === 'tabindex') {
            element.setAttribute(key, value);
        }
    });
};

/**
 * Adiciona label ARIA a um elemento
 * @param {HTMLElement} element - Elemento
 * @param {string} label - Label a ser adicionada
 * @param {boolean} useLabelledBy - Se true, usa aria-labelledby ao invés de aria-label
 */
export const addAriaLabel = (element, label, useLabelledBy = false) => {
    if (!element || !label) return;
    
    if (useLabelledBy) {
        // Cria elemento de label invisível se não existir
        const labelId = `aria-label-${Date.now()}`;
        const labelEl = document.createElement('span');
        labelEl.id = labelId;
        labelEl.textContent = label;
        labelEl.className = 'sr-only';
        labelEl.style.cssText = 'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0;';
        
        element.parentNode?.insertBefore(labelEl, element);
        element.setAttribute('aria-labelledby', labelId);
    } else {
        element.setAttribute('aria-label', label);
    }
};

/**
 * Adiciona descrição ARIA a um elemento
 * @param {HTMLElement} element - Elemento
 * @param {string} description - Descrição
 */
export const addAriaDescription = (element, description) => {
    if (!element || !description) return;
    
    const descId = `aria-desc-${Date.now()}`;
    const descEl = document.createElement('span');
    descEl.id = descId;
    descEl.textContent = description;
    descEl.className = 'sr-only';
    descEl.style.cssText = 'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0;';
    
    element.parentNode?.insertBefore(descEl, element);
    element.setAttribute('aria-describedby', descId);
};

/**
 * Torna um elemento acessível por teclado
 * @param {HTMLElement} element - Elemento
 * @param {Function} handler - Handler de evento
 */
export const makeKeyboardAccessible = (element, handler) => {
    if (!element) return;
    
    element.setAttribute('tabindex', '0');
    element.setAttribute('role', 'button');
    
    element.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handler(e);
        }
    });
};

/**
 * Adiciona live region para leitores de tela
 * @param {string} message - Mensagem a ser anunciada
 * @param {string} politeness - Nível de prioridade ('polite' ou 'assertive')
 */
export const announceToScreenReader = (message, politeness = 'polite') => {
    let liveRegion = document.getElementById('aria-live-region');
    
    if (!liveRegion) {
        liveRegion = document.createElement('div');
        liveRegion.id = 'aria-live-region';
        liveRegion.setAttribute('role', 'status');
        liveRegion.setAttribute('aria-live', politeness);
        liveRegion.setAttribute('aria-atomic', 'true');
        liveRegion.className = 'sr-only';
        liveRegion.style.cssText = 'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0;';
        document.body.appendChild(liveRegion);
    }
    
    liveRegion.textContent = message;
    
    // Limpa após um tempo para permitir novas mensagens
    setTimeout(() => {
        if (liveRegion) {
            liveRegion.textContent = '';
        }
    }, 1000);
};

/**
 * Adiciona atributos ARIA a botões
 * @param {HTMLElement} button - Botão
 * @param {Object} options - Opções
 */
export const enhanceButton = (button, options = {}) => {
    if (!button || button.tagName !== 'BUTTON') return;
    
    const {
        label,
        description,
        disabled = false,
        loading = false,
        expanded = null
    } = options;
    
    // Label
    if (label) {
        addAriaLabel(button, label);
    } else if (button.textContent) {
        // Usa texto do botão como label se não especificado
        button.setAttribute('aria-label', button.textContent.trim());
    }
    
    // Descrição
    if (description) {
        addAriaDescription(button, description);
    }
    
    // Estado disabled
    if (disabled || button.disabled) {
        button.setAttribute('aria-disabled', 'true');
    }
    
    // Estado loading
    if (loading) {
        button.setAttribute('aria-busy', 'true');
        addAriaLabel(button, `${label || button.textContent} - Carregando`);
    }
    
    // Estado expanded (para botões de menu/dropdown)
    if (expanded !== null) {
        button.setAttribute('aria-expanded', expanded.toString());
    }
};

/**
 * Adiciona atributos ARIA a modais
 * @param {HTMLElement} modal - Modal
 * @param {Object} options - Opções
 */
export const enhanceModal = (modal, options = {}) => {
    if (!modal) return;
    
    const {
        title,
        description,
        labelledBy = null,
        describedBy = null
    } = options;
    
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    
    if (labelledBy) {
        modal.setAttribute('aria-labelledby', labelledBy);
    } else if (title) {
        const titleId = `modal-title-${Date.now()}`;
        const titleEl = document.createElement('h2');
        titleEl.id = titleId;
        titleEl.textContent = title;
        titleEl.className = 'sr-only';
        modal.insertBefore(titleEl, modal.firstChild);
        modal.setAttribute('aria-labelledby', titleId);
    }
    
    if (describedBy) {
        modal.setAttribute('aria-describedby', describedBy);
    } else if (description) {
        addAriaDescription(modal, description);
    }
};

/**
 * Adiciona atributos ARIA a formulários
 * @param {HTMLElement} form - Formulário
 * @param {Object} options - Opções
 */
export const enhanceForm = (form, options = {}) => {
    if (!form || form.tagName !== 'FORM') return;
    
    const { name, description } = options;
    
    if (name) {
        form.setAttribute('aria-label', name);
    }
    
    if (description) {
        addAriaDescription(form, description);
    }
};

/**
 * Adiciona atributos ARIA a campos de input
 * @param {HTMLElement} input - Input
 * @param {Object} options - Opções
 */
export const enhanceInput = (input, options = {}) => {
    if (!input) return;
    
    const {
        label,
        description,
        required = false,
        invalid = false,
        errorMessage = null
    } = options;
    
    // Label
    if (label) {
        // Tenta associar com label existente primeiro
        const labelEl = input.closest('form')?.querySelector(`label[for="${input.id}"]`);
        if (labelEl) {
            labelEl.setAttribute('id', labelEl.id || `label-${input.id}`);
            input.setAttribute('aria-labelledby', labelEl.id);
        } else {
            addAriaLabel(input, label);
        }
    }
    
    // Descrição
    if (description) {
        addAriaDescription(input, description);
    }
    
    // Required
    if (required || input.hasAttribute('required')) {
        input.setAttribute('aria-required', 'true');
    }
    
    // Invalid
    if (invalid || input.hasAttribute('aria-invalid')) {
        input.setAttribute('aria-invalid', 'true');
        if (errorMessage) {
            const errorId = `error-${input.id}`;
            let errorEl = document.getElementById(errorId);
            if (!errorEl) {
                errorEl = document.createElement('span');
                errorEl.id = errorId;
                errorEl.className = 'text-red-600 text-sm';
                errorEl.setAttribute('role', 'alert');
                input.parentNode?.insertBefore(errorEl, input.nextSibling);
            }
            errorEl.textContent = errorMessage;
            input.setAttribute('aria-describedby', errorId);
        }
    }
};

/**
 * Gerencia foco para acessibilidade
 */
export class FocusManager {
    /**
     * Salva o elemento que tinha foco
     */
    static saveFocus() {
        this.previousFocus = document.activeElement;
    }
    
    /**
     * Restaura o foco salvo
     */
    static restoreFocus() {
        if (this.previousFocus && typeof this.previousFocus.focus === 'function') {
            this.previousFocus.focus();
        }
    }
    
    /**
     * Prende o foco dentro de um elemento (para modais)
     * @param {HTMLElement} container - Container
     */
    static trapFocus(container) {
        if (!container) return;
        
        const focusableElements = container.querySelectorAll(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        
        container.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab') return;
            
            if (e.shiftKey) {
                // Shift + Tab
                if (document.activeElement === firstElement) {
                    e.preventDefault();
                    lastElement?.focus();
                }
            } else {
                // Tab
                if (document.activeElement === lastElement) {
                    e.preventDefault();
                    firstElement?.focus();
                }
            }
        });
    }
    
    /**
     * Move foco para um elemento
     * @param {HTMLElement|string} element - Elemento ou ID
     */
    static focus(element) {
        const el = typeof element === 'string' 
            ? document.getElementById(element) 
            : element;
        
        if (el && typeof el.focus === 'function') {
            el.focus();
        }
    }
}

/**
 * Adiciona classe sr-only (screen reader only) se não existir
 */
export const addScreenReaderOnlyClass = () => {
    if (document.getElementById('sr-only-style')) return;
    
    const style = document.createElement('style');
    style.id = 'sr-only-style';
    style.textContent = `
        .sr-only {
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            margin: -1px;
            overflow: hidden;
            clip: rect(0, 0, 0, 0);
            white-space: nowrap;
            border-width: 0;
        }
    `;
    document.head.appendChild(style);
};

// Inicializa classe sr-only ao carregar
if (typeof document !== 'undefined') {
    addScreenReaderOnlyClass();
}

