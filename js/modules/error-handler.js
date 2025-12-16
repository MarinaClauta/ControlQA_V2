// =================================================================
// MÓDULO: TRATAMENTO DE ERROS CENTRALIZADO
// =================================================================

/**
 * Tipos de erro conhecidos
 */
export const ErrorTypes = {
    NETWORK: 'NETWORK',
    PERMISSION: 'PERMISSION',
    VALIDATION: 'VALIDATION',
    NOT_FOUND: 'NOT_FOUND',
    UNKNOWN: 'UNKNOWN'
};

/**
 * Handler centralizado de erros
 * @param {Error} error - Erro capturado
 * @param {Object} context - Contexto adicional (opcional)
 * @returns {Object} Informações do erro processado
 */
export const handleError = (error, context = {}) => {
    const errorInfo = {
        message: error.message || 'Erro desconhecido',
        type: ErrorTypes.UNKNOWN,
        context,
        timestamp: new Date().toISOString(),
        stack: error.stack
    };
    
    // Classifica o tipo de erro
    if (error.code === 'permission-denied' || error.code === 'PERMISSION_DENIED') {
        errorInfo.type = ErrorTypes.PERMISSION;
        errorInfo.userMessage = 'Você não tem permissão para realizar esta ação.';
    } else if (error.code === 'not-found' || error.message?.includes('não encontrado')) {
        errorInfo.type = ErrorTypes.NOT_FOUND;
        errorInfo.userMessage = 'Recurso não encontrado.';
    } else if (error.code === 'network-request-failed' || error.message?.includes('network')) {
        errorInfo.type = ErrorTypes.NETWORK;
        errorInfo.userMessage = 'Erro de conexão. Verifique sua internet.';
    } else if (error.message?.includes('validação') || error.message?.includes('inválido')) {
        errorInfo.type = ErrorTypes.VALIDATION;
        errorInfo.userMessage = error.message;
    } else {
        errorInfo.userMessage = 'Ocorreu um erro inesperado. Tente novamente.';
    }
    
    // Log do erro (apenas em desenvolvimento ou se configurado)
    if (localStorage.getItem('controlqa_debug') === 'true') {
        console.error('Erro capturado:', errorInfo);
    }
    
    return errorInfo;
};

/**
 * Wrapper para funções assíncronas com tratamento de erro
 * @param {Function} asyncFn - Função assíncrona a ser executada
 * @param {Object} context - Contexto adicional
 * @returns {Promise} Promise que resolve com o resultado ou rejeita com erro processado
 */
export const withErrorHandling = async (asyncFn, context = {}) => {
    try {
        return await asyncFn();
    } catch (error) {
        const errorInfo = handleError(error, context);
        throw errorInfo;
    }
};

/**
 * Handler global de erros não capturados
 */
export const setupGlobalErrorHandler = () => {
    // Handler para erros síncronos
    window.addEventListener('error', (event) => {
        const errorInfo = handleError(event.error || new Error(event.message), {
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno
        });
        
        // Integra com error reporting se disponível
        if (typeof window !== 'undefined' && window.reportError) {
            try {
                window.reportError(event.error || new Error(event.message), {
                    filename: event.filename,
                    lineno: event.lineno,
                    colno: event.colno
                });
            } catch (e) {
                // Ignora erros no error reporting
            }
        }
    });
    
    // Handler para promessas rejeitadas
    window.addEventListener('unhandledrejection', (event) => {
        const errorInfo = handleError(event.reason || new Error('Promise rejeitada'), {
            type: 'unhandledrejection'
        });
        
        // Integra com error reporting se disponível
        if (typeof window !== 'undefined' && window.reportError) {
            try {
                window.reportError(event.reason || new Error('Promise rejeitada'), {
                    type: 'unhandledrejection'
                });
            } catch (e) {
                // Ignora erros no error reporting
            }
        }
        
        // Previne que o erro apareça no console (opcional)
        // event.preventDefault();
    });
};

