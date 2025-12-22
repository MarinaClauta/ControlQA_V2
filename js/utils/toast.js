// =================================================================
// SISTEMA DE TOAST NOTIFICATIONS
// =================================================================

/**
 * Tipos de toast disponíveis
 */
export const ToastType = {
    SUCCESS: 'success',
    ERROR: 'error',
    WARNING: 'warning',
    INFO: 'info'
};

/**
 * Configuração padrão de toast
 */
const DEFAULT_CONFIG = {
    duration: 3000,
    position: 'top-right',
    showCloseButton: true,
    animate: true
};

/**
 * Container de toasts
 */
let toastContainer = null;

/**
 * Inicializa o container de toasts
 */
const initToastContainer = () => {
    if (toastContainer) return;
    
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.style.cssText = `
        position: fixed;
        top: 1rem;
        right: 1rem;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-width: 400px;
        pointer-events: none;
    `;
    
    document.body.appendChild(toastContainer);
};

/**
 * Cria um toast
 * @param {string} message - Mensagem do toast
 * @param {string} type - Tipo do toast (success, error, warning, info)
 * @param {Object} options - Opções adicionais
 * @returns {HTMLElement} Elemento do toast criado
 */
export const showToast = (message, type = ToastType.INFO, options = {}) => {
    initToastContainer();
    
    const config = { ...DEFAULT_CONFIG, ...options };
    const toastId = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Cores por tipo
    const colors = {
        [ToastType.SUCCESS]: {
            bg: 'rgb(34, 197, 94)',
            border: 'rgb(22, 163, 74)',
            icon: '✓'
        },
        [ToastType.ERROR]: {
            bg: 'rgb(239, 68, 68)',
            border: 'rgb(220, 38, 38)',
            icon: '✕'
        },
        [ToastType.WARNING]: {
            bg: 'rgb(234, 179, 8)',
            border: 'rgb(202, 138, 4)',
            icon: '⚠'
        },
        [ToastType.INFO]: {
            bg: 'rgb(59, 130, 246)',
            border: 'rgb(37, 99, 235)',
            icon: 'ℹ'
        }
    };
    
    const color = colors[type] || colors[ToastType.INFO];
    
    // Cria elemento do toast
    const toast = document.createElement('div');
    toast.id = toastId;
    toast.className = 'toast';
    toast.style.cssText = `
        background: ${color.bg};
        color: white;
        padding: 1rem;
        border-radius: 0.5rem;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        display: flex;
        align-items: center;
        gap: 0.75rem;
        min-width: 300px;
        max-width: 400px;
        pointer-events: auto;
        opacity: 0;
        transform: translateX(100%);
        transition: opacity 0.3s ease, transform 0.3s ease;
    `;
    
    // Ícone
    const icon = document.createElement('span');
    icon.textContent = color.icon;
    icon.style.cssText = `
        font-size: 1.25rem;
        font-weight: bold;
        flex-shrink: 0;
    `;
    toast.appendChild(icon);
    
    // Mensagem
    const messageEl = document.createElement('span');
    messageEl.textContent = message;
    messageEl.style.cssText = `
        flex: 1;
        font-size: 0.875rem;
        line-height: 1.5;
    `;
    toast.appendChild(messageEl);
    
    // Botão de fechar
    if (config.showCloseButton) {
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '×';
        closeBtn.style.cssText = `
            background: transparent;
            border: none;
            color: white;
            font-size: 1.5rem;
            cursor: pointer;
            padding: 0;
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            opacity: 0.8;
            transition: opacity 0.2s;
        `;
        closeBtn.onmouseover = () => closeBtn.style.opacity = '1';
        closeBtn.onmouseout = () => closeBtn.style.opacity = '0.8';
        closeBtn.onclick = () => removeToast(toastId);
        toast.appendChild(closeBtn);
    }
    
    // Adiciona ao container
    toastContainer.appendChild(toast);
    
    // Anima entrada
    if (config.animate) {
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(0)';
        });
    } else {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(0)';
    }
    
    // Remove automaticamente após duração
    if (config.duration > 0) {
        setTimeout(() => {
            removeToast(toastId);
        }, config.duration);
    }
    
    return toast;
};

/**
 * Remove um toast
 * @param {string} toastId - ID do toast
 */
const removeToast = (toastId) => {
    const toast = document.getElementById(toastId);
    if (!toast) return;
    
    // Anima saída
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 300);
};

/**
 * Remove todos os toasts
 */
export const clearToasts = () => {
    if (!toastContainer) return;
    
    const toasts = toastContainer.querySelectorAll('.toast');
    toasts.forEach(toast => {
        removeToast(toast.id);
    });
};

/**
 * Helpers para tipos específicos
 */
export const toastSuccess = (message, options = {}) => {
    return showToast(message, ToastType.SUCCESS, options);
};

export const toastError = (message, options = {}) => {
    return showToast(message, ToastType.ERROR, { duration: 5000, ...options });
};

export const toastWarning = (message, options = {}) => {
    return showToast(message, ToastType.WARNING, options);
};

export const toastInfo = (message, options = {}) => {
    return showToast(message, ToastType.INFO, options);
};

