---
name: Tela Controle Tempo Gasto
overview: Criar uma nova tela completa para controlar o tempo gasto em tarefas, com entrada manual de horas, listagem, relatórios, gráficos e exportação de dados.
todos:
  - id: add-time-field-tasks
    content: Adicionar estrutura de dados tempoGasto nas tarefas (SprintService e validações)
    status: pending
  - id: create-time-tracking-module
    content: Criar módulo time-tracking com CRUD, renderização, relatórios e exportação
    status: pending
  - id: create-html-view
    content: Criar view HTML view-tempo-gasto com formulário, listagem, estatísticas e gráficos
    status: pending
  - id: add-sidebar-menu
    content: Adicionar item de menu no sidebar para acessar a tela de tempo gasto
    status: pending
  - id: update-views-module
    content: Atualizar módulo views.js para incluir navegação para view-tempo-gasto
    status: pending
  - id: add-event-listeners
    content: Adicionar event listeners no script.js para formulário e ações da tela
    status: pending
    dependencies:
      - create-html-view
  - id: implement-charts
    content: Implementar gráficos usando biblioteca de charts (Chart.js ou similar)
    status: pending
    dependencies:
      - create-time-tracking-module
  - id: implement-export
    content: Implementar funcionalidades de exportação CSV e JSON
    status: pending
    dependencies:
      - create-time-tracking-module
---

# Implementação da Tela de Controle de Tempo Gasto

## Visão Geral

Criar uma nova tela dedicada para controlar o tempo gasto em tarefas, permitindo entrada manual de horas, visualização de estatísticas, gráficos e exportação de dados.

## Estrutura de Dados

### Modificação no Modelo de Tarefa

Adicionar campo `tempoGasto` nas tarefas para armazenar registros de tempo:

```javascript
{
  id: string,
  titulo: string,
  tempoGasto: Array<{
    id: string,
    horas: number,        // Horas trabalhadas (ex: 2.5 = 2h30min)
    data: string,         // ISO date string
    observacoes: string,  // Opcional
    usuarioId: string,   // ID do usuário que registrou
    criadoEm: string     // ISO timestamp
  }>,
  tempoTotal: number,    // Soma total de horas (calculado)
  cenarios: Array<...>
}
```



## Arquivos a Criar/Modificar

### 1. Nova View HTML (`index.html`)

- Adicionar seção `view-tempo-gasto` com:
- Header com título e descrição
- Filtros (por sprint, tarefa, período)
- Formulário de entrada manual de tempo
- Tabela/listagem de registros de tempo
- Seção de estatísticas e gráficos
- Botões de exportação

### 2. Módulo de Tempo Gasto (`js/modules/time-tracking/`)

Criar estrutura modular seguindo o padrão do projeto:

- **`time-tracking-crud.js`**: Operações CRUD de registros de tempo
- `adicionarRegistroTempo(tarefaId, horas, data, observacoes, dependencies)`
- `editarRegistroTempo(tarefaId, registroId, horas, data, observacoes, dependencies)`
- `excluirRegistroTempo(tarefaId, registroId, dependencies)`
- `calcularTempoTotal(tarefa, dependencies)`
- **`time-tracking-render.js`**: Renderização da interface
- `renderizarTelaTempoGasto(dependencies)`
- `renderizarListaRegistros(registros, dependencies)`
- `renderizarEstatisticas(estatisticas, dependencies)`
- `renderizarGraficos(dados, dependencies)`
- **`time-tracking-reports.js`**: Geração de relatórios
- `gerarRelatorioTempo(sprintId, periodo, dependencies)`
- `calcularEstatisticas(sprints, dependencies)`
- `exportarParaCSV(dados, dependencies)`
- `exportarParaJSON(dados, dependencies)`
- **`index.js`**: Exportações do módulo

### 3. Atualização do SprintService (`js/services/SprintService.js`)

Adicionar métodos para gerenciar tempo nas tarefas:

- `adicionarTempoTarefa(sprintId, tarefaId, horas, data, observacoes)`
- `atualizarTempoTarefa(sprintId, tarefaId, registroId, horas, data, observacoes)`
- `removerTempoTarefa(sprintId, tarefaId, registroId)`

### 4. Atualização do Módulo de Views (`js/modules/ui/views.js`)

- Adicionar case `'tempo-gasto'` na função `mostrarView()`
- Incluir lógica para mostrar/ocultar a view `view-tempo-gasto`

### 5. Atualização do Sidebar (`index.html`)

- Adicionar botão de menu `btn-open-tempo-gasto` na seção Workspace
- Ícone de relógio/cronômetro
- Texto: "Tempo Gasto"

### 6. Event Listeners (`script.js`)

- Adicionar event listener para `btn-open-tempo-gasto`
- Conectar formulário de entrada de tempo
- Conectar botões de exportação

## Funcionalidades Detalhadas

### Entrada Manual de Tempo

- Formulário com campos:
- Seleção de Sprint (dropdown)
- Seleção de Tarefa (dropdown filtrado por sprint)
- Campo de horas (input number, aceita decimais: 1.5 = 1h30min)
- Campo de data (date picker, padrão: hoje)
- Campo de observações (textarea opcional)
- Validação:
- Sprint e Tarefa obrigatórios
- Horas > 0
- Data válida

### Listagem de Registros

- Tabela responsiva com colunas:
- Data
- Sprint
- Tarefa
- Horas
- Observações
- Ações (editar/excluir)
- Filtros:
- Por sprint
- Por tarefa
- Por período (data início/fim)
- Por usuário (se houver múltiplos usuários)
- Ordenação:
- Por data (mais recente primeiro)
- Por horas
- Por sprint/tarefa

### Estatísticas e Relatórios

- Cards de métricas:
- Total de horas registradas
- Média diária de horas
- Tarefa com mais tempo gasto
- Sprint com mais tempo gasto
- Períodos:
- Hoje
- Esta semana
- Este mês
- Período customizado

### Gráficos

- Gráfico de barras: Tempo por sprint
- Gráfico de pizza: Distribuição de tempo por tarefa
- Gráfico de linha: Evolução do tempo ao longo do tempo (últimos 30 dias)

### Exportação

- Exportar para CSV:
- Colunas: Data, Sprint, Tarefa, Horas, Observações
- Filtros aplicados respeitados
- Exportar para JSON:
- Estrutura completa dos dados
- Incluir metadados (data de exportação, filtros aplicados)

## Integração com Firestore

- Os registros de tempo serão armazenados dentro das tarefas na coleção `sprints`
- Não será necessária nova coleção
- Atualizações em tempo real via `onSnapshot` já existente

## Fluxo de Dados

```javascript
Usuário preenche formulário
    ↓
time-tracking-crud.js valida e processa
    ↓
SprintService atualiza tarefa no Firestore
    ↓
onSnapshot detecta mudança
    ↓
AppState atualiza estado
    ↓
time-tracking-render.js re-renderiza UI
```



## Considerações de UX

- Feedback visual ao salvar (toast notification)
- Confirmação antes de excluir registro
- Loading states durante operações
- Mensagens de erro claras
- Design consistente com o resto da aplicação (estilo Notion)
- Responsivo para mobile/tablet/desktop

## Testes

- Testar adição de tempo
- Testar edição de tempo