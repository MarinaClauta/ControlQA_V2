/**
 * Sistema de reporte de erros
 * Preparado para integração com Sentry ou Firebase Crashlytics
 */

let errorReportingConfig = {
    enabled: false,
    service: null, // 'sentry' | 'firebase' | null
    environment: 'development',
    release: '1.0.0'
};

/**
 * Inicializa o sistema de reporte de erros
 * @param {Object} config - Configuração do error reporting
 */
export function initErrorReporting(config = {}) {
    errorReportingConfig = { ...errorReportingConfig, ...config };
    
    if (!errorReportingConfig.enabled) {
        return;
    }
    
    // Captura erros não tratados
    window.addEventListener('error', (event) => {
        reportError({
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            error: event.error,
            type: 'error'
        });
    });
    
    // Captura promessas rejeitadas
    window.addEventListener('unhandledrejection', (event) => {
        reportError({
            message: event.reason?.message || String(event.reason || 'Unhandled promise rejection'),
            error: event.reason,
            type: 'unhandledrejection'
        });
    });
}

/**
 * Reporta um erro
 * @param {Object} errorInfo - Informações do erro
 */
export function reportError(errorInfo) {
    if (!errorReportingConfig.enabled) {
        return;
    }
    
    const errorData = {
        message: errorInfo.message || 'Unknown error',
        filename: errorInfo.filename || 'unknown',
        lineno: errorInfo.lineno || 0,
        colno: errorInfo.colno || 0,
        stack: errorInfo.error?.stack || '',
        type: errorInfo.type || 'error',
        environment: errorReportingConfig.environment,
        release: errorReportingConfig.release,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href
    };
    
    // Log no console em desenvolvimento
    if (errorReportingConfig.environment === 'development') {
        console.error('Error reported:', errorData);
    }
    
    // Aqui você pode integrar com Sentry, Firebase Crashlytics, etc.
    if (errorReportingConfig.service === 'sentry') {
        // Integração com Sentry seria feita aqui
        // Sentry.captureException(errorInfo.error || new Error(errorInfo.message));
    } else if (errorReportingConfig.service === 'firebase') {
        // Integração com Firebase Crashlytics seria feita aqui
        // logError(errorInfo.error || new Error(errorInfo.message));
    }
    
    // Em produção, você pode enviar para um endpoint de log
    // fetch('/api/errors', { method: 'POST', body: JSON.stringify(errorData) });
}

