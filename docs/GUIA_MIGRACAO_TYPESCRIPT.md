# Guia de Migração para TypeScript - Control QA V2

**Data**: 2025-01-XX  
**Status**: 📋 Plano de Migração

---

## 📋 Sumário

- [Visão Geral](#visão-geral)
- [Estratégia de Migração](#estratégia-de-migração)
- [Passo a Passo](#passo-a-passo)
- [Configuração](#configuração)
- [Exemplos](#exemplos)
- [Boas Práticas](#boas-práticas)

---

## 🎯 Visão Geral

Este guia descreve como migrar o projeto Control QA V2 de JavaScript para TypeScript de forma gradual e segura.

### Por que TypeScript?

- ✅ **Type Safety**: Previne erros em tempo de compilação
- ✅ **Melhor Autocomplete**: IDEs oferecem melhor sugestão de código
- ✅ **Refactoring Seguro**: Facilita mudanças no código
- ✅ **Documentação**: Tipos servem como documentação
- ✅ **Manutenibilidade**: Código mais fácil de manter

### Estratégia

Migração **gradual** e **incremental**:
1. Adicionar TypeScript ao projeto sem quebrar código existente
2. Migrar módulos um por vez
3. Manter compatibilidade com JavaScript durante a migração
4. Adicionar tipos progressivamente

---

## 🚀 Estratégia de Migração

### Fase 1: Preparação (Sem Mudanças no Código)

1. Instalar TypeScript e dependências
2. Configurar `tsconfig.json`
3. Configurar build para suportar ambos (JS e TS)
4. Adicionar tipos básicos para bibliotecas externas

### Fase 2: Tipos Básicos

1. Criar arquivos `.d.ts` para tipos globais
2. Adicionar tipos para interfaces principais
3. Tipar utilitários básicos

### Fase 3: Migração Gradual

1. Migrar utilitários primeiro (menos dependências)
2. Migrar serviços
3. Migrar módulos
4. Migrar `script.js` por último

### Fase 4: Finalização

1. Remover JavaScript antigo
2. Configurar build apenas para TypeScript
3. Adicionar verificações de tipo no CI/CD

---

## 📝 Passo a Passo

### Passo 1: Instalar TypeScript

```bash
npm install --save-dev typescript @types/node
```

### Passo 2: Criar `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "moduleResolution": "node",
    "outDir": "./dist",
    "rootDir": "./",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "allowJs": true,
    "checkJs": false,
    "noEmit": true,
    "isolatedModules": true,
    "allowSyntheticDefaultImports": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./js/*"],
      "@utils/*": ["./js/utils/*"],
      "@services/*": ["./js/services/*"],
      "@modules/*": ["./js/modules/*"]
    }
  },
  "include": [
    "js/**/*",
    "*.js"
  ],
  "exclude": [
    "node_modules",
    "dist",
    "tests"
  ]
}
```

### Passo 3: Criar Tipos Globais

Criar `js/types/global.d.ts`:

```typescript
// Tipos globais
declare global {
  interface Window {
    appState: any;
    firestoreService: any;
    authService: any;
    sprintService: any;
    sharingService: any;
    reportError: (error: Error | unknown, context?: Record<string, any>) => void;
  }
}

export {};
```

### Passo 4: Tipar Interfaces Principais

Criar `js/types/interfaces.ts`:

```typescript
// Interfaces principais
export interface Sprint {
  id: string;
  nome: string;
  tarefas: Tarefa[];
  ownerId: string;
  sharedWith: Record<string, string>;
  sharedWithIds: string[];
  criadaEm: string;
  excluida?: boolean;
  excluidaEm?: string;
  excluidaPor?: string;
}

export interface Tarefa {
  id: string;
  titulo: string;
  cenarios: Cenario[];
  status?: string;
}

export interface Cenario {
  id: string;
  titulo: string;
  funcionalidade?: string;
  passos?: string;
  resultadoEsperado?: string;
  status?: string;
  evidencias?: string[];
  observacoes?: string;
}

export interface User {
  uid: string;
  email: string | null;
  displayName?: string | null;
}
```

### Passo 5: Migrar Utilitário (Exemplo)

**Antes** (`js/utils/helpers.js`):
```javascript
export function gerarId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
```

**Depois** (`js/utils/helpers.ts`):
```typescript
/**
 * Gera um ID único
 * @returns {string} ID único
 */
export function gerarId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
```

### Passo 6: Migrar Serviço (Exemplo)

**Antes** (`js/services/FirestoreService.js`):
```javascript
export class FirestoreService {
    constructor(appState) {
        this.appState = appState;
    }
    
    async get(collection, docId) {
        // ...
    }
}
```

**Depois** (`js/services/FirestoreService.ts`):
```typescript
import type { AppState } from '../state/AppState.js';

export class FirestoreService {
    private appState: AppState;
    private subscriptions: Map<string, () => void>;
    
    constructor(appState: AppState) {
        this.appState = appState;
        this.subscriptions = new Map();
    }
    
    async get(collection: string, docId: string): Promise<any | null> {
        // ...
    }
}
```

---

## ⚙️ Configuração

### package.json

Adicionar scripts:

```json
{
  "scripts": {
    "type-check": "tsc --noEmit",
    "type-check:watch": "tsc --noEmit --watch",
    "build:ts": "tsc",
    "dev:ts": "tsc --watch"
  }
}
```

### VS Code

Criar `.vscode/settings.json`:

```json
{
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "editor.codeActionsOnSave": {
    "source.fixAll": true
  }
}
```

---

## 💡 Exemplos

### Exemplo 1: Tipar Função com Parâmetros

```typescript
// Antes (JS)
export function adicionarSprint(titulo, dependencies) {
    // ...
}

// Depois (TS)
export async function adicionarSprint(
    titulo: string,
    dependencies: {
        sprintService: SprintService;
        firestoreService: FirestoreService;
        currentUser: User | null;
        mostrarModalAviso: (message: string) => void;
        mostrarModalErro: (message: string) => void;
    }
): Promise<void> {
    // ...
}
```

### Exemplo 2: Tipar Classe

```typescript
// Antes (JS)
export class Logger {
    debug(message, context = {}) {
        // ...
    }
}

// Depois (TS)
export class Logger {
    private config: LoggerConfig;
    
    constructor(config?: Partial<LoggerConfig>) {
        this.config = { ...defaultConfig, ...config };
    }
    
    debug(message: string, context: Record<string, any> = {}): void {
        // ...
    }
}
```

### Exemplo 3: Tipar Eventos

```typescript
// Tipos para eventos
export type AnalyticsEvent = 
    | { type: 'login'; userId: string }
    | { type: 'sprint_created'; sprintId: string }
    | { type: 'error'; error: Error };

// Função tipada
export function trackEvent(event: AnalyticsEvent): void {
    // ...
}
```

---

## ✅ Boas Práticas

### 1. Use `any` com Cautela

```typescript
// ❌ Ruim
function processData(data: any) {
    // ...
}

// ✅ Bom
function processData(data: Sprint | Tarefa | Cenario) {
    // ...
}
```

### 2. Use Union Types

```typescript
// ✅ Bom
type Status = 'pendente' | 'aprovado' | 'falhou';
type LogLevel = 'debug' | 'info' | 'warn' | 'error';
```

### 3. Use Interfaces para Objetos

```typescript
// ✅ Bom
interface Config {
    apiUrl: string;
    timeout: number;
    retries?: number; // Opcional
}
```

### 4. Use Type Guards

```typescript
function isSprint(data: unknown): data is Sprint {
    return (
        typeof data === 'object' &&
        data !== null &&
        'id' in data &&
        'nome' in data &&
        'tarefas' in data
    );
}
```

### 5. Documente com JSDoc + Types

```typescript
/**
 * Adiciona uma nova sprint
 * @param titulo - Título da sprint
 * @param dependencies - Dependências necessárias
 * @returns Promise que resolve quando a sprint é criada
 * @throws {Error} Se o título for inválido
 */
export async function adicionarSprint(
    titulo: string,
    dependencies: SprintDependencies
): Promise<string> {
    // ...
}
```

---

## 🔄 Ordem Recomendada de Migração

1. **Utilitários** (`js/utils/`)
   - Menos dependências
   - Mais fácil de testar
   - Exemplos: `helpers.js`, `validators.js`, `formatters.js`

2. **Tipos e Interfaces** (`js/types/`)
   - Criar tipos compartilhados
   - Interfaces principais

3. **Serviços** (`js/services/`)
   - Lógica de negócio
   - Exemplos: `FirestoreService.ts`, `AuthService.ts`

4. **Módulos** (`js/modules/`)
   - Funcionalidades específicas
   - Exemplos: `sprints/`, `tasks/`, `scenarios/`

5. **Estado** (`js/state/`)
   - AppState e gerenciamento de estado

6. **Script Principal** (`script.js`)
   - Último a migrar (mais complexo)

---

## 🛠️ Ferramentas Úteis

### TypeScript ESLint

```bash
npm install --save-dev @typescript-eslint/parser @typescript-eslint/eslint-plugin
```

### Type Coverage

```bash
npm install --save-dev type-coverage
npx type-coverage
```

### ts-node (para testes)

```bash
npm install --save-dev ts-node
```

---

## 📚 Recursos

- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [TypeScript Deep Dive](https://basarat.gitbook.io/typescript/)
- [Migrating from JavaScript](https://www.typescriptlang.org/docs/handbook/migrating-from-javascript.html)

---

## ⚠️ Notas Importantes

1. **Compatibilidade**: Durante a migração, JavaScript e TypeScript podem coexistir
2. **Build**: Configure para suportar ambos durante a transição
3. **Testes**: Mantenha testes funcionando durante a migração
4. **Incremental**: Migre um módulo por vez
5. **Tipos Graduais**: Adicione tipos progressivamente, não tudo de uma vez

---

**Última atualização**: 2025-01-XX  
**Status**: 📋 Plano de Migração (não implementado ainda)

