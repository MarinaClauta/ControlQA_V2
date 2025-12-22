// =================================================================
// OTIMIZADOR DE RENDERIZAÇÃO
// =================================================================

import { debounce, throttle, rafThrottle } from './performance.js';

/**
 * Cria uma versão otimizada de função de renderização com debounce
 * @param {Function} renderFunc - Função de renderização
 * @param {number} delay - Delay em milissegundos (padrão: 300ms)
 * @returns {Function} Função de renderização otimizada
 */
export const createDebouncedRender = (renderFunc, delay = 300) => {
    return debounce(renderFunc, delay);
};

/**
 * Cria uma versão otimizada de função de renderização com throttle
 * @param {Function} renderFunc - Função de renderização
 * @param {number} limit - Limite em milissegundos (padrão: 300ms)
 * @returns {Function} Função de renderização otimizada
 */
export const createThrottledRender = (renderFunc, limit = 300) => {
    return throttle(renderFunc, limit);
};

/**
 * Cria uma versão otimizada de função de renderização com RAF
 * Ideal para renderizações que precisam ser sincronizadas com o frame
 * @param {Function} renderFunc - Função de renderização
 * @returns {Function} Função de renderização otimizada
 */
export const createRafRender = (renderFunc) => {
    return rafThrottle(renderFunc);
};

/**
 * Gerenciador de renderizações otimizadas
 * Mantém referências às versões otimizadas das funções
 */
class RenderOptimizer {
    constructor() {
        this.optimizedRenders = new Map();
        this.pendingRenders = new Set();
    }
    
    /**
     * Registra uma função de renderização otimizada
     * @param {string} name - Nome da função
     * @param {Function} renderFunc - Função de renderização
     * @param {string} type - Tipo de otimização ('debounce', 'throttle', 'raf')
     * @param {number} delay - Delay/limit em milissegundos
     */
    register(name, renderFunc, type = 'debounce', delay = 300) {
        let optimized;
        
        switch (type) {
            case 'throttle':
                optimized = createThrottledRender(renderFunc, delay);
                break;
            case 'raf':
                optimized = createRafRender(renderFunc);
                break;
            case 'debounce':
            default:
                optimized = createDebouncedRender(renderFunc, delay);
                break;
        }
        
        this.optimizedRenders.set(name, optimized);
        return optimized;
    }
    
    /**
     * Obtém uma função de renderização otimizada
     * @param {string} name - Nome da função
     * @returns {Function|null} Função otimizada ou null
     */
    get(name) {
        return this.optimizedRenders.get(name) || null;
    }
    
    /**
     * Executa uma renderização otimizada
     * @param {string} name - Nome da função
     * @param {...any} args - Argumentos para a função
     */
    render(name, ...args) {
        const optimized = this.get(name);
        if (optimized) {
            this.pendingRenders.add(name);
            optimized(...args);
            // Remove do set após um pequeno delay
            setTimeout(() => this.pendingRenders.delete(name), 100);
        }
    }
    
    /**
     * Força execução imediata de uma renderização (ignora otimização)
     * @param {string} name - Nome da função
     * @param {...any} args - Argumentos para a função
     */
    renderImmediate(name, ...args) {
        const original = this.originalFuncs?.get(name);
        if (original) {
            original(...args);
        }
    }
    
    /**
     * Cancela renderizações pendentes
     * @param {string} name - Nome da função (opcional, cancela todas se não especificado)
     */
    cancel(name = null) {
        if (name) {
            const optimized = this.get(name);
            if (optimized && optimized.cancel) {
                optimized.cancel();
            }
            this.pendingRenders.delete(name);
        } else {
            // Cancela todas
            this.optimizedRenders.forEach((optimized) => {
                if (optimized.cancel) {
                    optimized.cancel();
                }
            });
            this.pendingRenders.clear();
        }
    }
    
    /**
     * Verifica se há renderizações pendentes
     * @returns {boolean}
     */
    hasPending() {
        return this.pendingRenders.size > 0;
    }
}

// Instância singleton
export const renderOptimizer = new RenderOptimizer();

