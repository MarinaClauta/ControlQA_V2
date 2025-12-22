// =================================================================
// UTILITÁRIOS: RESPONSIVIDADE
// =================================================================

/**
 * Breakpoints do Tailwind (padrão)
 */
export const Breakpoints = {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536
};

/**
 * Gerenciador de responsividade
 */
export class ResponsiveManager {
    constructor(options = {}) {
        this.breakpoints = options.breakpoints || Breakpoints;
        this.currentBreakpoint = this.getCurrentBreakpoint();
        this.listeners = new Map();
        
        this.setupResizeListener();
    }
    
    /**
     * Obtém breakpoint atual
     * @returns {string} Nome do breakpoint
     */
    getCurrentBreakpoint() {
        const width = window.innerWidth;
        
        if (width >= this.breakpoints['2xl']) return '2xl';
        if (width >= this.breakpoints.xl) return 'xl';
        if (width >= this.breakpoints.lg) return 'lg';
        if (width >= this.breakpoints.md) return 'md';
        if (width >= this.breakpoints.sm) return 'sm';
        return 'xs';
    }
    
    /**
     * Verifica se está em breakpoint específico ou maior
     * @param {string} breakpoint - Nome do breakpoint
     * @returns {boolean}
     */
    isAtLeast(breakpoint) {
        const order = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
        const currentIndex = order.indexOf(this.currentBreakpoint);
        const targetIndex = order.indexOf(breakpoint);
        return currentIndex >= targetIndex;
    }
    
    /**
     * Verifica se está em breakpoint específico ou menor
     * @param {string} breakpoint - Nome do breakpoint
     * @returns {boolean}
     */
    isAtMost(breakpoint) {
        const order = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
        const currentIndex = order.indexOf(this.currentBreakpoint);
        const targetIndex = order.indexOf(breakpoint);
        return currentIndex <= targetIndex;
    }
    
    /**
     * Verifica se está exatamente em breakpoint
     * @param {string} breakpoint - Nome do breakpoint
     * @returns {boolean}
     */
    isExactly(breakpoint) {
        return this.currentBreakpoint === breakpoint;
    }
    
    /**
     * Obtém largura atual
     * @returns {number}
     */
    getWidth() {
        return window.innerWidth;
    }
    
    /**
     * Obtém altura atual
     * @returns {number}
     */
    getHeight() {
        return window.innerHeight;
    }
    
    /**
     * Configura listener de resize
     */
    setupResizeListener() {
        let resizeTimer;
        
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                const newBreakpoint = this.getCurrentBreakpoint();
                
                if (newBreakpoint !== this.currentBreakpoint) {
                    const oldBreakpoint = this.currentBreakpoint;
                    this.currentBreakpoint = newBreakpoint;
                    
                    // Dispara eventos de mudança
                    this.listeners.forEach((listener, id) => {
                        listener({
                            breakpoint: newBreakpoint,
                            oldBreakpoint,
                            width: this.getWidth(),
                            height: this.getHeight()
                        });
                    });
                }
            }, 150); // Debounce
        });
    }
    
    /**
     * Adiciona listener de mudança de breakpoint
     * @param {Function} callback - Callback
     * @returns {string} ID do listener
     */
    onBreakpointChange(callback) {
        const id = `listener-${Date.now()}-${Math.random()}`;
        this.listeners.set(id, callback);
        return id;
    }
    
    /**
     * Remove listener
     * @param {string} id - ID do listener
     */
    removeListener(id) {
        this.listeners.delete(id);
    }
    
    /**
     * Destrói gerenciador
     */
    destroy() {
        this.listeners.clear();
    }
}

/**
 * Instância singleton global
 */
let globalResponsiveManager = null;

/**
 * Obtém ou cria gerenciador responsivo global
 * @returns {ResponsiveManager}
 */
export function getResponsiveManager() {
    if (!globalResponsiveManager) {
        globalResponsiveManager = new ResponsiveManager();
    }
    return globalResponsiveManager;
}

/**
 * Helper para verificar se é mobile
 * @returns {boolean}
 */
export function isMobile() {
    return getResponsiveManager().isAtMost('md');
}

/**
 * Helper para verificar se é tablet
 * @returns {boolean}
 */
export function isTablet() {
    const manager = getResponsiveManager();
    return manager.isExactly('md') || manager.isExactly('lg');
}

/**
 * Helper para verificar se é desktop
 * @returns {boolean}
 */
export function isDesktop() {
    return getResponsiveManager().isAtLeast('lg');
}

/**
 * Aplica classes responsivas a elemento
 * @param {HTMLElement} element - Elemento
 * @param {Object} classes - Classes por breakpoint
 */
export function applyResponsiveClasses(element, classes) {
    const manager = getResponsiveManager();
    
    // Remove classes antigas
    Object.values(classes).forEach(cls => {
        if (typeof cls === 'string') {
            element.classList.remove(cls);
        } else if (Array.isArray(cls)) {
            cls.forEach(c => element.classList.remove(c));
        }
    });
    
    // Aplica classes do breakpoint atual
    const currentClasses = classes[manager.currentBreakpoint] || classes.default || [];
    if (typeof currentClasses === 'string') {
        element.classList.add(currentClasses);
    } else if (Array.isArray(currentClasses)) {
        currentClasses.forEach(cls => element.classList.add(cls));
    }
}

/**
 * Oculta elemento em breakpoints específicos
 * @param {HTMLElement} element - Elemento
 * @param {string[]} breakpoints - Breakpoints para ocultar
 */
export function hideOnBreakpoints(element, breakpoints) {
    const manager = getResponsiveManager();
    
    if (breakpoints.includes(manager.currentBreakpoint)) {
        element.classList.add('hidden');
    } else {
        element.classList.remove('hidden');
    }
}

/**
 * Mostra elemento apenas em breakpoints específicos
 * @param {HTMLElement} element - Elemento
 * @param {string[]} breakpoints - Breakpoints para mostrar
 */
export function showOnBreakpoints(element, breakpoints) {
    const manager = getResponsiveManager();
    
    if (breakpoints.includes(manager.currentBreakpoint)) {
        element.classList.remove('hidden');
    } else {
        element.classList.add('hidden');
    }
}

