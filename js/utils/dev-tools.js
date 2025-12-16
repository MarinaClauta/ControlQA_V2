/**
 * Ferramentas de desenvolvimento e debug
 */

/**
 * Habilita o modo debug
 */
export function enableDebugMode() {
    localStorage.setItem('controlqa_debug', 'true');
    console.log('🛠️ Modo debug habilitado');
    console.log('Ferramentas disponíveis:');
    console.log('  - window.inspectAppState() - Inspeciona o estado da aplicação');
    console.log('  - window.clearAllCache() - Limpa todo o cache');
    console.log('  - window.exportAppData() - Exporta dados da aplicação');
    console.log('  - window.performanceMonitor - Monitor de performance');
    location.reload();
}

/**
 * Desabilita o modo debug
 */
export function disableDebugMode() {
    localStorage.removeItem('controlqa_debug');
    console.log('🛠️ Modo debug desabilitado');
    location.reload();
}

/**
 * Inspeciona o estado da aplicação
 */
export function inspectAppState() {
    if (!window.appState) {
        console.warn('AppState não está disponível');
        return;
    }
    
    console.group('📊 Estado da Aplicação');
    console.log('AppState:', window.appState);
    console.log('Firestore Service:', window.firestoreService);
    console.log('Auth Service:', window.authService);
    console.log('Sprint Service:', window.sprintService);
    console.log('Sharing Service:', window.sharingService);
    console.groupEnd();
}

/**
 * Limpa todo o cache
 */
export async function clearAllCache() {
    try {
        // Limpa localStorage
        const keysToKeep = ['firebase_env', 'controlqa_debug'];
        const allKeys = Object.keys(localStorage);
        allKeys.forEach(key => {
            if (!keysToKeep.includes(key)) {
                localStorage.removeItem(key);
            }
        });
        
        // Limpa sessionStorage
        sessionStorage.clear();
        
        // Limpa cache do Firestore se disponível
        if (window.firestoreService && window.firestoreService.clearCache) {
            await window.firestoreService.clearCache();
        }
        
        console.log('✅ Cache limpo com sucesso');
        return true;
    } catch (error) {
        console.error('❌ Erro ao limpar cache:', error);
        return false;
    }
}

/**
 * Exporta dados da aplicação
 */
export async function exportAppData() {
    try {
        const data = {
            timestamp: new Date().toISOString(),
            appState: window.appState ? { ...window.appState } : null,
            localStorage: { ...localStorage },
            sessionStorage: { ...sessionStorage },
            userAgent: navigator.userAgent,
            url: window.location.href
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `controlqa-export-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log('✅ Dados exportados com sucesso');
        return data;
    } catch (error) {
        console.error('❌ Erro ao exportar dados:', error);
        return null;
    }
}

/**
 * Monitor de performance
 */
export const performanceMonitor = {
    /**
     * Inicia o monitoramento
     */
    start() {
        this.marks = [];
        this.measures = [];
        console.log('📊 Monitor de performance iniciado');
    },
    
    /**
     * Marca um ponto no tempo
     * @param {string} label - Label da marca
     */
    mark(label) {
        performance.mark(label);
        this.marks.push({ label, time: performance.now() });
    },
    
    /**
     * Mede o tempo entre duas marcas
     * @param {string} name - Nome da medida
     * @param {string} startMark - Marca de início
     * @param {string} endMark - Marca de fim
     */
    measure(name, startMark, endMark) {
        try {
            performance.measure(name, startMark, endMark);
            const measure = performance.getEntriesByName(name)[0];
            this.measures.push({
                name,
                duration: measure.duration,
                startMark,
                endMark
            });
            console.log(`⏱️ ${name}: ${measure.duration.toFixed(2)}ms`);
        } catch (error) {
            console.warn(`⚠️ Não foi possível medir ${name}:`, error);
        }
    },
    
    /**
     * Obtém todas as medidas
     */
    getMeasures() {
        return [...this.measures];
    },
    
    /**
     * Limpa todas as marcas e medidas
     */
    clear() {
        this.marks = [];
        this.measures = [];
        performance.clearMarks();
        performance.clearMeasures();
        console.log('📊 Monitor de performance limpo');
    },
    
    /**
     * Exibe relatório de performance
     */
    report() {
        console.group('📊 Relatório de Performance');
        console.table(this.measures);
        console.groupEnd();
    }
};

// Inicializa o monitor
performanceMonitor.start();

