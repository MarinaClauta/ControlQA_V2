// =================================================================
// HELPERS PARA TESTES
// =================================================================

/**
 * Helpers úteis para testes e desenvolvimento
 */

/**
 * Mock de função assíncrona
 * @param {*} result - Resultado a retornar
 * @param {number} delay - Delay em ms
 * @returns {Function} Função mockada
 */
export const mockAsync = (result, delay = 100) => {
    return async (...args) => {
        await new Promise(resolve => setTimeout(resolve, delay));
        return result;
    };
};

/**
 * Mock de função que falha
 * @param {Error} error - Erro a lançar
 * @param {number} delay - Delay em ms
 * @returns {Function} Função mockada
 */
export const mockError = (error, delay = 100) => {
    return async (...args) => {
        await new Promise(resolve => setTimeout(resolve, delay));
        throw error;
    };
};

/**
 * Aguarda elemento aparecer no DOM
 * @param {string} selector - Seletor CSS
 * @param {number} timeout - Timeout em ms
 * @returns {Promise<HTMLElement>} Elemento encontrado
 */
export const waitForElement = (selector, timeout = 5000) => {
    return new Promise((resolve, reject) => {
        const element = document.querySelector(selector);
        if (element) {
            resolve(element);
            return;
        }
        
        const observer = new MutationObserver((mutations, obs) => {
            const element = document.querySelector(selector);
            if (element) {
                obs.disconnect();
                resolve(element);
            }
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        setTimeout(() => {
            observer.disconnect();
            reject(new Error(`Elemento ${selector} não encontrado após ${timeout}ms`));
        }, timeout);
    });
};

/**
 * Simula evento de usuário
 * @param {HTMLElement} element - Elemento
 * @param {string} eventType - Tipo de evento
 * @param {Object} options - Opções do evento
 */
export const simulateEvent = (element, eventType, options = {}) => {
    const event = new Event(eventType, {
        bubbles: true,
        cancelable: true,
        ...options
    });
    
    Object.assign(event, options);
    element.dispatchEvent(event);
};

/**
 * Simula clique
 * @param {HTMLElement|string} element - Elemento ou seletor
 */
export const simulateClick = (element) => {
    const el = typeof element === 'string' 
        ? document.querySelector(element) 
        : element;
    
    if (el) {
        simulateEvent(el, 'click');
    }
};

/**
 * Simula input
 * @param {HTMLElement|string} element - Elemento ou seletor
 * @param {string} value - Valor
 */
export const simulateInput = (element, value) => {
    const el = typeof element === 'string' 
        ? document.querySelector(element) 
        : element;
    
    if (el) {
        el.value = value;
        simulateEvent(el, 'input');
        simulateEvent(el, 'change');
    }
};

/**
 * Aguarda condição
 * @param {Function} condition - Função que retorna boolean
 * @param {number} timeout - Timeout em ms
 * @param {number} interval - Intervalo de verificação em ms
 * @returns {Promise<void>}
 */
export const waitForCondition = (condition, timeout = 5000, interval = 100) => {
    return new Promise((resolve, reject) => {
        const startTime = Date.now();
        
        const check = () => {
            if (condition()) {
                resolve();
            } else if (Date.now() - startTime > timeout) {
                reject(new Error('Condição não satisfeita dentro do timeout'));
            } else {
                setTimeout(check, interval);
            }
        };
        
        check();
    });
};

/**
 * Limpa DOM para testes
 * @param {HTMLElement} container - Container (padrão: body)
 */
export const clearDOM = (container = document.body) => {
    while (container.firstChild) {
        container.removeChild(container.firstChild);
    }
};

/**
 * Cria elemento de teste
 * @param {string} tag - Tag HTML
 * @param {Object} attributes - Atributos
 * @param {string} content - Conteúdo
 * @returns {HTMLElement} Elemento criado
 */
export const createTestElement = (tag = 'div', attributes = {}, content = '') => {
    const element = document.createElement(tag);
    
    Object.entries(attributes).forEach(([key, value]) => {
        if (key === 'className') {
            element.className = value;
        } else if (key === 'style' && typeof value === 'object') {
            Object.assign(element.style, value);
        } else {
            element.setAttribute(key, value);
        }
    });
    
    if (content) {
        element.textContent = content;
    }
    
    return element;
};

/**
 * Verifica se elemento está visível
 * @param {HTMLElement|string} element - Elemento ou seletor
 * @returns {boolean}
 */
export const isVisible = (element) => {
    const el = typeof element === 'string' 
        ? document.querySelector(element) 
        : element;
    
    if (!el) return false;
    
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           !el.classList.contains('hidden');
};

/**
 * Verifica se elemento contém texto
 * @param {HTMLElement|string} element - Elemento ou seletor
 * @param {string} text - Texto a verificar
 * @returns {boolean}
 */
export const containsText = (element, text) => {
    const el = typeof element === 'string' 
        ? document.querySelector(element) 
        : element;
    
    if (!el) return false;
    
    return el.textContent.includes(text) || el.innerText.includes(text);
};

/**
 * Obtém todos os event listeners de um elemento
 * @param {HTMLElement} element - Elemento
 * @returns {Array} Event listeners
 */
export const getEventListeners = (element) => {
    // Nota: Esta funcionalidade não é disponível em todos os navegadores
    // Retorna array vazio se não disponível
    if (window.getEventListeners) {
        return window.getEventListeners(element);
    }
    return [];
};

