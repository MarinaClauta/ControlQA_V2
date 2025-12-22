// =================================================================
// MÓDULO: VALIDAÇÃO DE SERVIÇOS
// =================================================================

import { logger } from './logger.js';

/**
 * Valida se serviços estão inicializados
 * @param {Object} services - Objeto com serviços
 * @param {Array<string>} requiredServices - Lista de serviços obrigatórios
 * @returns {boolean} True se todos os serviços estão disponíveis
 */
export function validateServices(services, requiredServices = []) {
    const missing = [];
    
    for (const serviceName of requiredServices) {
        if (!services[serviceName]) {
            missing.push(serviceName);
        }
    }
    
    if (missing.length > 0) {
        logger.error('Serviços não inicializados:', missing);
        return false;
    }
    
    return true;
}

/**
 * Garante que serviços estão disponíveis, lança erro se não estiverem
 * @param {Object} services - Objeto com serviços
 * @param {Array<string>} requiredServices - Lista de serviços obrigatórios
 * @throws {Error} Se algum serviço não estiver disponível
 */
export function ensureServices(services, requiredServices = []) {
    if (!validateServices(services, requiredServices)) {
        throw new Error(`Serviços obrigatórios não inicializados: ${requiredServices.join(', ')}`);
    }
}

/**
 * Cria wrapper que valida serviços antes de executar função
 * @param {Function} fn - Função a ser executada
 * @param {Array<string>} requiredServices - Serviços obrigatórios
 * @returns {Function} Função wrapper
 */
export function withServiceValidation(fn, requiredServices = []) {
    return function(...args) {
        // Assume que o primeiro argumento é um objeto de dependências
        const dependencies = args[0] || {};
        
        ensureServices(dependencies, requiredServices);
        
        return fn.apply(this, args);
    };
}

/**
 * Verifica se serviço está disponível e retorna ou lança erro
 * @param {Object} service - Serviço a verificar
 * @param {string} serviceName - Nome do serviço
 * @returns {Object} Serviço se disponível
 * @throws {Error} Se serviço não estiver disponível
 */
export function requireService(service, serviceName) {
    if (!service) {
        throw new Error(`Serviço ${serviceName} não está disponível. Certifique-se de que foi inicializado em js/main.js`);
    }
    return service;
}

