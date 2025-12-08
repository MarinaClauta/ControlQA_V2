// =================================================================
// SCRIPT DE TESTES AUTOMATIZADOS - Control QA V2
// =================================================================

/**
 * Execute este script no console do navegador após carregar a aplicação
 * 
 * Uso:
 * 1. Abra a aplicação no navegador
 * 2. Abra o console (F12)
 * 3. Execute: import('./tests/manual/executar-testes.js')
 * 4. Execute: runAllTests()
 */

import { 
    showButtonLoading,
    hideButtonLoading,
    toastSuccess,
    toastError,
    createFormValidator,
    ValidationRules,
    logger,
    analytics,
    debounce,
    throttle,
    loadingStateManager,
    queryOptimizer,
    appConfig,
    i18n
} from '../../js/utils/index.js';

/**
 * Resultados dos testes
 */
const testResults = {
    passed: 0,
    failed: 0,
    tests: []
};

/**
 * Registra resultado de teste
 */
function recordTest(name, passed, message = '') {
    testResults.tests.push({ name, passed, message });
    if (passed) {
        testResults.passed++;
        console.log(`✅ ${name}`);
    } else {
        testResults.failed++;
        console.error(`❌ ${name}: ${message}`);
    }
}

/**
 * Teste 1: Code Splitting
 */
async function testCodeSplitting() {
    try {
        const { loadSprintsModule, loadTasksModule } = await import('../../js/modules/code-splitting.js');
        
        // Testa carregamento
        const sprintsModule = await loadSprintsModule();
        recordTest('Code Splitting - Carregar módulo sprints', !!sprintsModule);
        
        const tasksModule = await loadTasksModule();
        recordTest('Code Splitting - Carregar módulo tasks', !!tasksModule);
        
        // Testa cache (segunda chamada deve ser mais rápida)
        const start = performance.now();
        await loadSprintsModule();
        const duration = performance.now() - start;
        recordTest('Code Splitting - Cache funcionando', duration < 10, `Duração: ${duration}ms`);
        
    } catch (error) {
        recordTest('Code Splitting', false, error.message);
    }
}

/**
 * Teste 2: Error Handling
 */
function testErrorHandling() {
    try {
        const { handleError, ErrorTypes } = require('../../js/modules/error-handler.js');
        
        // Testa classificação de erros
        const networkError = new Error('network-request-failed');
        networkError.code = 'network-request-failed';
        const errorInfo = handleError(networkError);
        recordTest('Error Handling - Classificação de rede', errorInfo.type === ErrorTypes.NETWORK);
        
        const permissionError = new Error('permission-denied');
        permissionError.code = 'permission-denied';
        const permErrorInfo = handleError(permissionError);
        recordTest('Error Handling - Classificação de permissão', permErrorInfo.type === ErrorTypes.PERMISSION);
        
    } catch (error) {
        recordTest('Error Handling', false, error.message);
    }
}

/**
 * Teste 3: Loading States
 */
async function testLoadingStates() {
    try {
        // Cria elemento de teste
        const testElement = document.createElement('div');
        testElement.id = 'test-loading-element';
        testElement.style.cssText = 'position: relative; width: 200px; height: 100px; background: white;';
        document.body.appendChild(testElement);
        
        // Testa loading
        const loadingId = loadingStateManager.show('test-loading-element', { text: 'Testando...' });
        recordTest('Loading States - Mostrar loading', !!loadingId);
        
        await new Promise(resolve => setTimeout(resolve, 500));
        
        loadingStateManager.hide(loadingId);
        recordTest('Loading States - Esconder loading', !loadingStateManager.isActive('test-loading-element'));
        
        // Limpa
        document.body.removeChild(testElement);
        
    } catch (error) {
        recordTest('Loading States', false, error.message);
    }
}

/**
 * Teste 4: Toast Notifications
 */
function testToastNotifications() {
    try {
        toastSuccess('Teste de sucesso');
        recordTest('Toast - Success', true);
        
        toastError('Teste de erro');
        recordTest('Toast - Error', true);
        
        toastWarning('Teste de aviso');
        recordTest('Toast - Warning', true);
        
        toastInfo('Teste informativo');
        recordTest('Toast - Info', true);
        
    } catch (error) {
        recordTest('Toast Notifications', false, error.message);
    }
}

/**
 * Teste 5: Validação de Formulários
 */
