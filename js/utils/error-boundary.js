// =================================================================
// MÓDULO: ERROR BOUNDARY (Captura erros de renderização)
// =================================================================

import { reportError } from './error-reporting.js';
import { logger } from './logger.js';

/**
 * Cria um error boundary para um elemento
 * @param {HTMLElement} element - Elemento a ser protegido
 * @param {Function} renderFn - Função de renderização
 * @param {Function} fallbackFn - Função de fallback (opcional)
 * @returns {Function} Função para limpar o boundary
 */
export const createErrorBoundary = (element, renderFn, fallbackFn = null) => {
    let isRendering = false;
    
    const safeRender = async () => {
        if (isRendering) return;
        
        try {
            isRendering = true;
            await renderFn();
        } catch (error) {
            logger.error('Erro na renderização:', error);
            reportError(error, {
                type: 'render_error',
                element: element.tagName,
                elementId: element.id
            });
            
            // Mostra fallback se disponível
            if (fallbackFn) {
                try {
                    await fallbackFn(error);
                } catch (fallbackError) {
                    logger.error('Erro no fallback:', fallbackError);
                    showErrorUI(element, error);
                }
            } else {
                showErrorUI(element, error);
            }
        } finally {
            isRendering = false;
        }
    };
    
    // Renderiza inicialmente
    safeRender();
    
    // Retorna função para re-renderizar
    return safeRender;
};

/**
 * Mostra UI de erro no elemento
 * @param {HTMLElement} element - Elemento
 * @param {Error} error - Erro
 */
const showErrorUI = (element, error) => {
    element.innerHTML = `
        <div class="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div class="flex items-center">
                <svg class="w-5 h-5 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <h3 class="text-red-800 font-semibold">Erro ao carregar conteúdo</h3>
            </div>
            <p class="text-red-600 mt-2 text-sm">${escapeHtml(error.message || 'Erro desconhecido')}</p>
            <button 
                onclick="location.reload()" 
                class="mt-3 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
            >
                Recarregar Página
            </button>
        </div>
    `;
};

/**
 * Escapa HTML para prevenir XSS
 * @param {string} str - String
 * @returns {string}
 */
const escapeHtml = (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
};

/**
 * Wrapper para funções de renderização com error boundary
 * @param {Function} renderFn - Função de renderização
 * @param {HTMLElement} container - Container onde renderizar
 * @param {Function} fallbackFn - Função de fallback (opcional)
 * @returns {Function} Função para renderizar
 */
export const withErrorBoundary = (renderFn, container, fallbackFn = null) => {
    return createErrorBoundary(container, renderFn, fallbackFn);
};

/**
 * Protege múltiplos elementos com error boundaries
 * @param {Array<{element: HTMLElement, renderFn: Function, fallbackFn?: Function}>} boundaries - Array de boundaries
 * @returns {Array<Function>} Array de funções de renderização
 */
export const createMultipleErrorBoundaries = (boundaries) => {
    return boundaries.map(({ element, renderFn, fallbackFn }) => {
        return createErrorBoundary(element, renderFn, fallbackFn);
    });
};

