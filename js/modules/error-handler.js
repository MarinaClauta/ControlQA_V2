/**
 * Sistema de tratamento de erros global
 */

let globalErrorHandler = null;

/**
 * Configura o handler global de erros
 */
export function setupGlobalErrorHandler() {
    // Handler para erros não capturados
    window.addEventListener('error', (event) => {
        handleError({
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            error: event.error,
            type: 'error'
        });
    });
    
    // Handler para promessas rejeitadas
    window.addEventListener('unhandledrejection', (event) => {
        handleError({
            message: event.reason?.message || String(event.reason || 'Unhandled promise rejection'),
            error: event.reason,
            type: 'unhandledrejection'
        });
    });
    
    // Handler customizado
    if (window.reportError) {
        globalErrorHandler = window.reportError;
    }
}

/**
 * Trata um erro
 * @param {Object|Error} error - Erro a ser tratado
 */
export function handleError(error) {
    const errorInfo = error instanceof Error 
        ? {
            message: error.message,
            stack: error.stack,
            name: error.name,
            error: error
        }
        : error;
    
    // Log no console
    console.error('Error handled:', errorInfo);
    
    // Reporta erro se disponível
    if (globalErrorHandler) {
        globalErrorHandler(errorInfo);
    } else if (window.reportError) {
        window.reportError(errorInfo);
    }
    
    // Mostra notificação ao usuário se disponível
    if (window.mostrarModalErro) {
        const message = errorInfo.message || 'Ocorreu um erro inesperado';
        window.mostrarModalErro(message);
    } else if (window.showMessage) {
        const message = errorInfo.message || 'Ocorreu um erro inesperado';
        window.showMessage(message, true);
    }
}

/**
 * Wrapper para funções com tratamento de erro
 * @param {Function} fn - Função a ser envolvida
 * @param {string} context - Contexto da função (para logs)
 * @returns {Function} Função envolvida com tratamento de erro
 */
export function withErrorHandling(fn, context = 'Unknown') {
    return function executedFunction(...args) {
        try {
            const result = fn.apply(this, args);
            
            // Se for uma Promise, adiciona tratamento de erro
            if (result && typeof result.then === 'function') {
                return result.catch((error) => {
                    handleError({
                        message: `Error in ${context}: ${error.message}`,
                        error,
                        context,
                        type: 'async'
                    });
                    throw error;
                });
            }
            
            return result;
        } catch (error) {
            handleError({
                message: `Error in ${context}: ${error.message}`,
                error,
                context,
                type: 'sync'
            });
            throw error;
        }
    };
}

/**
 * Wrapper para funções assíncronas com tratamento de erro
 * @param {Function} asyncFn - Função assíncrona a ser envolvida
 * @param {string} context - Contexto da função (para logs)
 * @returns {Function} Função assíncrona envolvida com tratamento de erro
 */
export function withAsyncErrorHandling(asyncFn, context = 'Unknown') {
    return async function executedFunction(...args) {
        try {
            return await asyncFn.apply(this, args);
        } catch (error) {
            handleError({
                message: `Error in ${context}: ${error.message}`,
                error,
                context,
                type: 'async'
            });
            throw error;
        }
    };
}

