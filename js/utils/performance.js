// =================================================================
// UTILITÁRIOS DE PERFORMANCE - Debounce e Throttle
// =================================================================

/**
 * Debounce: Executa a função apenas após um período de inatividade
 * @param {Function} func - Função a ser executada
 * @param {number} wait - Tempo de espera em milissegundos
 * @param {boolean} immediate - Se true, executa imediatamente na primeira chamada
 * @returns {Function} Função debounced
 */
export const debounce = (func, wait = 300, immediate = false) => {
    let timeout;
    
    return function executedFunction(...args) {
        const later = () => {
            timeout = null;
            if (!immediate) func(...args);
        };
        
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        
        if (callNow) func(...args);
    };
};

/**
 * Throttle: Executa a função no máximo uma vez por período
 * @param {Function} func - Função a ser executada
 * @param {number} limit - Período em milissegundos
 * @returns {Function} Função throttled
 */
export const throttle = (func, limit = 300) => {
    let inThrottle;
    
    return function executedFunction(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
};

/**
 * Request Animation Frame Throttle: Usa requestAnimationFrame para throttling
 * Ideal para funções de renderização
 * @param {Function} func - Função a ser executada
 * @returns {Function} Função throttled com RAF
 */
export const rafThrottle = (func) => {
    let rafId = null;
    let lastArgs = null;
    
    const throttled = function(...args) {
        lastArgs = args;
        
        if (rafId === null) {
            rafId = requestAnimationFrame(() => {
                func.apply(this, lastArgs);
                rafId = null;
                lastArgs = null;
            });
        }
    };
    
    // Cancela o RAF pendente se necessário
    throttled.cancel = () => {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
            lastArgs = null;
        }
    };
    
    return throttled;
};

/**
 * Memoização simples: Cache de resultados de funções
 * @param {Function} func - Função a ser memoizada
 * @param {Function} keyGenerator - Função para gerar chave de cache (opcional)
 * @returns {Function} Função memoizada
 */
export const memoize = (func, keyGenerator = null) => {
    const cache = new Map();
    
    return function memoizedFunction(...args) {
        const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);
        
        if (cache.has(key)) {
            return cache.get(key);
        }
        
        const result = func.apply(this, args);
        cache.set(key, result);
        return result;
    };
};

/**
 * Limpa o cache de uma função memoizada
 * @param {Function} memoizedFunc - Função memoizada
 */
export const clearMemoCache = (memoizedFunc) => {
    if (memoizedFunc && memoizedFunc.cache) {
        memoizedFunc.cache.clear();
    }
};

