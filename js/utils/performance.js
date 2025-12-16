/**
 * Utilitários de performance
 * Funções para otimizar performance de eventos e operações
 */

/**
 * Debounce - Executa a função após um delay, cancelando execuções anteriores
 * @param {Function} func - Função a ser executada
 * @param {number} wait - Tempo de espera em milissegundos
 * @param {boolean} immediate - Se true, executa imediatamente na primeira chamada
 * @returns {Function} Função debounced
 */
export function debounce(func, wait = 300, immediate = false) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            timeout = null;
            if (!immediate) func.apply(this, args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func.apply(this, args);
    };
}

/**
 * Throttle - Limita a execução da função a uma vez por período
 * @param {Function} func - Função a ser executada
 * @param {number} limit - Limite de tempo em milissegundos
 * @returns {Function} Função throttled
 */
export function throttle(func, limit = 300) {
    let inThrottle;
    return function executedFunction(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

/**
 * RAF Throttle - Usa requestAnimationFrame para throttling
 * Útil para operações relacionadas a animações e renderização
 * @param {Function} func - Função a ser executada
 * @returns {Function} Função throttled com RAF
 */
export function rafThrottle(func) {
    let rafId = null;
    return function executedFunction(...args) {
        if (rafId === null) {
            rafId = requestAnimationFrame(() => {
                func.apply(this, args);
                rafId = null;
            });
        }
    };
}

/**
 * Memoize - Cacheia resultados de funções
 * @param {Function} func - Função a ser memoizada
 * @param {Function} keyGenerator - Função para gerar chave de cache (opcional)
 * @returns {Function} Função memoizada
 */
export function memoize(func, keyGenerator = null) {
    const cache = new Map();
    return function executedFunction(...args) {
        const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);
        if (cache.has(key)) {
            return cache.get(key);
        }
        const result = func.apply(this, args);
        cache.set(key, result);
        return result;
    };
}

/**
 * Batch - Agrupa múltiplas chamadas em um único batch
 * @param {Function} processor - Função que processa o batch
 * @param {number} delay - Delay em milissegundos
 * @returns {Function} Função que adiciona itens ao batch
 */
export function batch(processor, delay = 100) {
    let items = [];
    let timeout = null;
    
    return function addToBatch(item) {
        items.push(item);
        
        if (timeout === null) {
            timeout = setTimeout(() => {
                processor(items);
                items = [];
                timeout = null;
            }, delay);
        }
    };
}

