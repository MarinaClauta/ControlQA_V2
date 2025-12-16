// =================================================================
// MÓDULO: ERROR REPORTING (Preparado para Sentry e outros serviços)
// =================================================================

import { logger } from './logger.js';
import { analytics } from './analytics.js';

/**
 * Configuração de error reporting
 */
// Detecta ambiente (browser-safe)
const getEnvironment = () => {
    if (typeof window !== 'undefined') {
        // Verifica se está em localhost ou staging
        const hostname = window.location.hostname;
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.includes('staging')) {
            return 'development';
        }
        return 'production';
    }
    return 'development';
};

const reportingConfig = {
    enabled: true,
    service: null, // 'sentry', 'firebase', 'custom', null
    dsn: null, // DSN do serviço (ex: Sentry DSN)
    environment: getEnvironment(),
    release: null, // Versão da aplicação
    sampleRate: 1.0, // Taxa de amostragem (0.0 a 1.0)
    beforeSend: null // Função para filtrar/modificar erros antes de enviar
};

/**
 * Serviços de error reporting disponíveis
 */
const ReportingServices = {
    SENTRY: 'sentry',
    FIREBASE: 'firebase',
    CUSTOM: 'custom',
    NONE: null
};

/**
 * Inicializa error reporting
 * @param {Object} config - Configuração
 * @param {string} config.service - Serviço ('sentry', 'firebase', 'custom', null)
 * @param {string} config.dsn - DSN do serviço
 * @param {string} config.environment - Ambiente (development, production)
 * @param {string} config.release - Versão da aplicação
 * @param {number} config.sampleRate - Taxa de amostragem (0.0 a 1.0)
 * @param {Function} config.beforeSend - Função para filtrar erros
 */
export const initErrorReporting = (config = {}) => {
    Object.assign(reportingConfig, config);
    
    if (!reportingConfig.enabled || !reportingConfig.service) {
        logger.info('Error reporting desabilitado ou não configurado');
        return;
    }
    
    switch (reportingConfig.service) {
        case ReportingServices.SENTRY:
            initSentry();
            break;
        case ReportingServices.FIREBASE:
            initFirebaseErrorReporting();
            break;
        case ReportingServices.CUSTOM:
            logger.info('Error reporting customizado configurado');
            break;
        default:
            logger.warn('Serviço de error reporting desconhecido:', reportingConfig.service);
    }
};

/**
 * Inicializa Sentry (quando disponível)
 */
const initSentry = () => {
    // Verifica se Sentry está disponível
    if (typeof window !== 'undefined' && window.Sentry) {
        try {
            window.Sentry.init({
                dsn: reportingConfig.dsn,
                environment: reportingConfig.environment,
                release: reportingConfig.release,
                tracesSampleRate: reportingConfig.sampleRate,
                beforeSend: reportingConfig.beforeSend || ((event, hint) => {
                    // Filtra erros conhecidos que não precisam ser reportados
                    if (event.exception) {
                        const error = hint.originalException || hint.syntheticException;
                        if (error && shouldIgnoreError(error)) {
                            return null; // Não reporta
                        }
                    }
                    return event;
                })
            });
            
            logger.info('Sentry inicializado com sucesso');
        } catch (error) {
            logger.error('Erro ao inicializar Sentry:', error);
        }
    } else {
        logger.warn('Sentry não está disponível. Adicione o script do Sentry no HTML.');
    }
};

/**
 * Inicializa Firebase Error Reporting (quando disponível)
 */
const initFirebaseErrorReporting = () => {
    // Verifica se Firebase está disponível
    if (typeof window !== 'undefined' && window.firebase) {
        try {
            // Firebase Error Reporting é configurado automaticamente
            // quando Firebase Analytics está configurado
            logger.info('Firebase Error Reporting configurado');
        } catch (error) {
            logger.error('Erro ao configurar Firebase Error Reporting:', error);
        }
    } else {
        logger.warn('Firebase não está disponível.');
    }
};

/**
 * Verifica se erro deve ser ignorado
 * @param {Error} error - Erro
 * @returns {boolean}
 */