function testFormValidation() {
    try {
        // Cria formulário de teste
        const form = document.createElement('form');
        form.id = 'test-form-validation';
        const input = document.createElement('input');
        input.id = 'test-field';
        input.name = 'test-field';
        form.appendChild(input);
        document.body.appendChild(form);
        
        const validator = createFormValidator('test-form-validation', {
            'test-field': [
                ValidationRules.required,
                ValidationRules.minLength(3)
            ]
        });
        
        // Testa validação vazia
        const isValidEmpty = !validator.validate();
        recordTest('Form Validation - Campo vazio inválido', isValidEmpty);
        
        // Testa validação com valor curto
        input.value = 'ab';
        const isValidShort = !validator.validate();
        recordTest('Form Validation - Valor curto inválido', isValidShort);
        
        // Testa validação válida
        input.value = 'abc';
        const isValid = validator.validate();
        recordTest('Form Validation - Valor válido', isValid);
        
        // Limpa
        document.body.removeChild(form);
        
    } catch (error) {
        recordTest('Form Validation', false, error.message);
    }
}

/**
 * Teste 6: Performance (Debounce/Throttle)
 */
function testPerformance() {
    try {
        let callCount = 0;
        
        // Testa debounce
        const debouncedFn = debounce(() => {
            callCount++;
        }, 100);
        
        // Chama múltiplas vezes
        for (let i = 0; i < 10; i++) {
            debouncedFn();
        }
        
        // Aguarda execução
        return new Promise(resolve => {
            setTimeout(() => {
                recordTest('Performance - Debounce', callCount === 1, `Chamadas: ${callCount}`);
                
                // Testa throttle
                callCount = 0;
                const throttledFn = throttle(() => {
                    callCount++;
                }, 100);
                
                // Chama múltiplas vezes
                for (let i = 0; i < 10; i++) {
                    throttledFn();
                }
                
                setTimeout(() => {
                    recordTest('Performance - Throttle', callCount <= 2, `Chamadas: ${callCount}`);
                    resolve();
                }, 200);
            }, 200);
        });
        
    } catch (error) {
        recordTest('Performance', false, error.message);
        return Promise.resolve();
    }
}

/**
 * Teste 7: Configuração
 */
function testConfig() {
    try {
        const originalValue = appConfig.get('debounceDelay');
        appConfig.set('debounceDelay', 500);
        const newValue = appConfig.get('debounceDelay');
        recordTest('Config - Get/Set', newValue === 500);
        
        // Restaura
        appConfig.set('debounceDelay', originalValue);
        
    } catch (error) {
        recordTest('Config', false, error.message);
    }
}

/**
 * Teste 8: i18n
 */
function testI18n() {
    try {
        const ptText = i18n.t('common.save');
        i18n.setLocale('en-US');
        const enText = i18n.t('common.save');
        
        recordTest('i18n - Tradução', ptText !== enText, `PT: ${ptText}, EN: ${enText}`);
        
        // Restaura
        i18n.setLocale('pt-BR');
        
    } catch (error) {
        recordTest('i18n', false, error.message);
    }
}

/**
 * Teste 9: Logger
 */
function testLogger() {
    try {
        logger.setLevel('debug');
        logger.debug('Teste debug');
        logger.info('Teste info');
        logger.warn('Teste warn');
        logger.error('Teste error', new Error('Teste'));
        
        recordTest('Logger - Níveis funcionando', true);
        
    } catch (error) {
        recordTest('Logger', false, error.message);
    }
}

/**
 * Teste 10: Analytics
 */
function testAnalytics() {
    try {
        analytics.track('test_event', { test: true });
        const events = analytics.getEvents();
        const hasEvent = events.some(e => e.name === 'test_event');
        
        recordTest('Analytics - Rastreamento', hasEvent);
        
    } catch (error) {
        recordTest('Analytics', false, error.message);
    }
}

/**
 * Executa todos os testes
 */
export async function runAllTests() {
    console.log('🧪 Iniciando testes das melhorias...\n');
    
    testResults.passed = 0;
    testResults.failed = 0;
    testResults.tests = [];
    
    // Executa testes
    await testCodeSplitting();
    testErrorHandling();
    await testLoadingStates();
    testToastNotifications();
    testFormValidation();
    await testPerformance();
    testConfig();
    testI18n();
    testLogger();
    testAnalytics();
    
    // Resumo
    console.log('\n📊 Resumo dos Testes:');
    console.log(`✅ Passou: ${testResults.passed}`);
    console.log(`❌ Falhou: ${testResults.failed}`);
    console.log(`📈 Taxa de sucesso: ${((testResults.passed / testResults.tests.length) * 100).toFixed(1)}%`);
    
    return testResults;
}

// Disponibiliza globalmente
if (typeof window !== 'undefined') {
    window.runAllTests = runAllTests;
    console.log('✅ Script de testes carregado. Execute: runAllTests()');
}

