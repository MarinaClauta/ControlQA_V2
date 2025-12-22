// =================================================================
// SISTEMA DE ANALYTICS E MONITORAMENTO
// =================================================================

import { logger } from './logger.js';

/**
 * Eventos rastreados
 */
export const AnalyticsEvents = {
    // Autenticação
    LOGIN: 'login',
    LOGOUT: 'logout',
    SIGNUP: 'signup',
    
    // Sprints
    SPRINT_CREATED: 'sprint_created',
    SPRINT_UPDATED: 'sprint_updated',
    SPRINT_DELETED: 'sprint_deleted',
    SPRINT_VIEWED: 'sprint_viewed',
    
    // Tarefas
    TASK_CREATED: 'task_created',
    TASK_UPDATED: 'task_updated',
    TASK_DELETED: 'task_deleted',
    
    // Cenários
    SCENARIO_CREATED: 'scenario_created',
    SCENARIO_UPDATED: 'scenario_updated',
    SCENARIO_DELETED: 'scenario_deleted',
    
    // Navegação
    VIEW_CHANGED: 'view_changed',
    MODAL_OPENED: 'modal_opened',
    MODAL_CLOSED: 'modal_closed',
    
    // Erros
    ERROR_OCCURRED: 'error_occurred',
    
    // Performance
    PERFORMANCE_METRIC: 'performance_metric'
};

/**
 * Gerenciador de Analytics
 */
class Analytics {
    constructor() {
        this.events = [];
        this.enabled = localStorage.getItem('controlqa_analytics') !== 'false';
        this.userId = null;
    }
    
    /**
     * Define ID do usuário
     * @param {string} userId - ID do usuário
     */
    setUserId(userId) {
        this.userId = userId;
    }
    
    /**
     * Habilita/desabilita analytics
     * @param {boolean} enabled
     */
    setEnabled(enabled) {
        this.enabled = enabled;
        localStorage.setItem('controlqa_analytics', enabled ? 'true' : 'false');
    }
    
    /**
     * Registra um evento
     * @param {string} eventName - Nome do evento
     * @param {Object} properties - Propriedades do evento
     */
    track(eventName, properties = {}) {
        if (!this.enabled) return;
        
        const event = {
            name: eventName,
            properties: {
                ...properties,
                userId: this.userId,
                timestamp: new Date().toISOString(),
                page: window.location.pathname
            }
        };
        
        this.events.push(event);
        
        // Log do evento
        logger.debug(`Analytics: ${eventName}`, properties);
        
        // Integra com Firebase Analytics se disponível
        if (typeof window !== 'undefined' && window.firebase && window.firebase.analytics) {
            try {
                window.firebase.analytics().logEvent(eventName, properties);
            } catch (error) {
                logger.warn('Erro ao enviar evento para Firebase Analytics:', error);
            }
        }
        
        // Aqui você pode integrar com outros serviços (Google Analytics, etc.)
        // Exemplo: gtag('event', eventName, properties);
        
        // Mantém apenas últimos 100 eventos em memória
        if (this.events.length > 100) {
            this.events.shift();
        }
    }
    
    /**
     * Registra tempo de carregamento de página
     * @param {string} pageName - Nome da página
     * @param {number} loadTime - Tempo de carregamento em ms
     */
    trackPageLoad(pageName, loadTime) {
        this.track(AnalyticsEvents.PERFORMANCE_METRIC, {
            metric: 'page_load_time',
            page: pageName,
            value: loadTime
        });
    }
    
    /**
     * Registra erro
     * @param {Error} error - Erro
     * @param {Object} context - Contexto
     */
    trackError(error, context = {}) {
        this.track(AnalyticsEvents.ERROR_OCCURRED, {
            error_name: error.name,
            error_message: error.message,
            error_stack: error.stack,
            ...context
        });
    }
    
    /**
     * Obtém eventos registrados
     * @returns {Array} Eventos
     */
    getEvents() {
        return [...this.events];
    }
    
    /**
     * Limpa eventos
     */
    clearEvents() {
        this.events = [];
    }
    
    /**
     * Exporta eventos para download
     */
    exportEvents() {
        const dataStr = JSON.stringify(this.events, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `analytics-${new Date().toISOString()}.json`;
        link.click();
        URL.revokeObjectURL(url);
    }
}

// Instância singleton
export const analytics = new Analytics();

/**
 * Helper para rastrear tempo de execução
 * @param {string} eventName - Nome do evento
 * @param {Function} fn - Função a ser executada
 * @returns {Promise<*>} Resultado da função
 */
export const trackExecution = async (eventName, fn) => {
    const start = performance.now();
    
    try {
        const result = await fn();
        const duration = performance.now() - start;
        
        analytics.track(eventName, {
            duration,
            success: true
        });
        
        return result;
    } catch (error) {
        const duration = performance.now() - start;
        
        analytics.track(eventName, {
            duration,
            success: false,
            error: error.message
        });
        
        throw error;
    }
};

