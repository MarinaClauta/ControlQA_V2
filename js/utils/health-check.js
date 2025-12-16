/**
 * Sistema de health checks para monitorar a saúde da aplicação
 */

let healthCheckInterval = null;
const healthChecks = [];

/**
 * Inicializa os health checks
 */
export function initHealthChecks() {
    // Verifica se o Firestore está acessível
    registerHealthCheck('firestore', async () => {
        try {
            if (window.firestoreService) {
                // Tenta uma operação simples
                return { status: 'healthy', message: 'Firestore service available' };
            }
            return { status: 'unhealthy', message: 'Firestore service not initialized' };
        } catch (error) {
            return { status: 'unhealthy', message: error.message };
        }
    });
    
    // Verifica se o Auth está acessível
    registerHealthCheck('auth', async () => {
        try {
            if (window.authService) {
                return { status: 'healthy', message: 'Auth service available' };
            }
            return { status: 'unhealthy', message: 'Auth service not initialized' };
        } catch (error) {
            return { status: 'unhealthy', message: error.message };
        }
    });
    
    // Verifica conectividade
    registerHealthCheck('connectivity', async () => {
        try {
            const online = navigator.onLine;
            return {
                status: online ? 'healthy' : 'unhealthy',
                message: online ? 'Online' : 'Offline'
            };
        } catch (error) {
            return { status: 'unhealthy', message: error.message };
        }
    });
    
    // Executa health checks a cada 30 segundos
    if (healthCheckInterval) {
        clearInterval(healthCheckInterval);
    }
    
    healthCheckInterval = setInterval(async () => {
        await runHealthChecks();
    }, 30000);
    
    // Executa imediatamente
    runHealthChecks();
}

/**
 * Registra um health check
 * @param {string} name - Nome do health check
 * @param {Function} checkFn - Função que retorna { status: 'healthy'|'unhealthy', message: string }
 */
export function registerHealthCheck(name, checkFn) {
    healthChecks.push({ name, checkFn });
}

/**
 * Executa todos os health checks
 */
async function runHealthChecks() {
    const results = {};
    
    for (const { name, checkFn } of healthChecks) {
        try {
            results[name] = await checkFn();
        } catch (error) {
            results[name] = {
                status: 'unhealthy',
                message: error.message
            };
        }
    }
    
    // Log apenas se houver problemas
    const unhealthy = Object.entries(results).filter(([_, result]) => result.status === 'unhealthy');
    if (unhealthy.length > 0 && localStorage.getItem('controlqa_debug') === 'true') {
        console.warn('Health check issues:', unhealthy);
    }
    
    return results;
}

/**
 * Obtém o status atual dos health checks
 */
export async function getHealthStatus() {
    return await runHealthChecks();
}

