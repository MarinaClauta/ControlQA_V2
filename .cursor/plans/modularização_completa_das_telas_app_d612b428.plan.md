---
name: Modularização Completa das Telas APP
overview: Modularizar a tela APP e todas as telas que dependem dela (painel-tarefas, view-cenarios, view-editar-cenario), criando módulos separados seguindo o padrão do projeto.
todos:
  - id: create-app-module
    content: Criar estrutura do módulo APP (js/modules/app/) com index.js, app-render.js, app-events.js, app-tasks.js
    status: pending
  - id: move-app-render
    content: Mover funções de renderização do dashboard (renderizarSprintsDashboard, renderizarUsuariosCompartilhadosCard) para app-render.js
    status: pending
    dependencies:
      - create-app-module
  - id: move-app-tasks
    content: Mover funções do painel-tarefas (renderizarTarefas, abrirTelaTarefas, selecionarTarefa) para app-tasks.js
    status: pending
    dependencies:
      - create-app-module
  - id: move-app-events
    content: Mover event listeners da view-app para app-events.js
    status: pending
    dependencies:
      - create-app-module
  - id: create-app-init
    content: Criar função initApp() que inicializa view-app e painel-tarefas
    status: pending
    dependencies:
      - move-app-render
      - move-app-tasks
      - move-app-events
  - id: expand-scenarios-module
    content: Expandir módulo scenarios criando scenario-render.js e scenario-view.js
    status: pending
  - id: move-scenarios-render
    content: Mover funções de renderização de cenários (renderizarCenarios, abrirPainelCenarios, criarCardCenarioKanban) para scenario-render.js
    status: pending
    dependencies:
      - expand-scenarios-module
  - id: move-scenarios-view
    content: Mover funções da view-editar-cenario (abrirViewCenario) para scenario-view.js
    status: pending
    dependencies:
      - expand-scenarios-module
  - id: create-scenarios-init
    content: Criar funções initScenariosRender() e initScenarioView()
    status: pending
    dependencies:
      - move-scenarios-render
      - move-scenarios-view
  - id: update-modules-index
    content: Atualizar js/modules/index.js com novos exports
    status: pending
    dependencies:
      - create-app-init
      - create-scenarios-init
  - id: integrate-script-js
    content: "Integrar módulos no script.js: importar e chamar funções init, remover código movido, manter compatibilidade global"
    status: pending
    dependencies:
      - update-modules-index
  - id: update-views-js
    content: Atualizar js/modules/ui/views.js para usar funções exportadas dos módulos
    status: pending
    dependencies:
      - integrate-script-js
---

# Modularização Completa das Telas APP

## Objetivo

Modularizar a tela APP e todas as telas relacionadas que dependem dela, criando módulos separados seguindo o padrão dos outros módulos do projeto.

## Telas a Modularizar

### 1. **view-app** (Tela Principal)

- Dashboard de sprints (grid de cards)
- Painel de tarefas (aparece quando sprint é selecionada)
- Funções principais:
- `renderizarSprintsDashboard()` - renderiza cards de sprints
- `abrirTelaTarefas(sprint)` - abre painel de tarefas
- `renderizarUsuariosCompartilhadosCard()` - renderiza usuários compartilhados

### 2. **painel-tarefas** (Dentro da view-app)

- Renderiza tarefas em formato kanban
- Aparece quando uma sprint é selecionada
- Funções:
- `renderizarTarefas()` - renderiza tarefas no kanban
- `selecionarTarefa(tarefaId)` - seleciona tarefa e abre view-cenarios

### 3. **view-cenarios** (View separada)

- Renderiza cenários em formato kanban
- Abre quando uma tarefa é selecionada
- Funções:
- `renderizarCenarios()` - renderiza cenários no kanban
- `abrirPainelCenarios()` - abre a view de cenários
- `criarCardCenarioKanban()` - cria cards de cenário
- `criarCardCenario()` - cria card detalhado de cenário

### 4. **view-editar-cenario** (View separada)

- Edição de cenário individual
- Abre quando um cenário é clicado
- Funções:
- `abrirViewCenario(cenarioId)` - abre view de edição

## Estrutura de Módulos

### Módulo APP (`js/modules/app/`)

```javascript
js/modules/app/
├── index.js              # Exportações e inicialização
├── app-render.js         # Renderização do dashboard de sprints
├── app-events.js         # Event listeners da view-app
└── app-tasks.js          # Renderização e lógica do painel-tarefas
```

**Funções a mover:**

