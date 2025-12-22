// =================================================================
// SISTEMA DE LOGGING ESTRUTURADO
// =================================================================

/**
 * Níveis de log
 */
export const LogLevel = {
    DEBUG: 'debug',
    INFO: 'info',
    WARN: 'warn',
    ERROR: 'error'
};

/**
 * Configuração do logger
 */
const loggerConfig = {
    level: localStorage.getItem('controlqa_log_level') || 'info',
    enableConsole: true,
    enableStorage: false,
    maxStorageLogs: 100
};

/**
 * Ordem de prioridade dos níveis
 */
const levelPriority = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3
};

/**
 * Verifica se deve logar baseado no nível
 * @param {string} level - Nível do log
 * @returns {boolean}
 */
const shouldLog = (level) => {
    return levelPriority[level] >= levelPriority[loggerConfig.level];
};

/**
 * Formata log estruturado
 * @param {string} level - Nível do log
 * @param {string} message - Mensagem
 * @param {Object} context - Contexto adicional
 * @returns {Object} Log estruturado
 */
const formatLog = (level, message, context = {}) => {
    return {
        timestamp: new Date().toISOString(),
        level,
        message,
        context: {
            ...context,
            userAgent: navigator.userAgent,
            url: window.location.href
        }
    };
};

/**
 * Armazena log no localStorage (se habilitado)
 * @param {Object} log - Log estruturado
 */
const storeLog = (log) => {
    if (!loggerConfig.enableStorage) return;
    
    try {
        const logs = JSON.parse(localStorage.getItem('controlqa_logs') || '[]');
        logs.push(log);
        
        // Mantém apenas os últimos N logs
        if (logs.length > loggerConfig.maxStorageLogs) {
            logs.shift();
        }
        
        localStorage.setItem('controlqa_logs', JSON.stringify(logs));
    } catch (error) {
        console.warn('Erro ao armazenar log:', error);
    }
};

/**
 * Logger principal
 */
class Logger {
    /**
     * Log de debug
     * @param {string} message - Mensagem
     * @param {Object} context - Contexto
     */
    debug(message, context = {}) {
        if (!shouldLog(LogLevel.DEBUG)) return;
        
        const log = formatLog(LogLevel.DEBUG, message, context);
        
        if (loggerConfig.enableConsole) {
            console.debug(`[DEBUG] ${message}`, context);
        }
        
        storeLog(log);
    }
    
    /**
     * Log de informação
     * @param {string} message - Mensagem
     * @param {Object} context - Contexto
     */
    info(message, context = {}) {
        if (!shouldLog(LogLevel.INFO)) return;
        
        const log = formatLog(LogLevel.INFO, message, context);
        
        if (loggerConfig.enableConsole) {
            console.info(`[INFO] ${message}`, context);
        }
        
        storeLog(log);
    }
    
    /**
     * Log de aviso
     * @param {string} message - Mensagem
     * @param {Object} context - Contexto
     */
    warn(message, context = {}) {
        if (!shouldLog(LogLevel.WARN)) return;
        
        const log = formatLog(LogLevel.WARN, message, context);
        
        if (loggerConfig.enableConsole) {
            console.warn(`[WARN] ${message}`, context);
        }
        
        storeLog(log);
    }
    
    /**
     * Log de erro
     * @param {string} message - Mensagem
     * @param {Error|Object} error - Erro ou contexto
     * @param {Object} context - Contexto adicional
     */
    error(message, error = {}, context = {}) {
        if (!shouldLog(LogLevel.ERROR)) return;
        
        const errorContext = error instanceof Error
            ? {
                error: {
                    name: error.name,
                    message: error.message,
                    stack: error.stack
                },
                ...context
            }
            : { ...error, ...context };
        
        const log = formatLog(LogLevel.ERROR, message, errorContext);
        
        if (loggerConfig.enableConsole) {
            console.error(`[ERROR] ${message}`, errorContext);
        }
        
        storeLog(log);
        
        // Aqui você pode integrar com serviço de monitoramento (Sentry, etc.)
        // Exemplo: Sentry.captureException(error);
    }
    
    /**
     * Define nível de log
     * @param {string} level - Nível (debug, info, warn, error)
     */
    setLevel(level) {
        if (levelPriority.hasOwnProperty(level)) {
            loggerConfig.level = level;
            localStorage.setItem('controlqa_log_level', level);
        }
    }
    
    /**
     * Habilita/desabilita console
     * @param {boolean} enable
     */
    setConsoleEnabled(enable) {
        loggerConfig.enableConsole = enable;
    }
    
    /**
     * Habilita/desabilita armazenamento
     * @param {boolean} enable
     */
    setStorageEnabled(enable) {
        loggerConfig.enableStorage = enable;
    }
    
    /**
     * Obtém logs armazenados
     * @returns {Array} Logs
     */
    getStoredLogs() {
        try {
            return JSON.parse(localStorage.getItem('controlqa_logs') || '[]');
        } catch (error) {
            return [];
        }
    }
    
    /**
     * Limpa logs armazenados
     */
    clearStoredLogs() {
        localStorage.removeItem('controlqa_logs');
    }
    
    /**
     * Exporta logs para download
     */
    exportLogs() {
        const logs = this.getStoredLogs();
        const dataStr = JSON.stringify(logs, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `logs-${new Date().toISOString()}.json`;
        link.click();
        URL.revokeObjectURL(url);
    }
}

// Instância singleton
export const logger = new Logger();

/**
 * Helper para log de performance
 * @param {string} label - Label da operação
 * @param {Function} fn - Função a ser medida
 * @returns {Promise<*>} Resultado da função
 */
export const logPerformance = async (label, fn) => {
    const start = performance.now();
    logger.debug(`Iniciando: ${label}`);
    
    try {
        const result = await fn();
        const duration = performance.now() - start;
        logger.info(`Concluído: ${label}`, { duration: `${duration.toFixed(2)}ms` });
        return result;
    } catch (error) {
        const duration = performance.now() - start;
        logger.error(`Erro em: ${label}`, error, { duration: `${duration.toFixed(2)}ms` });
        throw error;
    }
};

