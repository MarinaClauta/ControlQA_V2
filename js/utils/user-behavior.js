// =================================================================
// MÓDULO: ANÁLISE DE COMPORTAMENTO DO USUÁRIO
// =================================================================

import { analytics, AnalyticsEvents } from './analytics.js';
import { logger } from './logger.js';

/**
 * Análise de comportamento do usuário
 */
class UserBehaviorAnalyzer {
    constructor() {
        this.sessions = new Map();
        this.events = [];
        this.pageViews = [];
        this.userJourney = [];
        this.enabled = true;
        this.sessionId = this.generateSessionId();
        this.sessionStartTime = Date.now();
        
        // Inicializa tracking
        this.initTracking();
    }
    
    /**
     * Gera ID único de sessão
     * @returns {string} Session ID
     */
    generateSessionId() {
        return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    /**
     * Inicializa tracking de comportamento
     */
    initTracking() {
        if (!this.enabled) return;
        
        // Track page view
        this.trackPageView();
        
        // Track clicks
        this.trackClicks();
        
        // Track scroll
        this.trackScroll();
        
        // Track time on page
        this.trackTimeOnPage();
        
        // Track form interactions
        this.trackFormInteractions();
        
        logger.info('User behavior tracking inicializado');
    }
    
    /**
     * Rastreia visualização de página
     */
    trackPageView() {
        const pageView = {
            url: window.location.href,
            path: window.location.pathname,
            timestamp: new Date().toISOString(),
            referrer: document.referrer,
            sessionId: this.sessionId
        };
        
        this.pageViews.push(pageView);
        
        analytics.track('page_view', {
            path: pageView.path,
            referrer: pageView.referrer
        });
        
        // Mantém apenas últimos 50 page views
        if (this.pageViews.length > 50) {
            this.pageViews.shift();
        }
    }
    
    /**
     * Rastreia cliques
     */
    trackClicks() {
        document.addEventListener('click', (event) => {
            const target = event.target;
            const clickData = {
                element: target.tagName,
                id: target.id || null,
                className: target.className || null,
                text: target.textContent?.substring(0, 50) || null,
                href: target.href || null,
                timestamp: new Date().toISOString(),
                sessionId: this.sessionId
            };
            
            // Rastreia apenas cliques importantes (botões, links, etc.)
            if (target.tagName === 'BUTTON' || 
                target.tagName === 'A' || 
                target.closest('button') || 
                target.closest('a')) {
                
                analytics.track('click', {
                    element: clickData.element,
                    id: clickData.id,
                    text: clickData.text?.substring(0, 30)
                });
            }
        }, { passive: true });
    }
    
    /**
     * Rastreia scroll
     */
    trackScroll() {
        let lastScrollTime = Date.now();
        let maxScroll = 0;
        
        const trackScroll = () => {
            const scrollPercent = Math.round(
                (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
            );
            
            if (scrollPercent > maxScroll) {
                maxScroll = scrollPercent;
            }
            
            // Rastreia apenas a cada 25% de scroll
            if (scrollPercent >= 25 && maxScroll < 30) {
                analytics.track('scroll', {
                    percent: 25
                });
            } else if (scrollPercent >= 50 && maxScroll < 55) {
                analytics.track('scroll', {
                    percent: 50
                });
            } else if (scrollPercent >= 75 && maxScroll < 80) {
                analytics.track('scroll', {
                    percent: 75
                });
            } else if (scrollPercent >= 90 && maxScroll < 95) {
                analytics.track('scroll', {
                    percent: 90
                });
            }
        };
        
        window.addEventListener('scroll', trackScroll, { passive: true });
    }
    
    /**
     * Rastreia tempo na página
     */
    trackTimeOnPage() {
        let startTime = Date.now();
        
        // Rastreia a cada 30 segundos
        const interval = setInterval(() => {
            const timeOnPage = Math.round((Date.now() - startTime) / 1000);
            
            analytics.track('time_on_page', {
                seconds: timeOnPage
            });
        }, 30000);
        
        // Limpa ao sair da página
        window.addEventListener('beforeunload', () => {
            clearInterval(interval);
            const totalTime = Math.round((Date.now() - startTime) / 1000);
            analytics.track('page_exit', {
                totalSeconds: totalTime
            });
        });
    }
    
    /**
     * Rastreia interações com formulários
     */
    trackFormInteractions() {
        document.addEventListener('focus', (event) => {
            const target = event.target;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
                analytics.track('form_focus', {
                    field: target.name || target.id || 'unknown'
                });
            }
        }, true);
        
        document.addEventListener('blur', (event) => {
            const target = event.target;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
                analytics.track('form_blur', {
                    field: target.name || target.id || 'unknown'
                });
            }
        }, true);
    }
    
    /**
     * Rastreia jornada do usuário (user journey)
     * @param {string} action - Ação realizada
     * @param {Object} context - Contexto adicional
     */
    trackUserJourney(action, context = {}) {
        const step = {
            action,
            context,
            timestamp: new Date().toISOString(),
            sessionId: this.sessionId,
            url: window.location.href
        };
        
        this.userJourney.push(step);
        
        // Mantém apenas últimos 100 passos
        if (this.userJourney.length > 100) {
            this.userJourney.shift();
        }
        
        analytics.track('user_journey', {
            action,
            ...context
        });
    }
    
    /**
     * Obtém jornada do usuário
     * @returns {Array} Jornada
     */
    getUserJourney() {
        return [...this.userJourney];
    }
    
    /**
     * Obtém estatísticas de comportamento
     * @returns {Object} Estatísticas
     */
    getBehaviorStats() {
        const sessionDuration = Math.round((Date.now() - this.sessionStartTime) / 1000);
        
        return {
            sessionId: this.sessionId,
            sessionDuration,
            pageViews: this.pageViews.length,
            journeySteps: this.userJourney.length,
            lastPageView: this.pageViews[this.pageViews.length - 1] || null
        };
    }
    
    /**
     * Exporta dados de comportamento
     * @returns {Object} Dados exportados
     */
    exportBehaviorData() {
        return {
            sessionId: this.sessionId,
            sessionStart: new Date(this.sessionStartTime).toISOString(),
            pageViews: this.pageViews,
            userJourney: this.userJourney,
            stats: this.getBehaviorStats()
        };
    }
}

// Instância singleton
export const userBehaviorAnalyzer = new UserBehaviorAnalyzer();

/**
 * Inicializa análise de comportamento
 */
export const initUserBehaviorTracking = () => {
    // Já inicializado no construtor
    logger.info('User behavior tracking ativo');
};

