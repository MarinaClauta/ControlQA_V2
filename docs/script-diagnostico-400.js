/**
 * Script de Diagnóstico para Erro 400
 * 
 * Execute este script no Console do Navegador (F12) para identificar
 * qual recurso está retornando erro 400.
 * 
 * Como usar:
 * 1. Abra o DevTools (F12)
 * 2. Vá na aba Console
 * 3. Cole este script completo e pressione Enter
 */

(function() {
    console.log('%c=== DIAGNÓSTICO ERRO 400 ===', 'font-size: 16px; font-weight: bold; color: #ef4444;');
    console.log('');
    
    // 1. Informações básicas
    console.log('%c1. INFORMAÇÕES BÁSICAS', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
    console.log('   URL atual:', window.location.href);
    console.log('   Protocolo:', window.location.protocol);
    console.log('   Hostname:', window.location.hostname);
    console.log('   Porta:', window.location.port || '(padrão)');
    console.log('');
    
    // 2. Ambiente Firebase
    console.log('%c2. AMBIENTE FIREBASE', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
    const firebaseEnv = localStorage.getItem('firebase_env');
    console.log('   Ambiente configurado:', firebaseEnv || 'auto-detectado');
    const isLocalhost = window.location.hostname === 'localhost' || 
                       window.location.hostname === '127.0.0.1' ||
                       window.location.hostname === '0.0.0.0' ||
                       window.location.hostname === '';
    console.log('   Ambiente detectado:', isLocalhost ? 'STAGING (localhost)' : 'PRODUÇÃO');
    console.log('');
    
    // 3. Recursos carregados
    console.log('%c3. RECURSOS CARREGADOS', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
    const cssLink = document.querySelector('link[href*="output.css"]');
    console.log('   CSS (output.css):', cssLink ? '✓ Carregado' : '✗ NÃO encontrado');
    if (cssLink) {
        console.log('   CSS href:', cssLink.href);
    }
    console.log('');
    
    // 4. Verificar requisições com erro
    console.log('%c4. REQUISIÇÕES COM ERRO', 'font-size: 14px; font-weight: bold; color: #ef4444;');
    
    // Usar Performance API para verificar recursos
    const resources = performance.getEntriesByType('resource');
    const failedResources = resources.filter(r => {
        // Verifica se tem status de erro (400+)
        return (r.responseStatus && r.responseStatus >= 400) ||
               (r.transferSize === 0 && r.decodedBodySize === 0 && r.name.includes('http'));
    });
    
    if (failedResources.length > 0) {
        console.log('   Recursos com possível erro:', failedResources.length);
        failedResources.forEach((r, i) => {
            console.log(`   ${i + 1}. ${r.name}`);
            console.log(`      Status: ${r.responseStatus || 'desconhecido'}`);
            console.log(`      Tipo: ${r.initiatorType || 'desconhecido'}`);
        });
    } else {
        console.log('   Nenhum recurso com erro detectado via Performance API');
        console.log('   💡 Dica: Verifique a aba Network (Rede) no DevTools para ver requisições em tempo real');
    }
    console.log('');
    
    // 5. Verificar Firebase
    console.log('%c5. FIREBASE', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
    try {
        // Verificar se Firebase está disponível globalmente
        if (window.firebase) {
            console.log('   Firebase global: ✓ Disponível');
        } else {
            console.log('   Firebase global: ✗ Não disponível');
        }
        
        // Verificar módulos ES6
        const scripts = Array.from(document.querySelectorAll('script[type="module"]'));
        console.log('   Módulos ES6 encontrados:', scripts.length);
        scripts.forEach((s, i) => {
            console.log(`   ${i + 1}. ${s.src || 'inline'}`);
        });
    } catch (e) {
        console.log('   Erro ao verificar Firebase:', e.message);
    }
    console.log('');
    
    // 6. Verificar erros no console
    console.log('%c6. ERROS NO CONSOLE', 'font-size: 14px; font-weight: bold; color: #ef4444;');
    console.log('   Verifique manualmente a aba Console para erros em vermelho');
    console.log('   Procure por:');
    console.log('   - Erros de módulos ES6 (404 ou 400)');
    console.log('   - Erros do Firebase (auth, firestore)');
    console.log('   - Erros de CORS');
    console.log('   - Erros de Content Security Policy (CSP)');
    console.log('');
    
    // 7. Verificar Network tab
    console.log('%c7. PRÓXIMOS PASSOS', 'font-size: 14px; font-weight: bold; color: #10b981;');
    console.log('   1. Abra a aba Network (Rede) no DevTools');
    console.log('   2. Recarregue a página (Ctrl+F5)');
    console.log('   3. Filtre por status 400 (digite "status-code:400" no filtro)');
    console.log('   4. Clique na requisição com erro para ver detalhes:');
    console.log('      - URL completa');
    console.log('      - Request Headers');
    console.log('      - Response (mensagem de erro)');
    console.log('');
    
    // 8. Checklist rápido
    console.log('%c8. CHECKLIST RÁPIDO', 'font-size: 14px; font-weight: bold; color: #f59e0b;');
    const checks = [
        { name: 'Servidor HTTP rodando (não file://)', check: window.location.protocol === 'http:' || window.location.protocol === 'https:' },
        { name: 'CSS gerado (dist/output.css)', check: !!cssLink },
        { name: 'Ambiente Firebase correto', check: isLocalhost ? firebaseEnv === 'staging' || !firebaseEnv : firebaseEnv === 'prod' || !firebaseEnv }
    ];
    
    checks.forEach(c => {
        const icon = c.check ? '✓' : '✗';
        const color = c.check ? '#10b981' : '#ef4444';
        console.log(`   ${icon} %c${c.name}`, `color: ${color};`);
    });
    console.log('');
    
    console.log('%c=== FIM DO DIAGNÓSTICO ===', 'font-size: 16px; font-weight: bold; color: #ef4444;');
    console.log('');
    console.log('💡 Se o erro persistir, capture:');
    console.log('   1. Screenshot da aba Network mostrando o erro 400');
    console.log('   2. Screenshot do Console com erros');
    console.log('   3. URL completa do recurso que está falhando');
    
})();

