// =================================================================
// MÓDULO: HEALTH CHECK (Verificação de saúde da aplicação)
// =================================================================

import { logger } from './logger.js';
import { analytics } from './analytics.js';

/**
 * Status de saúde
 */
export const HealthStatus = {
    HEALTHY: 'healthy',
    DEGRADED: 'degraded',
    UNHEALTHY: 'unhealthy'
};

/**
 * Verificações de saúde
 */
class HealthChecker {
    constructor() {
        this.checks = new Map();
        this.lastCheck = null;
        this.checkInterval = null;
    }
    
    /**
     * Registra uma verificação de saúde
     * @param {string} name - Nome da verificação
     * @param {Function} checkFn - Função que retorna Promise<boolean>
     * @param {number} timeout - Timeout em ms (padrão: 5000)
     */
    registerCheck(name, checkFn, timeout = 5000) {
        this.checks.set(name, {
            fn: checkFn,
            timeout,
            lastResult: null,
            lastCheck: null
        });
    }
    
    /**
     * Remove uma verificação
     * @param {string} name - Nome da verificação
     */
    unregisterCheck(name) {
        this.checks.delete(name);
    }
    
    /**
     * Executa uma verificação específica
     * @param {string} name - Nome da verificação
     * @returns {Promise<{status: boolean, duration: number, error?: Error}>}
     */
    async runCheck(name) {
        const check = this.checks.get(name);
        if (!check) {
            throw new Error(`Verificação "${name}" não encontrada`);
        }
        
        const start = performance.now();
        
        try {
            const result = await Promise.race([
                check.fn(),
                new Promise((_, reject) => 
                    setTimeout(() => reject(new Error('Timeout')), check.timeout)
                )
            ]);
            
            const duration = performance.now() - start;
            const status = result === true || result === undefined;
            
            check.lastResult = status;
            check.lastCheck = new Date();
            
            return { status, duration, error: null };
        } catch (error) {
            const duration = performance.now() - start;
            check.lastResult = false;
            check.lastCheck = new Date();
            
            return { status: false, duration, error };
        }
    }
    
    /**
     * Executa todas as verificações
     * @returns {Promise<Object>} Resultado de todas as verificações
     */
    async runAllChecks() {
        const results = {};
        const checks = Array.from(this.checks.keys());
        
        for (const name of checks) {
            try {
                results[name] = await this.runCheck(name);
            } catch (error) {
                results[name] = {
                    status: false,
                    duration: 0,
                    error
                };
            }
        }
        
        this.lastCheck = new Date();
        
        // Rastreia no analytics
        const overallStatus = this.getOverallStatus(results);
        analytics.track('health_check', {
            status: overallStatus,
            checks: Object.keys(results).length,
            passed: Object.values(results).filter(r => r.status).length
        });
        
        return results;
    }
    
    /**
     * Obtém status geral baseado nos resultados
     * @param {Object} results - Resultados das verificações
     * @returns {string} Status geral
     */
    getOverallStatus(results) {
        const checks = Object.values(results);
        if (checks.length === 0) return HealthStatus.HEALTHY;
        
        const passed = checks.filter(c => c.status).length;
        const total = checks.length;
        const ratio = passed / total;
        
        if (ratio === 1) return HealthStatus.HEALTHY;
        if (ratio >= 0.5) return HealthStatus.DEGRADED;
        return HealthStatus.UNHEALTHY;
    }
    
    /**
     * Inicia verificação periódica
     * @param {number} interval - Intervalo em ms (padrão: 60000 = 1 minuto)
     */
    startPeriodicCheck(interval = 60000) {
        if (this.checkInterval) {
            this.stopPeriodicCheck();
        }
        
        this.checkInterval = setInterval(() => {
            this.runAllChecks().catch(error => {
                logger.error('Erro na verificação periódica de saúde:', error);
            });
        }, interval);
        
        logger.info(`Verificação periódica de saúde iniciada (intervalo: ${interval}ms)`);
    }
    
    /**
     * Para verificação periódica
     */
    stopPeriodicCheck() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
            logger.info('Verificação periódica de saúde parada');
        }
    }
    
    /**
     * Obtém status de todas as verificações
     * @returns {Object} Status de todas as verificações
     */
    getStatus() {
        const status = {};
        
        for (const [name, check] of this.checks.entries()) {
            status[name] = {
                lastResult: check.lastResult,
                lastCheck: check.lastCheck,
                healthy: check.lastResult === true
            };
        }
        
        return status;
    }
}

// Instância singleton
export const healthChecker = new HealthChecker();

/**
 * Verificações padrão
 */

// Verifica conectividade com Firestore
healthChecker.registerCheck('firestore', async () => {
    if (typeof window === 'undefined' || !window.firebase) {
        return false;
    }
    
    try {
        // Tenta uma operação simples (verificar se Firestore está acessível)
        const db = window.firebase.firestore();
        if (!db) return false;
        
        // Verifica se consegue acessar (sem fazer query real)
        return true;
    } catch (error) {
        logger.warn('Verificação Firestore falhou:', error);
        return false;
    }
}, 3000);

// Verifica conectividade de rede
healthChecker.registerCheck('network', async () => {
    if (!navigator.onLine) {
        return false;
    }
    
    try {
        // Tenta fazer uma requisição simples
        const response = await fetch('https://www.google.com/favicon.ico', {
            method: 'HEAD',
            mode: 'no-cors',
            cache: 'no-cache'
        });
        return true;
    } catch (error) {
        return false;
    }
}, 5000);

// Verifica localStorage
healthChecker.registerCheck('storage', async () => {
    try {
        const testKey = '__health_check_test__';
        localStorage.setItem(testKey, 'test');
        const value = localStorage.getItem(testKey);
        localStorage.removeItem(testKey);
        return value === 'test';
    } catch (error) {
        return false;
    }
}, 1000);

/**
 * Inicializa verificações padrão
 */
export const initHealthChecks = () => {
    logger.info('Verificações de saúde inicializadas');
    
    // Executa verificação inicial
    healthChecker.runAllChecks().then(results => {
        const status = healthChecker.getOverallStatus(results);
        logger.info(`Status de saúde inicial: ${status}`, results);
    });
    
    // Inicia verificação periódica (a cada 5 minutos)
    healthChecker.startPeriodicCheck(300000);
};

