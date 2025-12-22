// =================================================================
// UTILITÁRIOS: GERENCIAMENTO DE SESSÃO
// =================================================================

/**
 * Gerenciador de sessão com timeout configurável
 */
export class SessionManager {
    constructor(options = {}) {
        this.timeoutMs = options.timeoutMs || 30 * 60 * 1000; // 30 minutos padrão
        this.warningMs = options.warningMs || 5 * 60 * 1000; // Aviso 5 minutos antes
        this.onTimeout = options.onTimeout || null;
        this.onWarning = options.onWarning || null;
        this.activityEvents = options.activityEvents || ['mousedown', 'keydown', 'scroll', 'touchstart'];
        this.lastActivity = Date.now();
        this.timeoutId = null;
        this.warningId = null;
        this.isActive = true;
        
        this.setupActivityTracking();
        this.setupMultiTabLogout();
        this.resetTimeout();
    }
    
    /**
     * Configura rastreamento de atividade
     */
    setupActivityTracking() {
        this.activityEvents.forEach(event => {
            document.addEventListener(event, () => {
                this.updateActivity();
            }, { passive: true });
        });
    }
    
    /**
     * Atualiza última atividade
     */
    updateActivity() {
        if (!this.isActive) return;
        
        this.lastActivity = Date.now();
        this.resetTimeout();
    }
    
    /**
     * Reseta timeout
     */
    resetTimeout() {
        this.clearTimeouts();
        
        if (!this.isActive) return;
        
        // Timeout de aviso
        const timeUntilWarning = this.timeoutMs - this.warningMs;
        if (timeUntilWarning > 0) {
            this.warningId = setTimeout(() => {
                if (this.onWarning) {
                    this.onWarning(this.warningMs / 1000 / 60); // Minutos restantes
                }
            }, timeUntilWarning);
        }
        
        // Timeout principal
        this.timeoutId = setTimeout(() => {
            this.handleTimeout();
        }, this.timeoutMs);
    }
    
    /**
     * Limpa timeouts
     */
    clearTimeouts() {
        if (this.timeoutId) {
            clearTimeout(this.timeoutId);
            this.timeoutId = null;
        }
        if (this.warningId) {
            clearTimeout(this.warningId);
            this.warningId = null;
        }
    }
    
    /**
     * Trata timeout
     */
    handleTimeout() {
        this.isActive = false;
        this.clearTimeouts();
        
        if (this.onTimeout) {
            this.onTimeout();
        } else {
            // Comportamento padrão: logout
            this.logout();
        }
    }
    
    /**
     * Faz logout
     */
    async logout() {
        // Notifica outras abas
        this.broadcastLogout();
        
        // Limpa sessão local
        localStorage.removeItem('controlqa_session');
        sessionStorage.clear();
        
        // Redireciona para login
        if (window.authService && window.authService.signOut) {
            await window.authService.signOut();
        }
        
        window.location.href = '/';
    }
    
    /**
     * Estende sessão
     */
    extendSession() {
        this.updateActivity();
    }
    
    /**
     * Obtém tempo restante até timeout
     * @returns {number} Milissegundos restantes
     */
    getTimeRemaining() {
        if (!this.isActive) return 0;
        
        const elapsed = Date.now() - this.lastActivity;
        return Math.max(0, this.timeoutMs - elapsed);
    }
    
    /**
     * Obtém tempo restante em minutos
     * @returns {number} Minutos restantes
     */
    getTimeRemainingMinutes() {
        return Math.ceil(this.getTimeRemaining() / 1000 / 60);
    }
    
    /**
     * Pausa sessão (útil durante operações longas)
     */
    pause() {
        this.clearTimeouts();
    }
    
    /**
     * Retoma sessão
     */
    resume() {
        if (this.isActive) {
            this.resetTimeout();
        }
    }
    
    /**
     * Destrói gerenciador
     */
    destroy() {
        this.clearTimeouts();
        this.isActive = false;
    }
    
    /**
     * Configura logout em múltiplas abas
     */
    setupMultiTabLogout() {
        // Usa BroadcastChannel se disponível (mais eficiente)
        if (typeof BroadcastChannel !== 'undefined') {
            this.broadcastChannel = new BroadcastChannel('controlqa_session');
            
            this.broadcastChannel.onmessage = (event) => {
                if (event.data.type === 'logout') {
                    this.handleLogoutFromOtherTab();
                } else if (event.data.type === 'activity') {
                    // Sincroniza atividade entre abas
                    this.lastActivity = Math.max(this.lastActivity, event.data.timestamp);
                }
            };
        } else {
            // Fallback: usa storage events
            window.addEventListener('storage', (event) => {
                if (event.key === 'controlqa_logout' && event.newValue) {
                    this.handleLogoutFromOtherTab();
                }
            });
        }
        
        // Escuta logout via localStorage
        window.addEventListener('storage', (event) => {
            if (event.key === 'controlqa_logout' && event.newValue) {
                this.handleLogoutFromOtherTab();
            }
        });
    }
    
    /**
     * Trata logout de outra aba
     */
    handleLogoutFromOtherTab() {
        this.isActive = false;
        this.clearTimeouts();
        
        // Mostra mensagem e redireciona
        if (window.mostrarModalAviso) {
            window.mostrarModalAviso('Você foi desconectado em outra aba.', 'Sessão encerrada');
        }
        
        setTimeout(() => {
            window.location.href = '/';
        }, 2000);
    }
    
    /**
     * Transmite logout para outras abas
     */
    broadcastLogout() {
        // Via BroadcastChannel
        if (this.broadcastChannel) {
            this.broadcastChannel.postMessage({ type: 'logout' });
        }
        
        // Via localStorage (fallback)
        localStorage.setItem('controlqa_logout', Date.now().toString());
        setTimeout(() => {
            localStorage.removeItem('controlqa_logout');
        }, 1000);
    }
    
    /**
     * Transmite atividade para outras abas
     */
    broadcastActivity() {
        if (this.broadcastChannel) {
            this.broadcastChannel.postMessage({
                type: 'activity',
                timestamp: this.lastActivity
            });
        }
    }
}

/**
 * Instância singleton global
 */
let globalSessionManager = null;

/**
 * Inicializa gerenciador de sessão global
 * @param {Object} options - Opções
 * @returns {SessionManager}
 */
export function initSessionManager(options = {}) {
    if (globalSessionManager) {
        globalSessionManager.destroy();
    }
    
    globalSessionManager = new SessionManager(options);
    return globalSessionManager;
}

/**
 * Obtém gerenciador de sessão global
 * @returns {SessionManager|null}
 */
export function getSessionManager() {
    return globalSessionManager;
}