- `renderizarSprintsDashboard()` → `app-render.js`
- `_renderizarSprintsDashboardOriginal()` → `app-render.js`
- `renderizarUsuariosCompartilhadosCard()` → `app-render.js`
- `abrirTelaTarefas()` → `app-tasks.js`
- `renderizarTarefas()` → `app-tasks.js`
- `selecionarTarefa()` → `app-tasks.js`

**Event listeners:**

- `btn-criar-nova-sprint-dashboard`
- `btn-toggle-ativas-dashboard`
- `btn-toggle-lixeira-dashboard`
- `btn-importar-json-app`
- `btn-criar-primeira-sprint-dashboard`
- `btn-voltar-dashboard`
- Botões nos cards (editar, compartilhar, excluir, restaurar)

### Módulo Scenarios (Expandir `js/modules/scenarios/`)

```javascript
js/modules/scenarios/
├── index.js                    # Já existe
├── scenario-crud.js           # Já existe
├── scenario-modals.js          # Já existe
├── scenario-render.js         # NOVO - Renderização kanban
└── scenario-view.js            # NOVO - View de edição
```

**Funções a mover:**

- `renderizarCenarios()` → `scenario-render.js`
- `abrirPainelCenarios()` → `scenario-render.js`
- `criarCardCenarioKanban()` → `scenario-render.js`
- `criarCardCenario()` → `scenario-render.js`
- `abrirViewCenario()` → `scenario-view.js`
- `fecharPainelCenarios()` → `scenario-render.js`
- `getPainelCenariosElements()` → `scenario-render.js`

**Event listeners relacionados:**

- Event listeners dos cards de cenário
- Event listeners da view-editar-cenario
- Botões de exportação, seleção, etc.

## Dependências Comuns

Todos os módulos precisarão acessar:

- `appState` (via window ou import)
- `estado`, `sprintsExcluidas`, `mostrarLixeira` (variáveis globais)
- `sprintSelecionadaId`, `tarefaSelecionadaId` (variáveis globais)
- Funções utilitárias: `escapeHtml`, `formatarDataRelativa`, `ordenarSprints`
- Funções de sprints: `getSprint`, `excluirSprint`, `restaurarSprint`, `abrirModalSprint`, `abrirModalCompartilhar`
- Funções de tarefas: `getTarefa`
- Funções de UI: `renderizarUI`, `mostrarView`
- Serviços: `firestoreService`, `USERS_COLLECTION`
- `currentUser` (via window)

## Função de Inicialização

Cada módulo terá uma função `init*()`:

```javascript
// js/modules/app/index.js
export function initApp() {
  // Inicializa view-app e painel-tarefas
  // Configura event listeners
  // Retorna funções públicas
}

// js/modules/scenarios/scenario-render.js
export function initScenariosRender() {
  // Inicializa view-cenarios
  // Configura event listeners
}

// js/modules/scenarios/scenario-view.js
export function initScenarioView() {
  // Inicializa view-editar-cenario
  // Configura event listeners
}
```



## Integração

### 1. Atualizar `js/modules/index.js`

```javascript
export * from './app/index.js';
export * from './scenarios/index.js'; // Já existe, adicionar novos exports
```



### 2. Atualizar `script.js`

- Importar módulos: `import { initApp } from './js/modules/app/index.js';`
- Importar módulos de scenarios: `import { initScenariosRender, initScenarioView } from './js/modules/scenarios/...';`
- Chamar inicializações na ordem correta
- Remover funções movidas
- Manter referências globais para compatibilidade: `window.renderizarSprintsDashboard`, `window.renderizarTarefas`, `window.renderizarCenarios`, etc.

### 3. Atualizar `js/modules/ui/views.js`

- Chamar funções de renderização quando views forem exibidas (se exportadas pelos módulos)

## Ordem de Implementação

1. **Módulo APP** (view-app + painel-tarefas)

- Criar estrutura de arquivos
- Mover funções de renderização
- Mover event listeners
- Criar `initApp()`
- Integrar no script.js

2. **Módulo Scenarios - Render** (view-cenarios)

- Expandir módulo scenarios
- Mover funções de renderização de cenários
- Mover `abrirPainelCenarios()`
- Criar `initScenariosRender()`
- Integrar no script.js

3. **Módulo Scenarios - View** (view-editar-cenario)

- Criar `scenario-view.js`
- Mover `abrirViewCenario()`
- Mover event listeners da view
- Criar `initScenarioView()`
- Integrar no script.js

## Considerações

- Manter compatibilidade com código existente que chama funções globalmente
- Event listeners devem ser configurados apenas uma vez na inicialização
- Usar o mesmo padrão de estrutura dos outros módulos (ex: `video-frame-extractor.js`)
- Garantir que a ordem de inicialização respeite dependências (app → tasks → scenarios)