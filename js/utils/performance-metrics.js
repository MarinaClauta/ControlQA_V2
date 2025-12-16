// =================================================================
// MÓDULO: MÉTRICAS DE PERFORMANCE
// =================================================================

import { analytics, AnalyticsEvents } from './analytics.js';
import { logger } from './logger.js';

/**
 * Métricas de performance coletadas
 */
class PerformanceMetrics {
    constructor() {
        this.metrics = {
            pageLoad: null,
            timeToInteractive: null,
            firstContentfulPaint: null,
            largestContentfulPaint: null,
            cumulativeLayoutShift: null,
            firstInputDelay: null,
            bundleSize: null,
            networkRequests: []
        };
        this.observers = [];
        this.enabled = true;
    }
    
    /**
     * Inicializa coleta de métricas
     */
    init() {
        if (!this.enabled) return;
        
        // Coleta métricas de carregamento de página
        this.collectPageLoadMetrics();
        
        // Coleta métricas de Web Vitals
        this.collectWebVitals();
        
        // Coleta métricas de recursos
        this.collectResourceMetrics();
        
        // Coleta métricas de navegação
        this.collectNavigationMetrics();
        
        logger.info('Métricas de performance inicializadas');
    }
    
    /**
     * Coleta métricas de carregamento de página
     */
    collectPageLoadMetrics() {
        if (typeof window === 'undefined' || !window.performance) return;
        
        window.addEventListener('load', () => {
            const perfData = window.performance.timing;
            const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
            const domContentLoaded = perfData.domContentLoadedEventEnd - perfData.navigationStart;
            
            this.metrics.pageLoad = pageLoadTime;
            this.metrics.domContentLoaded = domContentLoaded;
            
            // Rastreia no analytics
            analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                metric: 'page_load_time',
                value: pageLoadTime,
                unit: 'ms'
            });
            
            analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                metric: 'dom_content_loaded',
                value: domContentLoaded,
                unit: 'ms'
            });
            
            logger.debug('Métricas de carregamento coletadas', {
                pageLoad: pageLoadTime,
                domContentLoaded
            });
        });
    }
    
    /**
     * Coleta Web Vitals (Core Web Vitals)
     */
    collectWebVitals() {
        if (typeof window === 'undefined') return;
        
        // Largest Contentful Paint (LCP)
        try {
            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const lastEntry = entries[entries.length - 1];
                this.metrics.largestContentfulPaint = lastEntry.renderTime || lastEntry.loadTime;
                
                analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                    metric: 'lcp',
                    value: this.metrics.largestContentfulPaint,
                    unit: 'ms'
                });
            });
            lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
            this.observers.push(lcpObserver);
        } catch (e) {
            logger.warn('LCP não suportado:', e);
        }
        
        // First Input Delay (FID)
        try {
            const fidObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry) => {
                    this.metrics.firstInputDelay = entry.processingStart - entry.startTime;
                    
                    analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                        metric: 'fid',
                        value: this.metrics.firstInputDelay,
                        unit: 'ms'
                    });
                });
            });
            fidObserver.observe({ entryTypes: ['first-input'] });
            this.observers.push(fidObserver);
        } catch (e) {
            logger.warn('FID não suportado:', e);
        }
        
        // Cumulative Layout Shift (CLS)
        try {
            let clsValue = 0;
            const clsObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry) => {
                    if (!entry.hadRecentInput) {
                        clsValue += entry.value;
                    }
                });
                this.metrics.cumulativeLayoutShift = clsValue;
                
                analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                    metric: 'cls',
                    value: clsValue
                });
            });
            clsObserver.observe({ entryTypes: ['layout-shift'] });
            this.observers.push(clsObserver);
        } catch (e) {
            logger.warn('CLS não suportado:', e);
        }
        
        // First Contentful Paint (FCP)
        try {
            const fcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry) => {
                    if (entry.name === 'first-contentful-paint') {
                        this.metrics.firstContentfulPaint = entry.startTime;
                        
                        analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                            metric: 'fcp',
                            value: entry.startTime,
                            unit: 'ms'
                        });
                    }
                });
            });
            fcpObserver.observe({ entryTypes: ['paint'] });
            this.observers.push(fcpObserver);
        } catch (e) {
            logger.warn('FCP não suportado:', e);
        }
    }
    
    /**
     * Coleta métricas de recursos (tamanho de bundle, etc.)
     */
    collectResourceMetrics() {
        if (typeof window === 'undefined' || !window.performance) return;
        
        window.addEventListener('load', () => {
            const resources = window.performance.getEntriesByType('resource');
            let totalSize = 0;
            const resourceMetrics = [];
            
            resources.forEach((resource) => {
                const size = resource.transferSize || 0;
                totalSize += size;
                
                resourceMetrics.push({
                    name: resource.name,
                    type: resource.initiatorType,
                    size: size,
                    duration: resource.duration
                });
            });
            
            this.metrics.bundleSize = totalSize;
            this.metrics.networkRequests = resourceMetrics;
            
            // Rastreia tamanho total
            analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                metric: 'total_bundle_size',
                value: totalSize,
                unit: 'bytes'
            });
            
            logger.debug('Métricas de recursos coletadas', {
                totalSize,
                requestCount: resources.length
            });
        });
    }
    
    /**
     * Coleta métricas de navegação
     */
    collectNavigationMetrics() {
        if (typeof window === 'undefined' || !window.performance) return;
        
        const navTiming = window.performance.getEntriesByType('navigation')[0];
        if (!navTiming) return;
        
        const timeToInteractive = navTiming.domInteractive - navTiming.fetchStart;
        this.metrics.timeToInteractive = timeToInteractive;
        
        analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
            metric: 'tti',
            value: timeToInteractive,
            unit: 'ms'
        });
    }
    
    /**
     * Mede tempo de execução de uma função
     * @param {string} label - Label da operação
     * @param {Function} fn - Função a ser medida
     * @returns {Promise<*>} Resultado da função
     */
    async measureExecution(label, fn) {
        const start = performance.now();
        
        try {
            const result = await fn();
            const duration = performance.now() - start;
            
            analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                metric: 'execution_time',
                label,
                value: duration,
                unit: 'ms'
            });
            
            return result;
        } catch (error) {
            const duration = performance.now() - start;
            
            analytics.track(AnalyticsEvents.PERFORMANCE_METRIC, {
                metric: 'execution_time',
                label,
                value: duration,
                unit: 'ms',
                error: true
            });
            
            throw error;
        }
    }
    
    /**
     * Obtém todas as métricas coletadas
     * @returns {Object} Métricas
     */
    getMetrics() {
        return { ...this.metrics };
    }
    
    /**
     * Obtém resumo das métricas
     * @returns {Object} Resumo
     */
    getSummary() {
        return {
            pageLoad: this.metrics.pageLoad,
            timeToInteractive: this.metrics.timeToInteractive,
            firstContentfulPaint: this.metrics.firstContentfulPaint,
            largestContentfulPaint: this.metrics.largestContentfulPaint,
            cumulativeLayoutShift: this.metrics.cumulativeLayoutShift,
            firstInputDelay: this.metrics.firstInputDelay,
            bundleSize: this.metrics.bundleSize,
            networkRequestCount: this.metrics.networkRequests.length
        };
    }
    
    /**
     * Limpa observadores
     */
    cleanup() {
        this.observers.forEach(observer => {
            try {
                observer.disconnect();
            } catch (e) {
                // Ignora erros
            }
        });
        this.observers = [];
    }
}

// Instância singleton
export const performanceMetrics = new PerformanceMetrics();

/**
 * Inicializa métricas de performance
 */
export const initPerformanceMetrics = () => {
    performanceMetrics.init();
};

