# Guia de Utilização dos Utilitários - Control QA V2

**Data**: 2025-01-XX  
**Status**: Completo

---

## 📋 Índice

1. [Performance](#performance)
2. [Loading States](#loading-states)
3. [Toast Notifications](#toast-notifications)
4. [Skeleton Loaders](#skeleton-loaders)
5. [Acessibilidade](#acessibilidade)
6. [Formatadores](#formatadores)
7. [Validação de Formulários](#validação-de-formulários)
8. [Segurança](#segurança)
9. [Logging](#logging)
10. [Analytics](#analytics)
11. [Storage](#storage)

---

## Performance

### Debounce e Throttle

```javascript
import { debounce, throttle, rafThrottle } from './js/utils/performance.js';

// Debounce: executa após período de inatividade
const debouncedSearch = debounce((query) => {
    buscarDados(query);
}, 300);

// Throttle: executa no máximo uma vez por período
const throttledScroll = throttle(() => {
    atualizarPosicao();
}, 100);

// RAF Throttle: sincronizado com frames
const rafRender = rafThrottle(() => {
    renderizar();
});
```

---

## Loading States

### Loading em Elementos

```javascript
import { loadingStateManager } from './js/utils/loading-states.js';

// Mostrar loading
const loadingId = loadingStateManager.show('meu-elemento', {
    text: 'Carregando...',
    spinner: true
});

// Esconder loading
loadingStateManager.hide(loadingId);
```

### Loading em Botões

```javascript
import { showButtonLoading, hideButtonLoading } from './js/utils/loading-states.js';

// Mostrar loading
showButtonLoading('btn-salvar', 'Salvando...');

// Esconder loading
hideButtonLoading('btn-salvar');
```

---

## Toast Notifications

```javascript
import { toastSuccess, toastError, toastWarning, toastInfo } from './js/utils/toast.js';

// Toast de sucesso
toastSuccess('Sprint criada com sucesso!');

// Toast de erro (5s de duração)
toastError('Erro ao salvar dados');

// Toast de aviso
toastWarning('Atenção: dados não salvos');

// Toast informativo
toastInfo('Sincronizando...');

// Toast customizado
import { showToast } from './js/utils/toast.js';
showToast('Mensagem customizada', 'info', {
    duration: 5000,
    position: 'top-right'
});
```

---

## Skeleton Loaders

```javascript
import { 
    createCardSkeleton, 
    createListSkeleton, 
    createTableSkeleton,
    createDashboardSkeleton 
} from './js/utils/skeleton-loader.js';

// Skeleton de card
const skeleton = createCardSkeleton({ lines: 3, showAvatar: true });
container.appendChild(skeleton);

// Skeleton de lista
const skeletons = createListSkeleton(5, createCardSkeleton);
container.appendChild(skeletons);

// Skeleton de tabela
const tableSkeleton = createTableSkeleton({ rows: 10, columns: 4 });
container.appendChild(tableSkeleton);

// Skeleton de dashboard
const dashboardSkeleton = createDashboardSkeleton();
container.appendChild(dashboardSkeleton);
```

---

## Acessibilidade

```javascript
import { 
    enhanceButton, 
    enhanceModal, 
    enhanceInput,
    FocusManager,
    announceToScreenReader 
} from './js/utils/accessibility.js';

// Melhorar botão
enhanceButton(document.getElementById('btn-salvar'), {
    label: 'Salvar sprint',
    description: 'Salva a sprint atual'
});

// Melhorar modal
enhanceModal(document.getElementById('modal-sprint'), {
    title: 'Criar Sprint',
    description: 'Preencha os campos para criar uma nova sprint'
});

// Gerenciar foco
FocusManager.saveFocus();
FocusManager.trapFocus(modal);
// ... ao fechar ...
FocusManager.restoreFocus();

// Anunciar para leitores de tela
announceToScreenReader('Sprint criada com sucesso');
```

---

## Formatadores

```javascript
import { 
    formatDate, 
    formatNumber, 
    formatPercent,
    formatFileSize,
    formatDuration,
    truncateText 
} from './js/utils/formatters.js';

// Datas
formatDate(new Date()); // "01/01/2025"
formatDate(new Date(), { relative: true }); // "há 2 horas"

// Números
formatNumber(1234.56); // "1.234,56"
formatPercent(0.75); // "75%"

// Tamanhos
formatFileSize(1024000); // "1 MB"

// Durações
formatDuration(3661000); // "1h 1m 1s"

// Texto
truncateText('Texto muito longo...', 50); // "Texto muito longo..."
```

---

## Validação de Formulários

```javascript
import { createFormValidator, ValidationRules } from './js/utils/form-validation.js';

// Criar validador
const validator = createFormValidator('form-sprint', {
    'sprint-nome': [
        ValidationRules.required,
        ValidationRules.minLength(3),
        ValidationRules.maxLength(200)
    ],
    'sprint-email': [
        ValidationRules.required,
        ValidationRules.email
    ]
});

// Validar formulário
if (validator.validate()) {
    // Formulário válido
    enviarFormulario();
} else {
    // Mostrar erros
    const errors = validator.getErrors();
    console.log(errors);
}
```

---

## Segurança

```javascript
import { 
    sanitizeInput, 
    escapeHtml, 
    isSafeString,
    globalRateLimiter 
} from './js/utils/security.js';

// Sanitizar input
const safeInput = sanitizeInput(userInput, {
    maxLength: 100,
    trim: true
});

// Escapar HTML
const safeHtml = escapeHtml(userInput);

// Validar string segura
if (isSafeString(userInput, { 
    allowNumbers: true,
    minLength: 3,
    maxLength: 50
})) {
    // String segura
}

// Rate limiting
if (globalRateLimiter.canMakeRequest(userId)) {
    // Permitir requisição
} else {
    const waitTime = globalRateLimiter.getTimeUntilNextRequest(userId);
    console.log(`Aguarde ${waitTime}ms`);
}
```

---

## Logging

```javascript
import { logger, logPerformance } from './js/utils/logger.js';

// Logs básicos
logger.debug('Debug message', { context: 'value' });
logger.info('Info message', { userId: '123' });
logger.warn('Warning message', { data: 'value' });
logger.error('Error message', error, { context: 'value' });

// Configurar nível
logger.setLevel('debug'); // ou 'info', 'warn', 'error'

// Medir performance
const result = await logPerformance('Operação pesada', async () => {
    return await operacaoPesada();
});

// Exportar logs
logger.exportLogs();
```

---

## Analytics

```javascript
import { analytics, AnalyticsEvents, trackExecution } from './js/utils/analytics.js';

// Definir usuário
analytics.setUserId(userId);

// Rastrear eventos
analytics.track(AnalyticsEvents.SPRINT_CREATED, {
    sprintId: '123',
    titulo: 'Sprint 1'
});

// Rastrear tempo de carregamento
analytics.trackPageLoad('dashboard', loadTime);

// Rastrear erro
analytics.trackError(error, { context: 'value' });

// Rastrear execução
const result = await trackExecution('criar_sprint', async () => {
    return await criarSprint(data);
});

// Exportar eventos
analytics.exportEvents();
```

---

## Storage

```javascript
import { 
    localStorageManager, 
    sessionStorageManager,
    appCache 
} from './js/utils/storage.js';

// LocalStorage
localStorageManager.set('key', { data: 'value' });
const value = localStorageManager.get('key', 'default');
localStorageManager.remove('key');

// SessionStorage
sessionStorageManager.set('key', 'value');
const value = sessionStorageManager.get('key');

// Cache com TTL
appCache.set('sprints', sprints, 60000); // 1 minuto
const cached = appCache.get('sprints');
appCache.remove('sprints');

// Limpar tudo
localStorageManager.clear();
appCache.clear();
```

---

## 🔗 Integração com Error Handler

```javascript
import { handleError, withErrorHandling } from './js/modules/error-handler.js';
import { logger } from './js/utils/logger.js';
import { analytics } from './js/utils/analytics.js';

// Wrapper automático
const resultado = await withErrorHandling(async () => {
    return await operacaoPerigosa();
}, { context: 'criar_sprint' });

// Integração com logger e analytics
try {
    await operacao();
} catch (error) {
    const errorInfo = handleError(error, { context: 'value' });
    logger.error('Erro capturado', error, errorInfo);
    analytics.trackError(error, errorInfo);
}
```

---

## 📝 Exemplos Práticos

### Exemplo 1: Criar Sprint com Validação e Feedback

```javascript
import { createFormValidator, ValidationRules } from './js/utils/form-validation.js';
import { showButtonLoading, hideButtonLoading } from './js/utils/loading-states.js';
import { toastSuccess, toastError } from './js/utils/toast.js';
import { analytics, AnalyticsEvents } from './js/utils/analytics.js';
import { trackExecution } from './js/utils/analytics.js';

async function criarSprint() {
    // Validação
    const validator = createFormValidator('form-sprint', {
        'sprint-nome': [
            ValidationRules.required,
            ValidationRules.minLength(3),
            ValidationRules.maxLength(200)
        ]
    });
    
    if (!validator.validate()) {
        return;
    }
    
    // Loading
    showButtonLoading('btn-criar-sprint', 'Criando...');
    
    try {
        // Rastrear execução
        const sprint = await trackExecution('criar_sprint', async () => {
            return await adicionarSprint(nome);
        });
        
        // Analytics
        analytics.track(AnalyticsEvents.SPRINT_CREATED, {
            sprintId: sprint.id
        });
        
        // Feedback
        toastSuccess('Sprint criada com sucesso!');
    } catch (error) {
        toastError('Erro ao criar sprint');
        analytics.trackError(error, { action: 'criar_sprint' });
    } finally {
        hideButtonLoading('btn-criar-sprint');
    }
}
```

### Exemplo 2: Carregar Lista com Skeleton

```javascript
import { createListSkeleton, createCardSkeleton } from './js/utils/skeleton-loader.js';
import { queryOptimizer } from './js/services/query-optimizer.js';

async function carregarSprints() {
    const container = document.getElementById('sprints-container');
    
    // Mostrar skeleton
    const skeletons = createListSkeleton(5, createCardSkeleton);
    container.innerHTML = '';
    container.appendChild(skeletons);
    
    try {
        // Carregar com cache
        const sprints = await queryOptimizer.executeWithCache(
            () => firestoreService.getAll('sprints'),
            'sprints',
            {},
            { useCache: true, ttl: 60000 }
        );
        
        // Remover skeleton e mostrar dados
        container.innerHTML = '';
        sprints.forEach(sprint => {
            container.appendChild(criarCardSprint(sprint));
        });
    } catch (error) {
        container.innerHTML = '<p>Erro ao carregar sprints</p>';
    }
}
```

---

**Última atualização**: 2025-01-XX

