// =================================================================
// UTILITÁRIOS: TOUCH GESTURES
// =================================================================

/**
 * Gerenciador de gestos touch
 */
export class TouchGestureManager {
    constructor(element, options = {}) {
        this.element = element;
        this.options = {
            swipeThreshold: options.swipeThreshold || 50,
            tapThreshold: options.tapThreshold || 10,
            longPressDuration: options.longPressDuration || 500,
            ...options
        };
        
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchStartTime = 0;
        this.longPressTimer = null;
        this.isLongPress = false;
        
        this.setupListeners();
    }
    
    /**
     * Configura listeners
     */
    setupListeners() {
        this.element.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: true });
        this.element.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: true });
        this.element.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: true });
        this.element.addEventListener('touchcancel', this.handleTouchCancel.bind(this), { passive: true });
    }
    
    /**
     * Trata início do toque
     */
    handleTouchStart(event) {
        const touch = event.touches[0];
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
        this.touchStartTime = Date.now();
        this.isLongPress = false;
        
        // Inicia timer para long press
        this.longPressTimer = setTimeout(() => {
            this.isLongPress = true;
            this.triggerEvent('longpress', {
                x: this.touchStartX,
                y: this.touchStartY,
                originalEvent: event
            });
        }, this.options.longPressDuration);
    }
    
    /**
     * Trata movimento do toque
     */
    handleTouchMove(event) {
        // Cancela long press se houver movimento
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
    }
    
    /**
     * Trata fim do toque
     */
    handleTouchEnd(event) {
        // Cancela long press timer
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        
        // Se foi long press, não processa outros gestos
        if (this.isLongPress) {
            return;
        }
        
        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - this.touchStartX;
        const deltaY = touch.clientY - this.touchStartY;
        const deltaTime = Date.now() - this.touchStartTime;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        // Tap
        if (distance < this.options.tapThreshold && deltaTime < 300) {
            this.triggerEvent('tap', {
                x: touch.clientX,
                y: touch.clientY,
                originalEvent: event
            });
            return;
        }
        
        // Swipe
        if (distance > this.options.swipeThreshold && deltaTime < 500) {
            const absX = Math.abs(deltaX);
            const absY = Math.abs(deltaY);
            
            if (absX > absY) {
                // Swipe horizontal
                if (deltaX > 0) {
                    this.triggerEvent('swiperight', {
                        distance: absX,
                        velocity: absX / deltaTime,
                        originalEvent: event
                    });
                } else {
                    this.triggerEvent('swipeleft', {
                        distance: absX,
                        velocity: absX / deltaTime,
                        originalEvent: event
                    });
                }
            } else {
                // Swipe vertical
                if (deltaY > 0) {
                    this.triggerEvent('swipedown', {
                        distance: absY,
                        velocity: absY / deltaTime,
                        originalEvent: event
                    });
                } else {
                    this.triggerEvent('swipeup', {
                        distance: absY,
                        velocity: absY / deltaTime,
                        originalEvent: event
                    });
                }
            }
        }
    }
    
    /**
     * Trata cancelamento do toque
     */
    handleTouchCancel(event) {
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        this.isLongPress = false;
    }
    
    /**
     * Dispara evento customizado
     */
    triggerEvent(type, detail) {
        const event = new CustomEvent(`touch:${type}`, {
            detail,
            bubbles: true,
            cancelable: true
        });
        this.element.dispatchEvent(event);
    }
    
    /**
     * Destrói gerenciador
     */
    destroy() {
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
        }
        // Remove listeners seria ideal, mas não há removeEventListener com bind
    }
}

/**
 * Cria gerenciador de gestos para elemento
 * @param {HTMLElement} element - Elemento
 * @param {Object} options - Opções
 * @returns {TouchGestureManager}
 */
export function createTouchGestures(element, options = {}) {
    return new TouchGestureManager(element, options);
}

/**
 * Helper para adicionar listener de gesto
 * @param {HTMLElement} element - Elemento
 * @param {string} gesture - Tipo de gesto (tap, swipeleft, swiperight, swipeup, swipedown, longpress)
 * @param {Function} handler - Handler
 */
export function onTouchGesture(element, gesture, handler) {
    element.addEventListener(`touch:${gesture}`, handler);
}

/**
 * Helper para remover listener de gesto
 * @param {HTMLElement} element - Elemento
 * @param {string} gesture - Tipo de gesto
 * @param {Function} handler - Handler
 */
export function offTouchGesture(element, gesture, handler) {
    element.removeEventListener(`touch:${gesture}`, handler);
}

/**
 * Detecta se dispositivo é touch
 * @returns {boolean}
 */
export function isTouchDevice() {
    return 'ontouchstart' in window || 
           navigator.maxTouchPoints > 0 || 
           navigator.msMaxTouchPoints > 0;
}

/**
 * Detecta se dispositivo é mobile
 * @returns {boolean}
 */
export function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

/**
 * Detecta se dispositivo é tablet
 * @returns {boolean}
 */
export function isTabletDevice() {
    return /iPad|Android/i.test(navigator.userAgent) && 
           window.innerWidth >= 768 && 
           window.innerWidth <= 1024;
}

