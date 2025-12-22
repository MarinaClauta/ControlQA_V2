# Guia de Uso Completo - Control QA V2

**Data**: 2025-01-XX  
**Versão**: 2.0.0

---

## 📋 Sumário

- [Início Rápido](#início-rápido)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Serviços](#serviços)
- [Módulos](#módulos)
- [Utilitários](#utilitários)
- [Padrões de Código](#padrões-de-código)
- [Boas Práticas](#boas-práticas)

---

## 🚀 Início Rápido

### Instalação

```bash
# Clone o repositório
git clone <repository-url>
cd "Control QA V2"

# Instale dependências
npm install

# Inicie servidor de desenvolvimento
npm run dev
```

### Estrutura Básica

```javascript
// 1. Importar serviços
import { appState } from './js/state/AppState.js';
import { initFirestoreService } from './js/services/FirestoreService.js';
import { initAuthService } from './js/services/AuthService.js';

// 2. Inicializar serviços
const firestoreService = initFirestoreService(appState);
const authService = initAuthService(appState, firestoreService, (user) => {
    console.log('Usuário:', user?.email || 'Deslogado');
});

// 3. Usar serviços
const user = authService.getCurrentUser();
if (user) {
    console.log('Usuário autenticado:', user.email);
}
```

---

## 📁 Estrutura do Projeto

```
Control QA V2/
├── js/
│   ├── config/          # Configurações (Firebase, constants)
│   ├── modules/          # Módulos da aplicação
│   │   ├── auth/        # Autenticação
│   │   ├── sprints/     # Sprints
│   │   ├── tasks/       # Tarefas
│   │   ├── scenarios/  # Cenários
│   │   ├── dashboard/   # Dashboard
│   │   ├── export/      # Exportação
│   │   └── ui/          # Componentes UI
│   ├── services/        # Serviços (Firestore, Auth, etc.)
│   ├── state/           # Estado global (AppState)
│   └── utils/           # Utilitários
├── tests/               # Testes
├── docs/                # Documentação
└── script.js            # Arquivo principal (legado)
```

---

## 🔧 Serviços

### Inicialização

Todos os serviços são inicializados em `js/main.js`:

```javascript
// js/main.js
import { appState } from './state/AppState.js';
import { initFirestoreService } from './services/FirestoreService.js';
import { initAuthService } from './services/AuthService.js';
import { initSprintService } from './services/SprintService.js';
import { initSharingService } from './services/SharingService.js';

// Inicializa serviços
const firestoreService = initFirestoreService(appState);
const authService = initAuthService(appState, firestoreService, onUserChange);
const sprintService = initSprintService(appState, firestoreService);
const sharingService = initSharingService(appState, firestoreService);

// Disponibiliza globalmente (compatibilidade)
window.appState = appState;
window.firestoreService = firestoreService;
window.authService = authService;
window.sprintService = sprintService;
window.sharingService = sharingService;
```

### Uso dos Serviços

#### AuthService

```javascript
// Login
await authService.signIn('user@example.com', 'password');

// Login com Google
await authService.signInWithGoogle();

// Criar conta
await authService.signUp('newuser@example.com', 'password', 'Nome');

// Logout
await authService.signOut();

// Recuperar senha
await authService.sendPasswordResetEmail('user@example.com');
```

#### SprintService

```javascript
// Criar sprint
const sprintId = await sprintService.adicionarSprint('Sprint 1');

// Atualizar sprint
await sprintService.atualizarSprint(sprintId, {
    titulo: 'Sprint Atualizada',
    tarefas: [...]
});

// Excluir sprint (soft delete)
await sprintService.excluirSprint(sprintId);

// Adicionar tarefa
const tarefaId = await sprintService.adicionarTarefa(sprintId, 'Tarefa 1');
```

#### FirestoreService

```javascript
// Obter documento
const sprint = await firestoreService.get('sprints', sprintId);

// Adicionar documento
const docId = await firestoreService.add('sprints', {
    titulo: 'Nova Sprint',
    ownerId: userId
});

// Atualizar documento
await firestoreService.update('sprints', sprintId, {
    titulo: 'Título Atualizado'
});

// Excluir documento
await firestoreService.delete('sprints', sprintId);

// Inscrever-se em mudanças
const unsubscribe = firestoreService.subscribe('sprints', (sprints) => {
    console.log('Sprints atualizadas:', sprints);
});
```

---

## 📦 Módulos

### Módulo de Autenticação

```javascript
import { 
    setupLoginListeners,
    setupForgotPasswordListeners,
    setupResetPasswordListeners
} from './js/modules/auth/index.js';

// Configurar listeners
setupLoginListeners();
setupForgotPasswordListeners();
setupResetPasswordListeners();
```

### Módulo de Sprints

```javascript
import {
    adicionarSprint,
    excluirSprint,
    restaurarSprint,
    atualizarTituloSprint
} from './js/modules/sprints/index.js';

// Adicionar sprint
await adicionarSprint('Nova Sprint', {
    sprintService,
    firestoreService,
    currentUser,
    mostrarModalAviso,
    mostrarModalErro
});
```

### Módulo de Exportação

```javascript
import { exportarCenariosParaAzureDevOps } from './js/modules/export/index.js';

await exportarCenariosParaAzureDevOps(
    sprintId,
    tarefaId,
    (id) => appState.getSprint(id),
    (sprintId, tarefaId) => appState.getTarefa(sprintId, tarefaId)
);
```

---

## 🛠️ Utilitários

### Performance

```javascript
import { debounce, throttle, memoize } from './js/utils/performance.js';

// Debounce: executa após período de inatividade
const debouncedSearch = debounce((query) => {
    console.log('Buscando:', query);
}, 300);

// Throttle: limita execução a uma vez por período
const throttledScroll = throttle(() => {
    console.log('Scroll');
}, 100);

// Memoize: cache de resultados
const memoizedCalc = memoize((n) => {
    return n * 2;
});
```

### Loading States

```javascript
import { loadingStateManager, showButtonLoading, hideButtonLoading } from './js/utils/loading-states.js';

// Loading em container
loadingStateManager.show(document.getElementById('container'), 'Carregando...');
loadingStateManager.hide(document.getElementById('container'));

// Loading em botão
const button = document.getElementById('btn-salvar');
showButtonLoading(button, 'Salvando...');
// ... operação ...
hideButtonLoading(button);
```

### Toast Notifications

```javascript
import { toastSuccess, toastError, toastWarning, toastInfo } from './js/utils/toast.js';

toastSuccess('Operação realizada com sucesso!');
toastError('Erro ao realizar operação');
toastWarning('Atenção: verifique os dados');
toastInfo('Informação importante');
```

### Segurança

```javascript
import { escapeHtml, sanitizeInput, sanitizeString } from './js/utils/security.js';

// Escapar HTML
const safe = escapeHtml('<script>alert("XSS")</script>');

// Sanitizar input
const sanitized = sanitizeInput(userInput, {
    maxLength: 100,
    trim: true
});
```

### Responsividade

```javascript
import { getResponsiveManager, isMobile, isTablet, isDesktop } from './js/utils/responsive.js';

// Verificar breakpoint
const manager = getResponsiveManager();
if (manager.isAtLeast('lg')) {
    // Desktop
}

// Helpers
if (isMobile()) {
    // Mobile
} else if (isTablet()) {
    // Tablet
} else {
    // Desktop
}
```

### Touch Gestures

```javascript
import { createTouchGestures, onTouchGesture } from './js/utils/touch-gestures.js';

const element = document.getElementById('card');
const gestures = createTouchGestures(element);

// Swipe left
onTouchGesture(element, 'swipeleft', (event) => {
    console.log('Swipe left!', event.detail);
});

// Long press
onTouchGesture(element, 'longpress', (event) => {
    console.log('Long press!', event.detail);
});
```

---

## 📐 Padrões de Código

### Dependency Injection

Módulos recebem dependências via parâmetros:

```javascript
// ✅ Bom
await adicionarSprint('Título', {
    sprintService,
    firestoreService,
    currentUser
});

// ❌ Ruim (dependência global)
await adicionarSprint('Título'); // Usa window.sprintService internamente
```

### Error Handling

Sempre use try/catch com mensagens amigáveis:

```javascript
// ✅ Bom
try {
    await sprintService.adicionarSprint('Título');
    toastSuccess('Sprint criada com sucesso!');
} catch (error) {
    console.error('Erro:', error);
    toastError('Erro ao criar sprint. Tente novamente.');
}

// ❌ Ruim
await sprintService.adicionarSprint('Título'); // Sem tratamento
```

### Loading States

Sempre mostre loading durante operações assíncronas:

```javascript
// ✅ Bom
const button = document.getElementById('btn-salvar');
try {
    showButtonLoading(button);
    await salvarDados();
    toastSuccess('Salvo!');
} finally {
    hideButtonLoading(button);
}

// ❌ Ruim
await salvarDados(); // Sem feedback visual
```

### Sanitização

Sempre sanitize inputs do usuário:

```javascript
// ✅ Bom
const titulo = sanitizeInput(input.value, { maxLength: 200 });
element.textContent = titulo; // ou setSafeHTML()

// ❌ Ruim
element.innerHTML = input.value; // Vulnerável a XSS
```

---

## ✅ Boas Práticas

### 1. Use AppState para Estado Global

```javascript
// ✅ Bom
const sprint = appState.getSprint(sprintId);

// ❌ Ruim
const sprint = estado.find(s => s.id === sprintId);
```

### 2. Use Serviços para Operações

```javascript
// ✅ Bom
await sprintService.adicionarSprint('Título');

// ❌ Ruim
await firestoreService.add('sprints', { titulo: 'Título' }); // Bypass do serviço
```

### 3. Use Utilitários para Funcionalidades Comuns

```javascript
// ✅ Bom
import { toastSuccess } from './js/utils/toast.js';
toastSuccess('Sucesso!');

// ❌ Ruim
alert('Sucesso!'); // Não padronizado
```

### 4. Documente Funções Públicas

```javascript
/**
 * Adiciona nova sprint
 * @param {string} titulo - Título da sprint
 * @param {Object} dependencies - Dependências
 * @returns {Promise<void>}
 * @throws {Error} Se título inválido
 */
async function adicionarSprint(titulo, dependencies) {
    // ...
}
```

### 5. Use Code Splitting para Módulos Grandes

```javascript
// ✅ Bom (lazy loading)
const module = await loadSprintsModule();

// ❌ Ruim (carrega tudo)
import * from './js/modules/sprints/index.js';
```

---

## 🔄 Fluxos Comuns

### Fluxo: Criar Sprint com Tarefa e Cenário

```javascript
import { sprintService } from './js/services/SprintService.js';
import { toastSuccess, toastError } from './js/utils/toast.js';
import { showButtonLoading, hideButtonLoading } from './js/utils/loading-states.js';

async function criarSprintCompleta() {
    const button = document.getElementById('btn-criar');
    
    try {
        showButtonLoading(button, 'Criando...');
        
        // 1. Criar sprint
        const sprintId = await sprintService.adicionarSprint('Sprint 1');
        toastSuccess('Sprint criada!');
        
        // 2. Adicionar tarefa
        const tarefaId = await sprintService.adicionarTarefa(sprintId, 'Tarefa 1');
        toastSuccess('Tarefa adicionada!');
        
        // 3. Adicionar cenário (via módulo)
        await salvarCenario(sprintId, tarefaId, {
            titulo: 'Cenário 1',
            passos: '1. Passo 1\n2. Passo 2',
            resultadoEsperado: 'Resultado esperado'
        });
        toastSuccess('Cenário adicionado!');
        
    } catch (error) {
        toastError('Erro: ' + error.message);
    } finally {
        hideButtonLoading(button);
    }
}
```

### Fluxo: Compartilhar Sprint

```javascript
import { sharingService } from './js/services/SharingService.js';
import { toastSuccess, toastError } from './js/utils/toast.js';

async function compartilharSprint(sprintId, userEmail, role = 'editor') {
    try {
        // Resolver email para UID
        const userId = await resolverEmailParaUid(userEmail);
        
        // Compartilhar
        await sharingService.shareResource('sprints', sprintId, userId, role);
        toastSuccess(`Sprint compartilhada com ${userEmail} como ${role}`);
    } catch (error) {
        toastError('Erro ao compartilhar: ' + error.message);
    }
}
```

---

## 📚 Referências

- [Documentação de API](./API_DOCUMENTATION.md)
- [Guia de Acessibilidade](./GUIA_ACESSIBILIDADE.md)
- [Guia de Utilitários](./GUIA_UTILITARIOS.md)
- [Melhorias Implementadas](./MELHORIAS_IMPLEMENTADAS.md)

---

**Última atualização**: 2025-01-XX

