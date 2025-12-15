// Ponto de entrada principal da aplicação
import { appState } from './state/AppState.js';
import { initFirestoreService } from './services/FirestoreService.js';
import { initAuthService } from './services/AuthService.js';
import { initSprintService } from './services/SprintService.js';
import { initSharingService } from './services/SharingService.js';
import { initErrorReporting, reportError } from './utils/error-reporting.js';
import { initHealthChecks } from './utils/health-check.js';
import { initPerformanceMetrics } from './utils/performance-metrics.js';
import { initUserBehaviorTracking } from './utils/user-behavior.js';
import { 
    enableDebugMode, 
    disableDebugMode,
    inspectAppState,
    clearAllCache,
    exportAppData,
    performanceMonitor
} from './utils/dev-tools.js';

// Inicializa serviços
const firestoreService = initFirestoreService(appState);
const authService = initAuthService(appState, firestoreService, (user) => {
    // Callback quando o usuário muda
    // Log removido para evitar duplicação (o script.js já tem seu próprio listener)
    // if (user) {
    //     console.log('Usuário autenticado:', user.email);
    // } else {
    //     console.log('Usuário desautenticado');
    // }
});
const sprintService = initSprintService(appState, firestoreService);
const sharingService = initSharingService(appState, firestoreService);

// Exporta instâncias para uso global (compatibilidade com código legado)
window.appState = appState;
window.firestoreService = firestoreService;
window.authService = authService;
window.sprintService = sprintService;
window.sharingService = sharingService;

// Detecta ambiente (browser-safe)
const getEnvironment = () => {
    if (typeof window !== 'undefined') {
        // Verifica se está em localhost ou staging
        const hostname = window.location.hostname;
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.includes('staging')) {
            return 'development';
        }
        return 'production';
    }
    return 'development';
};

// Inicializa error reporting (preparado para Sentry/Firebase)
initErrorReporting({
    enabled: true,
    service: null, // Configure como 'sentry' ou 'firebase' quando disponível
    environment: getEnvironment(),
    release: '2.0.0'
});

// Disponibiliza reportError globalmente
window.reportError = reportError;

// Inicializa health checks
initHealthChecks();

// Inicializa métricas de performance
initPerformanceMetrics();
initUserBehaviorTracking();

// Disponibiliza ferramentas de debug globalmente (sempre disponíveis)
// Nota: enableDebugMode, disableDebugMode, etc. já foram importados no topo do arquivo
if (typeof window !== 'undefined') {
    window.enableDebugMode = enableDebugMode;
    window.disableDebugMode = disableDebugMode;
    window.inspectAppState = inspectAppState;
    window.clearAllCache = clearAllCache;
    window.exportAppData = exportAppData;
    window.performanceMonitor = performanceMonitor;
    
    // Se debug já está habilitado, mostra mensagem
    if (localStorage.getItem('controlqa_debug') === 'true') {
        console.log('🛠️ Ferramentas de desenvolvimento disponíveis');
        console.log('Use window.inspectAppState() para inspecionar estado');
        console.log('Use window.clearAllCache() para limpar cache');
        console.log('Use window.exportAppData() para exportar dados');
    } else {
        console.log('💡 Dica: Execute window.enableDebugMode() para habilitar modo debug');
    }
}

// Aguarda DOM estar pronto antes de inicializar o resto da aplicação
// Log removido para manter console limpo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // Aplicação inicializada
    });
} else {
    // Aplicação inicializada
}

