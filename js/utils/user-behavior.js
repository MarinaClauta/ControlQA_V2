/**
 * Sistema de rastreamento de comportamento do usuário
 * Preparado para integração com analytics (Google Analytics, Mixpanel, etc.)
 */

let behaviorTrackingConfig = {
    enabled: true,
    service: null, // 'ga' | 'mixpanel' | null
    trackPageViews: true,
    trackClicks: false,
    trackErrors: true
};

const trackedEvents = [];

/**
 * Inicializa o rastreamento de comportamento do usuário
 */
export function initUserBehaviorTracking(config = {}) {
    behaviorTrackingConfig = { ...behaviorTrackingConfig, ...config };
    
    if (!behaviorTrackingConfig.enabled) {
        return;
    }
    
    // Rastreia visualizações de página
    if (behaviorTrackingConfig.trackPageViews) {
        trackPageView(window.location.pathname);
        
        // Observa mudanças de rota (se houver SPA routing)
        let lastPath = window.location.pathname;
        setInterval(() => {
            if (window.location.pathname !== lastPath) {
                lastPath = window.location.pathname;
                trackPageView(lastPath);
            }
        }, 1000);
    }
    
    // Rastreia cliques em elementos importantes
    if (behaviorTrackingConfig.trackClicks) {
        document.addEventListener('click', (event) => {
            const target = event.target;
            if (target.matches('button, a, [role="button"]')) {
                trackEvent('click', {
                    element: target.tagName,
                    text: target.textContent?.trim().substring(0, 50),
                    id: target.id,
                    className: target.className
                });
            }
        });
    }
    
    // Rastreia erros
    if (behaviorTrackingConfig.trackErrors) {
        window.addEventListener('error', (event) => {
            trackEvent('error', {
                message: event.message,
                filename: event.filename,
                lineno: event.lineno
            });
        });
    }
}

/**
 * Rastreia uma visualização de página
 * @param {string} path - Caminho da página
 */
export function trackPageView(path) {
    const event = {
        type: 'pageview',
        path,
        timestamp: new Date().toISOString()
    };
    
    trackedEvents.push(event);
    
    // Integração com Google Analytics seria feita aqui
    if (behaviorTrackingConfig.service === 'ga' && window.gtag) {
        window.gtag('config', 'GA_MEASUREMENT_ID', {
            page_path: path
        });
    }
    
    // Log apenas em modo debug
    if (localStorage.getItem('controlqa_debug') === 'true') {
        console.log('[Analytics] Page view:', path);
    }
}

/**
 * Rastreia um evento customizado
 * @param {string} eventName - Nome do evento
 * @param {Object} eventData - Dados do evento
 */
export function trackEvent(eventName, eventData = {}) {
    const event = {
        type: 'event',
        name: eventName,
        data: eventData,
        timestamp: new Date().toISOString()
    };
    
    trackedEvents.push(event);
    
    // Integração com Google Analytics seria feita aqui
    if (behaviorTrackingConfig.service === 'ga' && window.gtag) {
        window.gtag('event', eventName, eventData);
    }
    
    // Log apenas em modo debug
    if (localStorage.getItem('controlqa_debug') === 'true') {
        console.log('[Analytics] Event:', eventName, eventData);
    }
}

/**
 * Obtém os eventos rastreados
 */
export function getTrackedEvents() {
    return [...trackedEvents];
}

/**
 * Limpa os eventos rastreados
 */
export function clearTrackedEvents() {
    trackedEvents.length = 0;
}

