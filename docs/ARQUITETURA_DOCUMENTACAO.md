# Documentação Arquitetural - Control QA V2

**Data**: 2025-01-XX  
**Versão**: 2.0.0

---

## 📋 Sumário

- [Visão Geral](#visão-geral)
- [Arquitetura](#arquitetura)
- [Padrões de Design](#padrões-de-design)
- [Decisões Arquiteturais](#decisões-arquiteturais)
- [Fluxo de Dados](#fluxo-de-dados)
- [Estrutura de Módulos](#estrutura-de-módulos)

---

## 🏗️ Visão Geral

O Control QA V2 é uma aplicação web moderna construída com JavaScript ES6+, Firebase (Firestore + Auth), e uma arquitetura modular.

### Stack Tecnológico

- **Frontend**: JavaScript ES6+ (módulos)
- **Backend**: Firebase (Firestore, Auth)
- **UI**: Tailwind CSS
- **Build**: PostCSS
- **Testes**: Vitest (unitários), Playwright (E2E)

### Princípios Arquiteturais

1. **Modularidade**: Código organizado em módulos independentes
2. **Separação de Responsabilidades**: Serviços, módulos, utilitários separados
3. **Dependency Injection**: Dependências passadas como parâmetros
4. **Estado Centralizado**: AppState como fonte única de verdade
5. **Code Splitting**: Carregamento sob demanda de módulos

---

## 🏛️ Arquitetura

### Camadas

```
┌─────────────────────────────────────┐
│         UI Layer (Views)            │
│  (index.html, módulos/ui/)          │
└─────────────────────────────────────┘
                  │
┌─────────────────────────────────────┐
│      Module Layer (Módulos)        │
│  (auth, sprints, tasks, etc.)       │
└─────────────────────────────────────┘
                  │
┌─────────────────────────────────────┐
│      Service Layer (Serviços)      │
│  (AuthService, SprintService, etc.) │
└─────────────────────────────────────┘
                  │
┌─────────────────────────────────────┐
│      State Layer (Estado)           │
│  (AppState)                         │
└─────────────────────────────────────┘
                  │
┌─────────────────────────────────────┐
│      Data Layer (Firestore)         │
│  (Firebase Firestore)                │
└─────────────────────────────────────┘
```

### Componentes Principais

#### 1. Estado (State Layer)

**AppState** (`js/state/AppState.js`)
- Gerenciador de estado global
- Sincronizado com Firestore
- Fonte única de verdade

**Propriedades**:
- `sprints`: Array de sprints
- `selectedSprintId`: Sprint selecionada
- `currentUser`: Usuário atual
- `currentUserProfile`: Perfil do usuário

#### 2. Serviços (Service Layer)

**AuthService** (`js/services/AuthService.js`)
- Autenticação (login, signup, logout)
- Gerenciamento de sessão
- Recuperação de senha

**SprintService** (`js/services/SprintService.js`)
- CRUD de sprints
- Operações de tarefas
- Validações de negócio

**FirestoreService** (`js/services/FirestoreService.js`)
- Abstração do Firestore
- Operações CRUD
- Subscriptions em tempo real

**SharingService** (`js/services/SharingService.js`)
- Compartilhamento de recursos
- Gerenciamento de permissões
- Transferência de propriedade

#### 3. Módulos (Module Layer)

Módulos organizados por funcionalidade:

- **auth/**: Autenticação (login, signup, password reset)
- **sprints/**: Gerenciamento de sprints (CRUD, modals, list)
- **tasks/**: Gerenciamento de tarefas (CRUD, modals)
- **scenarios/**: Gerenciamento de cenários (CRUD, modals)
- **dashboard/**: Dashboard (render, metrics)
- **export/**: Exportação (CSV, PDF, etc.)
- **ui/**: Componentes UI (views, modals)

#### 4. Utilitários (Utils Layer)

Utilitários organizados por categoria:

- **performance.js**: Debounce, throttle, memoize
- **security.js**: Sanitização, escape HTML
- **loading-states.js**: Loading states
- **toast.js**: Toast notifications
- **accessibility.js**: Acessibilidade
- **responsive.js**: Responsividade
- **touch-gestures.js**: Touch gestures
- E mais...

---

## 🎨 Padrões de Design

### 1. Dependency Injection

Módulos recebem dependências via parâmetros:

```javascript
// ✅ Bom
async function adicionarSprint(titulo, dependencies) {
    const { sprintService, firestoreService, currentUser } = dependencies;
    // Usa dependências
}

// ❌ Ruim
async function adicionarSprint(titulo) {
    // Usa window.sprintService (acoplamento)
}
```

### 2. Service Pattern

Serviços encapsulam lógica de negócio:

```javascript
class SprintService {
    constructor(appState, firestoreService) {
        this.appState = appState;
        this.firestoreService = firestoreService;
    }
    
    async adicionarSprint(titulo) {
        // Lógica de negócio aqui
    }
}
```

### 3. State Management

Estado centralizado em AppState:

```javascript
class AppState {
    constructor() {
        this.sprints = [];
        this.selectedSprintId = null;
    }
    
    getSprint(id) {
        return this.sprints.find(s => s.id === id);
    }
}
```

### 4. Module Pattern

Módulos exportam funções específicas:

```javascript
// js/modules/sprints/index.js
export { adicionarSprint } from './sprint-crud.js';
export { renderizarSprints } from './sprint-list.js';
```

### 5. Error Handling

Tratamento centralizado de erros:

```javascript
import { handleError, withErrorHandling } from './js/modules/error-handler.js';

// Wrapper automático
const safeFunction = withErrorHandling(async () => {
    // Código que pode falhar
});
```

---

## 🎯 Decisões Arquiteturais

### 1. Por que Módulos ES6?

**Decisão**: Usar módulos ES6 ao invés de bundler (Webpack, Vite)

**Razões**:
- Simplicidade (sem build step)
- Suporte nativo em navegadores modernos
- Code splitting nativo
- Desenvolvimento mais rápido

**Trade-offs**:
- Múltiplas requisições HTTP (mitigado com HTTP/2)
- Sem tree shaking automático (mitigado com imports nomeados)

### 2. Por que AppState Centralizado?

**Decisão**: Estado centralizado em AppState ao invés de múltiplas variáveis globais

**Razões**:
- Fonte única de verdade
- Facilita debugging
- Sincronização automática com Firestore
- Prevenção de inconsistências

**Trade-offs**:
- Pode ser overkill para estado simples (aceitável)

### 3. Por que Dependency Injection?

**Decisão**: Passar dependências como parâmetros ao invés de usar globais

**Razões**:
- Testabilidade
- Baixo acoplamento
- Flexibilidade
- Facilita migração futura

**Trade-offs**:
- Mais verboso (aceitável)
- Requer disciplina (mitigado com padrões)

### 4. Por que Code Splitting?

**Decisão**: Carregar módulos sob demanda

**Razões**:
- Redução de bundle inicial
- Melhor performance
- Carregamento mais rápido
- Experiência melhor em mobile

**Trade-offs**:
- Complexidade adicional (mitigado com utilitários)
- Possível delay no carregamento (mitigado com preload)

---

## 🔄 Fluxo de Dados

### Fluxo: Criar Sprint

```
1. Usuário clica em "Nova Sprint"
   ↓
2. Módulo UI captura evento
   ↓
3. Módulo sprints/adicionarSprint() chamado
   ↓
4. SprintService.adicionarSprint() executado
   ↓
5. FirestoreService.add() salva no Firestore
   ↓
6. Firestore Security Rules validam
   ↓
7. Firestore retorna documento criado
   ↓
8. AppState atualizado com nova sprint
   ↓
9. UI re-renderizada automaticamente
   ↓
10. Toast de sucesso exibido
```

### Fluxo: Sincronização em Tempo Real

```
1. Usuário autenticado
   ↓
2. subscribeToSprints() chamado
   ↓
3. FirestoreService.subscribe() cria listener
   ↓
4. Firestore envia atualizações em tempo real
   ↓
5. AppState atualizado
   ↓
6. UI re-renderizada (com debounce/throttle)
```

---

## 📦 Estrutura de Módulos

### Padrão de Módulo

Cada módulo segue esta estrutura:

```
module-name/
├── module-crud.js      # Operações CRUD
├── module-list.js      # Renderização de lista
├── module-modals.js    # Modais
└── index.js            # Exportações centralizadas
```

### Exemplo: Módulo de Sprints

```javascript
// js/modules/sprints/sprint-crud.js
export async function adicionarSprint(titulo, dependencies) {
    // Lógica de criação
}

// js/modules/sprints/sprint-list.js
export function renderizarSprints(sprints) {
    // Lógica de renderização
}

// js/modules/sprints/index.js
export { adicionarSprint, excluirSprint } from './sprint-crud.js';
export { renderizarSprints } from './sprint-list.js';
```

---

## 🔐 Segurança

### Validação em Camadas

1. **Cliente**: Validação de formulários
2. **Servidor**: Firestore Security Rules
3. **Sanitização**: Utilitários de segurança

### Firestore Security Rules

```javascript
// firestore.rules
match /sprints/{sprintId} {
    allow create: if canCreate() && isValidSprintData();
    allow update: if canWrite(resource.data) && isValidSprintData();
    allow delete: if isOwner(resource.data);
}
```

---

## ⚡ Performance

### Otimizações Implementadas

1. **Code Splitting**: Módulos carregados sob demanda
2. **Cache**: Cache de queries Firestore
3. **Debounce/Throttle**: Limitação de renderizações
4. **Batch Operations**: Operações em lote
5. **Lazy Loading**: Imagens e módulos

### Estratégias de Cache

- **Módulos**: Cache em memória (Map)
- **Queries**: Cache com TTL (5 minutos)
- **Service Worker**: Cache de recursos estáticos

---

## 🧪 Testes

### Estrutura de Testes

```
tests/
├── crud/           # Testes unitários CRUD
├── e2e/            # Testes E2E
├── integration/    # Testes de integração
└── helpers/        # Helpers para testes
```

### Cobertura

- ✅ CRUD de sprints, tarefas, cenários
- ✅ Testes E2E de fluxos principais
- ✅ Testes de integração
- ⚠️ Cobertura não medida (meta: >80%)

---

## 📚 Referências

- [Documentação de API](./API_DOCUMENTATION.md)
- [Guia de Uso Completo](./GUIA_USO_COMPLETO.md)
- [Melhorias Implementadas](./MELHORIAS_IMPLEMENTADAS.md)
- [Arquitetura Finalizada](./ARQUITETURA_FINALIZADA.md)

---

**Última atualização**: 2025-01-XX

