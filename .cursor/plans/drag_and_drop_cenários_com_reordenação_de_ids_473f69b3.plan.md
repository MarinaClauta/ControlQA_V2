---
name: Drag and Drop Cenários com Reordenação de IDs
overview: Implementar funcionalidade de drag and drop para os cards de cenários de teste, permitindo reordenar dentro da mesma coluna (status) e arrastar entre colunas diferentes. Quando a ordem mudar, os IDs dos cenários serão atualizados para refletir a nova posição dentro da tarefa (CT-000001, CT-000002, etc.).
todos:
  - id: add-drag-attributes
    content: Adicionar atributos draggable e data-attributes nos cards de cenários em criarCardCenarioKanban()
    status: completed
  - id: implement-drag-handlers
    content: Implementar handlers de drag and drop (dragstart, dragover, drop, dragend) em script.js
    status: completed
    dependencies:
      - add-drag-attributes
  - id: create-reorder-function
    content: Criar função reordenarCenarios() para atualizar ordem do array e chamar reatribuição de IDs
    status: completed
    dependencies:
      - implement-drag-handlers
  - id: create-id-reatribution
    content: Criar função reatribuirIdsCenarios() em helpers.js para gerar IDs baseados em posição
    status: completed
  - id: add-service-method
    content: Adicionar método reordenarCenarios() no SprintService.js para persistir mudanças
    status: completed
    dependencies:
      - create-reorder-function
      - create-id-reatribution
  - id: add-visual-feedback
    content: Adicionar estilos CSS e classes para feedback visual durante drag (opacidade, bordas, cursor)
    status: completed
    dependencies:
      - implement-drag-handlers
  - id: integrate-render
    content: Integrar drag and drop com renderizarCenarios() e adicionar event listeners após renderização
    status: completed
    dependencies:
      - add-drag-attributes
      - implement-drag-handlers
  - id: test-permissions
    content: Adicionar verificação de permissões antes de permitir drag (apenas editores podem arrastar)
    status: completed
    dependencies:
      - implement-drag-handlers
---

# Imple

mentação de Drag and Drop para Cenários com Reordenação de IDs

## Objetivo

Permitir que o usuário arraste os cards de cenários de teste para reordená-los, tanto dentro da mesma coluna (status) quanto entre colunas diferentes. Quando a ordem mudar, os IDs serão atualizados para refletir a posição dentro da tarefa.

## Arquitetura

### Fluxo de Dados

```mermaid
graph TD
    A[Usuário arrasta card] --> B[HTML5 Drag and Drop]
    B --> C[Calcular nova posição]
    C --> D[Reordenar array de cenários]
    D --> E[Reatribuir IDs baseado em posição]
    E --> F[Atualizar Firestore]
    F --> G[onSnapshot atualiza UI]
```



### Componentes Principais

1. **Sistema de Drag and Drop**

- Usar HTML5 Drag and Drop API nativa (sem dependências externas)
- Implementar handlers para `dragstart`, `dragover`, `drop`, `dragend`
- Feedback visual durante o arraste

2. **Reordenação de IDs**

- Função para reatribuir IDs baseado na posição no array
- Formato: `CT-000001`, `CT-000002`, etc. (6 dígitos)
- Atualizar apenas os IDs afetados pela mudança de posição

3. **Persistência**

- Atualizar array de cenários na tarefa
- Salvar no Firestore via `SprintService.atualizarTarefas()`
- Sincronizar com `AppState`

## Implementação

### Arquivos a Modificar

1. **[script.js](script.js)**

- Adicionar atributos `draggable="true"` nos cards de cenários
- Implementar funções de drag and drop
- Função `reordenarCenarios()` para atualizar ordem e IDs
- Integrar com `renderizarCenarios()`

2. **[js/services/SprintService.js](js/services/SprintService.js)**

- Adicionar método `reordenarCenarios()` para atualizar ordem e IDs
- Garantir que IDs sejam únicos dentro da tarefa

3. **[js/utils/helpers.js](js/utils/helpers.js)**

- Adicionar função `reatribuirIdsCenarios()` para gerar IDs baseados em posição

### Detalhes de Implementação

#### 1. Modificar `criarCardCenarioKanban()` em `script.js`

- Adicionar `draggable="true"` no elemento do card
- Adicionar `data-cenario-id` e `data-cenario-index` para rastreamento
- Adicionar classes CSS para feedback visual (`dragging`, `drag-over`)

#### 2. Implementar Handlers de Drag and Drop

- `onDragStart`: Armazenar dados do cenário sendo arrastado
- `onDragOver`: Prevenir comportamento padrão e permitir drop
- `onDrop`: Calcular nova posição, reordenar array, atualizar IDs
- `onDragEnd`: Limpar estados visuais

#### 3. Função `reordenarCenarios()`

```javascript
async function reordenarCenarios(sprintId, tarefaId, cenarioId, novaPosicao, novoStatus) {
    // 1. Obter tarefa atual
    // 2. Reordenar array de cenários
    // 3. Reatribuir IDs baseado em posição
    // 4. Atualizar via SprintService
}
```



#### 4. Função `reatribuirIdsCenarios()` em `helpers.js`

- Receber array de cenários ordenados
- Gerar IDs sequenciais: `CT-000001`, `CT-000002`, etc.
- Preservar outros dados dos cenários

#### 5. Atualizar `renderizarCenarios()`

- Garantir que cards tenham atributos de drag and drop
- Adicionar event listeners após renderização
- Suportar reordenação dentro da mesma coluna e entre colunas

### Considerações

- **Permissões**: Verificar se usuário tem permissão de edição antes de permitir drag
- **Feedback Visual**: Mostrar indicador visual durante arraste (opacidade, borda)
- **Validação**: Garantir que IDs permaneçam únicos após reordenação
- **Sincronização**: Usar atualização otimista da UI antes da confirmação do Firestore
- **Performance**: Evitar re-renderização completa, atualizar apenas cards afetados