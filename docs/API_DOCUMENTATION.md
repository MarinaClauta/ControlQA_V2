# Documentação de API - Control QA V2

**Data**: 2025-01-XX  
**Versão**: 2.0.0

---

## 📋 Sumário

- [Serviços](#serviços)
- [Módulos](#módulos)
- [Utilitários](#utilitários)
- [Estado](#estado)
- [Exemplos de Uso](#exemplos-de-uso)

---

## 🔧 Serviços

### AuthService

**Arquivo**: `js/services/AuthService.js`

Serviço de autenticação usando Firebase Auth.

#### Métodos

##### `initAuthService(appState, firestoreService, onUserChange)`

Inicializa o serviço de autenticação.

**Parâmetros**:
- `appState` (AppState): Instância do gerenciador de estado
- `firestoreService` (FirestoreService): Serviço do Firestore
- `onUserChange` (Function): Callback quando usuário muda

**Retorna**: `AuthService` - Instância do serviço

**Exemplo**:
```javascript
import { initAuthService } from './js/services/AuthService.js';

const authService = initAuthService(appState, firestoreService, (user) => {
    if (user) {
        console.log('Usuário autenticado:', user.email);
    } else {
        console.log('Usuário desautenticado');
    }
});
```

##### `signIn(email, password)`

Faz login com email e senha.

**Parâmetros**:
- `email` (string): Email do usuário
- `password` (string): Senha do usuário

**Retorna**: `Promise<User>` - Usuário autenticado

**Lança**: `Error` se credenciais inválidas

**Exemplo**:
```javascript
try {
    const user = await authService.signIn('user@example.com', 'password123');
    console.log('Login bem-sucedido:', user.email);
} catch (error) {
    console.error('Erro no login:', error.message);
}
```

##### `signInWithGoogle()`

Faz login com Google.

**Retorna**: `Promise<User>` - Usuário autenticado

**Lança**: `Error` se login falhar

**Exemplo**:
```javascript
try {
    const user = await authService.signInWithGoogle();
    console.log('Login Google bem-sucedido:', user.email);
} catch (error) {
    console.error('Erro no login Google:', error.message);
}
```

##### `signUp(email, password, displayName)`

Cria nova conta.

**Parâmetros**:
- `email` (string): Email do usuário
- `password` (string): Senha do usuário
- `displayName` (string, opcional): Nome de exibição

**Retorna**: `Promise<User>` - Novo usuário

**Lança**: `Error` se email já existe ou senha inválida

**Exemplo**:
```javascript
try {
    const user = await authService.signUp('newuser@example.com', 'password123', 'Novo Usuário');
    console.log('Conta criada:', user.email);
} catch (error) {
    console.error('Erro ao criar conta:', error.message);
}
```

##### `signOut()`

Faz logout do usuário.

**Retorna**: `Promise<void>`

**Exemplo**:
```javascript
await authService.signOut();
console.log('Logout realizado');
```

##### `sendPasswordResetEmail(email)`

Envia email de recuperação de senha.

**Parâmetros**:
- `email` (string): Email do usuário

**Retorna**: `Promise<void>`

**Lança**: `Error` se email não encontrado

**Exemplo**:
```javascript
try {
    await authService.sendPasswordResetEmail('user@example.com');
    console.log('Email de recuperação enviado');
} catch (error) {
    console.error('Erro ao enviar email:', error.message);
}
```

##### `getCurrentUser()`

Obtém usuário atual.

**Retorna**: `User|null` - Usuário atual ou null

**Exemplo**:
```javascript
const user = authService.getCurrentUser();
if (user) {
    console.log('Usuário atual:', user.email);
}
```

---

### SprintService

**Arquivo**: `js/services/SprintService.js`

Serviço para operações de sprints.

#### Métodos

##### `initSprintService(appState, firestoreService)`

Inicializa o serviço de sprints.

**Parâmetros**:
- `appState` (AppState): Instância do gerenciador de estado
- `firestoreService` (FirestoreService): Serviço do Firestore

**Retorna**: `SprintService` - Instância do serviço

##### `adicionarSprint(titulo, tarefas)`

Adiciona nova sprint.

**Parâmetros**:
- `titulo` (string): Título da sprint
- `tarefas` (Array, opcional): Array de tarefas iniciais

**Retorna**: `Promise<string>` - ID da sprint criada

**Lança**: `Error` se título inválido ou erro ao criar

**Exemplo**:
```javascript
try {
    const sprintId = await sprintService.adicionarSprint('Sprint 1', []);
    console.log('Sprint criada:', sprintId);
} catch (error) {
    console.error('Erro ao criar sprint:', error.message);
}
```

##### `atualizarSprint(sprintId, dados)`

Atualiza sprint existente.

**Parâmetros**:
- `sprintId` (string): ID da sprint
- `dados` (Object): Dados para atualizar

**Retorna**: `Promise<void>`

**Lança**: `Error` se sprint não encontrada ou sem permissão

**Exemplo**:
```javascript
try {
    await sprintService.atualizarSprint(sprintId, {
        titulo: 'Sprint Atualizada',
        tarefas: [...]
    });
    console.log('Sprint atualizada');
} catch (error) {
    console.error('Erro ao atualizar sprint:', error.message);
}
```

##### `excluirSprint(sprintId)`

Exclui sprint (soft delete).

**Parâmetros**:
- `sprintId` (string): ID da sprint

**Retorna**: `Promise<void>`

**Lança**: `Error` se sprint não encontrada ou sem permissão

**Exemplo**:
```javascript
try {
    await sprintService.excluirSprint(sprintId);
    console.log('Sprint excluída');
} catch (error) {
    console.error('Erro ao excluir sprint:', error.message);
}
```

##### `adicionarTarefa(sprintId, titulo)`

Adiciona tarefa à sprint.

**Parâmetros**:
- `sprintId` (string): ID da sprint
- `titulo` (string): Título da tarefa

**Retorna**: `Promise<string>` - ID da tarefa criada

**Lança**: `Error` se sprint não encontrada ou sem permissão

**Exemplo**:
```javascript
try {
    const tarefaId = await sprintService.adicionarTarefa(sprintId, 'Nova Tarefa');
    console.log('Tarefa criada:', tarefaId);
} catch (error) {
    console.error('Erro ao criar tarefa:', error.message);
}
```

---

### FirestoreService

**Arquivo**: `js/services/FirestoreService.js`

Serviço para operações no Firestore.

#### Métodos

##### `initFirestoreService(appState)`

Inicializa o serviço do Firestore.

**Parâmetros**:
- `appState` (AppState): Instância do gerenciador de estado

**Retorna**: `FirestoreService` - Instância do serviço

##### `get(collection, docId)`

Obtém documento por ID.

**Parâmetros**:
- `collection` (string): Nome da coleção
- `docId` (string): ID do documento

**Retorna**: `Promise<Object|null>` - Documento ou null

**Exemplo**:
```javascript
const sprint = await firestoreService.get('sprints', sprintId);
if (sprint) {
    console.log('Sprint encontrada:', sprint.titulo);
}
```

##### `add(collection, data)`

Adiciona novo documento.

**Parâmetros**:
- `collection` (string): Nome da coleção
- `data` (Object): Dados do documento

**Retorna**: `Promise<string>` - ID do documento criado

**Exemplo**:
```javascript
const docId = await firestoreService.add('sprints', {
    titulo: 'Nova Sprint',
    ownerId: userId,
    createdAt: new Date()
});
```

##### `update(collection, docId, data)`

Atualiza documento existente.

**Parâmetros**:
- `collection` (string): Nome da coleção
- `docId` (string): ID do documento
- `data` (Object): Dados para atualizar

**Retorna**: `Promise<void>`

**Exemplo**:
```javascript
await firestoreService.update('sprints', sprintId, {
    titulo: 'Título Atualizado'
});
```

##### `delete(collection, docId)`

Exclui documento.

**Parâmetros**:
- `collection` (string): Nome da coleção
- `docId` (string): ID do documento

**Retorna**: `Promise<void>`

**Exemplo**:
```javascript
await firestoreService.delete('sprints', sprintId);
```

##### `subscribe(collection, callback, filters)`

Inscreve-se em mudanças da coleção.

**Parâmetros**:
- `collection` (string): Nome da coleção
- `callback` (Function): Callback para mudanças
- `filters` (Array, opcional): Filtros da query

**Retorna**: `Function` - Função para cancelar subscription

**Exemplo**:
```javascript
const unsubscribe = firestoreService.subscribe('sprints', (sprints) => {
    console.log('Sprints atualizadas:', sprints);
}, [
    { field: 'ownerId', operator: '==', value: userId }
]);

// Para cancelar:
unsubscribe();
```

---

### SharingService

**Arquivo**: `js/services/SharingService.js`

Serviço para compartilhamento de recursos.

#### Métodos

##### `initSharingService(appState, firestoreService)`

Inicializa o serviço de compartilhamento.

**Parâmetros**:
- `appState` (AppState): Instância do gerenciador de estado
- `firestoreService` (FirestoreService): Serviço do Firestore

**Retorna**: `SharingService` - Instância do serviço

##### `shareResource(collection, resourceId, userId, role)`

Compartilha recurso com usuário.

**Parâmetros**:
- `collection` (string): Nome da coleção
- `resourceId` (string): ID do recurso
- `userId` (string): ID do usuário
- `role` (string): Papel ('editor' ou 'viewer')

**Retorna**: `Promise<void>`

**Exemplo**:
```javascript
await sharingService.shareResource('sprints', sprintId, userId, 'editor');
```

##### `unshareResource(collection, resourceId, userId)`

Remove compartilhamento.

**Parâmetros**:
- `collection` (string): Nome da coleção
- `resourceId` (string): ID do recurso
- `userId` (string): ID do usuário

**Retorna**: `Promise<void>`

**Exemplo**:
```javascript
await sharingService.unshareResource('sprints', sprintId, userId);
```

##### `updateShareRole(collection, resourceId, userId, newRole)`

Atualiza papel do compartilhamento.

**Parâmetros**:
- `collection` (string): Nome da coleção
- `resourceId` (string): ID do recurso
- `userId` (string): ID do usuário
- `newRole` (string): Novo papel ('editor' ou 'viewer')

**Retorna**: `Promise<void>`

**Exemplo**:
```javascript
await sharingService.updateShareRole('sprints', sprintId, userId, 'viewer');
```

---

## 📦 Módulos

### Módulo de Autenticação

**Diretório**: `js/modules/auth/`

#### Funções Exportadas

##### `setupLoginListeners()`

Configura event listeners de login.

**Retorna**: `void`

**Exemplo**:
```javascript
import { setupLoginListeners } from './js/modules/auth/index.js';
setupLoginListeners();
```

##### `setupForgotPasswordListeners()`

Configura event listeners de recuperação de senha.

**Retorna**: `void`

##### `setupResetPasswordListeners()`

Configura event listeners de reset de senha.

**Retorna**: `void`

---

### Módulo de Sprints

**Diretório**: `js/modules/sprints/`

#### Funções Exportadas

##### `adicionarSprint(titulo, dependencies)`

Adiciona nova sprint.

**Parâmetros**:
- `titulo` (string): Título da sprint
- `dependencies` (Object): Dependências (sprintService, firestoreService, etc.)

**Retorna**: `Promise<void>`

##### `excluirSprint(sprintId, dependencies)`

Exclui sprint.

**Parâmetros**:
- `sprintId` (string): ID da sprint
- `dependencies` (Object): Dependências

**Retorna**: `Promise<void>`

##### `restaurarSprint(sprintId, dependencies)`

Restaura sprint excluída.

**Parâmetros**:
- `sprintId` (string): ID da sprint
- `dependencies` (Object): Dependências

**Retorna**: `Promise<void>`

---

### Módulo de Exportação

**Diretório**: `js/modules/export/`

#### Funções Exportadas

##### `exportarCenariosParaAzureDevOps(sprintId, tarefaId, getSprint, getTarefa)`

Exporta cenários para Azure DevOps (CSV).

**Parâmetros**:
- `sprintId` (string): ID da sprint
- `tarefaId` (string): ID da tarefa
- `getSprint` (Function): Função para obter sprint
- `getTarefa` (Function): Função para obter tarefa

**Retorna**: `Promise<void>`

**Exemplo**:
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

**Arquivo**: `js/utils/performance.js`

#### Funções

##### `debounce(func, wait)`

Cria função com debounce.

**Parâmetros**:
- `func` (Function): Função a ser executada
- `wait` (number): Tempo de espera em ms

**Retorna**: `Function` - Função com debounce

**Exemplo**:
```javascript
import { debounce } from './js/utils/performance.js';

const debouncedSearch = debounce((query) => {
    console.log('Buscando:', query);
}, 300);

// Chama apenas após 300ms sem novas chamadas
debouncedSearch('termo');
```

##### `throttle(func, limit)`

Cria função com throttle.

**Parâmetros**:
- `func` (Function): Função a ser executada
- `limit` (number): Limite de tempo em ms

**Retorna**: `Function` - Função com throttle

##### `memoize(func)`

Memoiza função (cache de resultados).

**Parâmetros**:
- `func` (Function): Função a ser memoizada

**Retorna**: `Function` - Função memoizada

---

### Segurança

**Arquivo**: `js/utils/security.js`

#### Funções

##### `escapeHtml(str)`

Escapa HTML para prevenir XSS.

**Parâmetros**:
- `str` (string): String a ser escapada

**Retorna**: `string` - String escapada

**Exemplo**:
```javascript
import { escapeHtml } from './js/utils/security.js';

const safe = escapeHtml('<script>alert("XSS")</script>');
// Retorna: &lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;
```

##### `sanitizeInput(input, options)`

Sanitiza input do usuário.

**Parâmetros**:
- `input` (string): Input a ser sanitizado
- `options` (Object, opcional): Opções
  - `allowHtml` (boolean): Permite HTML (padrão: false)
  - `maxLength` (number): Comprimento máximo
  - `trim` (boolean): Remove espaços (padrão: true)

**Retorna**: `string` - Input sanitizado

---

### Loading States

**Arquivo**: `js/utils/loading-states.js`

#### Classe: LoadingStateManager

##### `show(element, message)`

Mostra loading em elemento.

**Parâmetros**:
- `element` (HTMLElement): Elemento
- `message` (string, opcional): Mensagem

**Exemplo**:
```javascript
import { loadingStateManager } from './js/utils/loading-states.js';

loadingStateManager.show(document.getElementById('container'), 'Carregando...');
```

##### `hide(element)`

Remove loading de elemento.

**Parâmetros**:
- `element` (HTMLElement): Elemento

##### `showButtonLoading(button, text)`

Mostra loading em botão.

**Parâmetros**:
- `button` (HTMLElement): Botão
- `text` (string, opcional): Texto alternativo

---

### Toast Notifications

**Arquivo**: `js/utils/toast.js`

#### Funções

##### `toastSuccess(message, duration)`

Mostra toast de sucesso.

**Parâmetros**:
- `message` (string): Mensagem
- `duration` (number, opcional): Duração em ms (padrão: 3000)

**Exemplo**:
```javascript
import { toastSuccess } from './js/utils/toast.js';

toastSuccess('Operação realizada com sucesso!');
```

##### `toastError(message, duration)`

Mostra toast de erro.

**Parâmetros**:
- `message` (string): Mensagem
- `duration` (number, opcional): Duração em ms (padrão: 5000)

##### `toastWarning(message, duration)`

Mostra toast de aviso.

##### `toastInfo(message, duration)`

Mostra toast informativo.

---

## 📊 Estado

### AppState

**Arquivo**: `js/state/AppState.js`

Gerenciador de estado global da aplicação.

#### Propriedades

- `sprints` (Array): Array de sprints
- `selectedSprintId` (string|null): ID da sprint selecionada
- `selectedTarefaId` (string|null): ID da tarefa selecionada
- `currentUser` (User|null): Usuário atual
- `currentUserProfile` (Object|null): Perfil do usuário

#### Métodos

##### `getSprint(id)`

Obtém sprint por ID.

**Parâmetros**:
- `id` (string): ID da sprint

**Retorna**: `Object|null` - Sprint ou null

##### `getTarefa(sprintId, tarefaId)`

Obtém tarefa por ID.

**Parâmetros**:
- `sprintId` (string): ID da sprint
- `tarefaId` (string): ID da tarefa

**Retorna**: `Object|null` - Tarefa ou null

##### `getCenario(sprintId, tarefaId, cenarioId)`

Obtém cenário por ID.

**Parâmetros**:
- `sprintId` (string): ID da sprint
- `tarefaId` (string): ID da tarefa
- `cenarioId` (string): ID do cenário

**Retorna**: `Object|null` - Cenário ou null

##### `setSprints(sprints)`

Define array de sprints.

**Parâmetros**:
- `sprints` (Array): Array de sprints

##### `selectSprint(sprintId)`

Seleciona sprint.

**Parâmetros**:
- `sprintId` (string|null): ID da sprint ou null

---

## 💡 Exemplos de Uso

### Exemplo 1: Criar Sprint com Tarefa

```javascript
import { sprintService } from './js/services/SprintService.js';
import { toastSuccess, toastError } from './js/utils/toast.js';

async function criarSprintComTarefa() {
    try {
        // Cria sprint
        const sprintId = await sprintService.adicionarSprint('Sprint 1');
        toastSuccess('Sprint criada com sucesso!');
        
        // Adiciona tarefa
        const tarefaId = await sprintService.adicionarTarefa(sprintId, 'Tarefa 1');
        toastSuccess('Tarefa adicionada com sucesso!');
        
        return { sprintId, tarefaId };
    } catch (error) {
        toastError('Erro ao criar sprint: ' + error.message);
        throw error;
    }
}
```

### Exemplo 2: Compartilhar Sprint

```javascript
import { sharingService } from './js/services/SharingService.js';
import { toastSuccess } from './js/utils/toast.js';

async function compartilharSprint(sprintId, userEmail) {
    try {
        // Resolve email para UID (função auxiliar necessária)
        const userId = await resolverEmailParaUid(userEmail);
        
        // Compartilha como editor
        await sharingService.shareResource('sprints', sprintId, userId, 'editor');
        toastSuccess(`Sprint compartilhada com ${userEmail}`);
    } catch (error) {
        toastError('Erro ao compartilhar: ' + error.message);
    }
}
```

### Exemplo 3: Exportar Cenários

```javascript
import { exportarCenariosParaAzureDevOps } from './js/modules/export/index.js';
import { appState } from './js/state/AppState.js';

async function exportarCenarios(sprintId, tarefaId) {
    await exportarCenariosParaAzureDevOps(
        sprintId,
        tarefaId,
        (id) => appState.getSprint(id),
        (sprintId, tarefaId) => appState.getTarefa(sprintId, tarefaId)
    );
}
```

### Exemplo 4: Usar Loading States

```javascript
import { loadingStateManager, showButtonLoading, hideButtonLoading } from './js/utils/loading-states.js';

async function salvarDados() {
    const button = document.getElementById('btn-salvar');
    const container = document.getElementById('form-container');
    
    try {
        showButtonLoading(button, 'Salvando...');
        loadingStateManager.show(container);
        
        await salvarNoFirestore();
        
        toastSuccess('Dados salvos com sucesso!');
    } catch (error) {
        toastError('Erro ao salvar: ' + error.message);
    } finally {
        hideButtonLoading(button);
        loadingStateManager.hide(container);
    }
}
```

### Exemplo 5: Usar Touch Gestures

```javascript
import { createTouchGestures, onTouchGesture } from './js/utils/touch-gestures.js';

// Configurar gestos em card de sprint
const sprintCard = document.getElementById('sprint-card');
const gestures = createTouchGestures(sprintCard, {
    swipeThreshold: 50,
    longPressDuration: 500
});

// Swipe left para excluir
onTouchGesture(sprintCard, 'swipeleft', (event) => {
    if (confirm('Deseja excluir esta sprint?')) {
        excluirSprint(sprintId);
    }
});

// Long press para menu de contexto
onTouchGesture(sprintCard, 'longpress', (event) => {
    mostrarMenuContexto(sprintId, event.detail.x, event.detail.y);
});
```

---

## 📚 Referências

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [MDN Web Docs](https://developer.mozilla.org/)

---

**Última atualização**: 2025-01-XX

