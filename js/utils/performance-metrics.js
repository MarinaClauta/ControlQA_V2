/**
 * Sistema de métricas de performance
 */

const performanceMetrics = {
    pageLoadTime: null,
    timeToInteractive: null,
    firstContentfulPaint: null,
    largestContentfulPaint: null,
    cumulativeLayoutShift: 0,
    firstInputDelay: null,
    navigationTiming: null
};

/**
 * Inicializa o sistema de métricas de performance
 */
export function initPerformanceMetrics() {
    // Aguarda o carregamento completo da página
    if (document.readyState === 'complete') {
        collectPerformanceMetrics();
    } else {
        window.addEventListener('load', collectPerformanceMetrics);
    }
    
    // Coleta métricas de Web Vitals
    collectWebVitals();
}

/**
 * Coleta métricas de performance básicas
 */
function collectPerformanceMetrics() {
    if (!window.performance || !window.performance.timing) {
        return;
    }
    
    const timing = window.performance.timing;
    const navigation = window.performance.getEntriesByType('navigation')[0];
    
    if (navigation) {
        performanceMetrics.navigationTiming = {
            domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
            loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
            domInteractive: navigation.domInteractive - navigation.navigationStart,
            pageLoad: navigation.loadEventEnd - navigation.navigationStart
        };
    }
    
    performanceMetrics.pageLoadTime = timing.loadEventEnd - timing.navigationStart;
    
    // Log apenas em modo debug
    if (localStorage.getItem('controlqa_debug') === 'true') {
        console.log('Performance metrics:', performanceMetrics);
    }
}

/**
 * Coleta Web Vitals
 */
function collectWebVitals() {
    // Largest Contentful Paint (LCP)
    if ('PerformanceObserver' in window) {
        try {
            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const lastEntry = entries[entries.length - 1];
                performanceMetrics.largestContentfulPaint = lastEntry.renderTime || lastEntry.loadTime;
            });
            lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
        } catch (e) {
            // LCP não suportado
        }
        
        // First Input Delay (FID)
        try {
            const fidObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry) => {
                    if (!performanceMetrics.firstInputDelay) {
                        performanceMetrics.firstInputDelay = entry.processingStart - entry.startTime;
                    }
                });
            });
            fidObserver.observe({ entryTypes: ['first-input'] });
        } catch (e) {
            // FID não suportado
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
                performanceMetrics.cumulativeLayoutShift = clsValue;
            });
            clsObserver.observe({ entryTypes: ['layout-shift'] });
        } catch (e) {
            // CLS não suportado
        }
    }
}

/**
 * Obtém as métricas de performance coletadas
 */
export function getPerformanceMetrics() {
    return { ...performanceMetrics };
}

/**
 * Mede o tempo de execução de uma função
 * @param {Function} fn - Função a ser medida
 * @param {string} label - Label para identificação
 */
export function measurePerformance(fn, label = 'Function') {
    const start = performance.now();
    const result = fn();
    const end = performance.now();
    const duration = end - start;
    
    if (localStorage.getItem('controlqa_debug') === 'true') {
        console.log(`[Performance] ${label}: ${duration.toFixed(2)}ms`);
    }
    
    return result;
}

/**
 * Mede o tempo de execução de uma função assíncrona
 * @param {Function} asyncFn - Função assíncrona a ser medida
 * @param {string} label - Label para identificação
 */
export async function measureAsyncPerformance(asyncFn, label = 'Async Function') {
    const start = performance.now();
    const result = await asyncFn();
    const end = performance.now();
    const duration = end - start;
    
    if (localStorage.getItem('controlqa_debug') === 'true') {
        console.log(`[Performance] ${label}: ${duration.toFixed(2)}ms`);
    }
    
    return result;
}