const shouldIgnoreError = (error) => {
    // Ignora erros conhecidos que não precisam ser reportados
    const ignoredMessages = [
        'ResizeObserver loop limit exceeded',
        'Non-Error promise rejection captured',
        'Script error',
        'Network request failed',
        'Failed to fetch'
    ];
    
    return ignoredMessages.some(msg => error.message?.includes(msg));
};

/**
 * Reporta erro para serviço configurado
 * @param {Error|Object} error - Erro ou objeto de erro
 * @param {Object} context - Contexto adicional
 */
export const reportError = (error, context = {}) => {
    if (!reportingConfig.enabled) return;
    
    // Log local
    logger.error('Erro reportado:', error, context);
    
    // Rastreia no analytics
    analytics.trackError(error instanceof Error ? error : new Error(String(error)), context);
    
    // Reporta para serviço configurado
    if (reportingConfig.service === ReportingServices.SENTRY && window.Sentry) {
        try {
            window.Sentry.captureException(error, {
                contexts: {
                    custom: context
                }
            });
        } catch (e) {
            logger.error('Erro ao reportar para Sentry:', e);
        }
    } else if (reportingConfig.service === ReportingServices.FIREBASE && window.firebase) {
        try {
            // Firebase Error Reporting via Analytics
            if (window.firebase.analytics) {
                window.firebase.analytics().logEvent('exception', {
                    description: error.message || String(error),
                    fatal: false,
                    ...context
                });
            }
        } catch (e) {
            logger.error('Erro ao reportar para Firebase:', e);
        }
    } else if (reportingConfig.service === ReportingServices.CUSTOM && reportingConfig.beforeSend) {
        // Serviço customizado
        try {
            reportingConfig.beforeSend(error, context);
        } catch (e) {
            logger.error('Erro ao reportar para serviço customizado:', e);
        }
    }
};

/**
 * Reporta mensagem para serviço configurado
 * @param {string} message - Mensagem
 * @param {string} level - Nível ('info', 'warning', 'error')
 * @param {Object} context - Contexto adicional
 */
export const reportMessage = (message, level = 'info', context = {}) => {
    if (!reportingConfig.enabled) return;
    
    if (reportingConfig.service === ReportingServices.SENTRY && window.Sentry) {
        try {
            window.Sentry.captureMessage(message, {
                level: level === 'error' ? 'error' : level === 'warning' ? 'warning' : 'info',
                contexts: {
                    custom: context
                }
            });
        } catch (e) {
            logger.error('Erro ao reportar mensagem para Sentry:', e);
        }
    }
};

/**
 * Adiciona contexto ao usuário atual
 * @param {Object} userContext - Contexto do usuário
 */
export const setUserContext = (userContext) => {
    if (reportingConfig.service === ReportingServices.SENTRY && window.Sentry) {
        try {
            window.Sentry.setUser(userContext);
        } catch (e) {
            logger.error('Erro ao definir contexto de usuário no Sentry:', e);
        }
    }
};

/**
 * Adiciona breadcrumb (rastro de navegação)
 * @param {string} message - Mensagem
 * @param {string} category - Categoria
 * @param {Object} data - Dados adicionais
 */
export const addBreadcrumb = (message, category = 'default', data = {}) => {
    if (reportingConfig.service === ReportingServices.SENTRY && window.Sentry) {
        try {
            window.Sentry.addBreadcrumb({
                message,
                category,
                data,
                level: 'info',
                timestamp: Date.now() / 1000
            });
        } catch (e) {
            logger.error('Erro ao adicionar breadcrumb no Sentry:', e);
        }
    }
};

/**
 * Habilita/desabilita error reporting
 * @param {boolean} enabled
 */
export const setErrorReportingEnabled = (enabled) => {
    reportingConfig.enabled = enabled;
    logger.info(`Error reporting ${enabled ? 'habilitado' : 'desabilitado'}`);
};

/**
 * Obtém configuração atual
 * @returns {Object} Configuração
 */
export const getErrorReportingConfig = () => {
    return { ...reportingConfig };
};

// Exporta serviços disponíveis
export { ReportingServices };

