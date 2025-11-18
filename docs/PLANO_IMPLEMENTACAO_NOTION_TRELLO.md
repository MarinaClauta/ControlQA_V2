# Plano de Implementação - Design Notion/Trello

## 📋 Resumo

Este documento detalha todas as alterações necessárias para implementar o design Notion/Trello na tela de app, mantendo **100% das funcionalidades atuais**.

## 🎯 Objetivo

Transformar a interface atual em um design híbrido Notion/Trello com:
- **Sidebar estilo Notion**: Cores suaves, tipografia limpa, espaçamentos generosos
- **Board Kanban estilo Trello**: Colunas horizontais para organizar tarefas por status
- **Funcionalidades preservadas**: Todas as funcionalidades atuais devem continuar funcionando

---

## 📊 Análise do Estado Atual

### Estrutura Atual

1. **Sidebar de Sprints** (`#painel-sprints`)
   - Background com gradiente indigo
   - Cards de sprint com gradiente quando selecionado
   - Lista de sprints ativas e lixeira

2. **Área Principal** (`#painel-tarefas`)
   - Header com título e botões de ação
   - Resumo de status (gráfico de barras)
   - Grid de tarefas (4 colunas responsivas)
   - Cards de tarefa individuais

3. **Painel de Cenários** (`#painel-cenarios`)
   - Overlay fullscreen
   - Lista de cenários da tarefa selecionada

### Funcionalidades que DEVEM ser preservadas

- ✅ Seleção de sprints
- ✅ Criação/edição/exclusão de sprints
- ✅ Criação/edição/exclusão de tarefas
- ✅ Criação/edição/exclusão de cenários
- ✅ Compartilhamento de sprints
- ✅ Filtro de sprints (Ativas/Lixeira)
- ✅ Resumo de status dos cenários
- ✅ Navegação entre tarefas e cenários
- ✅ Responsividade mobile/desktop
- ✅ Permissões de usuário (owner, editor, viewer)
- ✅ Todas as validações e regras de negócio

---

## 🔄 Alterações Necessárias

### 1. Sidebar de Sprints - Estilo Notion

#### 1.1 HTML (`index.html`)

**Localização**: Linha ~254 (`<div id="painel-sprints">`)

**Alterações**:

```html
<!-- ANTES -->
<div id="painel-sprints" class="fixed lg:static inset-y-16 lg:inset-y-0 left-0 lg:left-auto w-72 bg-gradient-to-b from-indigo-50 to-white border-r border-indigo-100 p-4 sm:p-5 overflow-y-auto flex-shrink-0 shadow-lg lg:shadow-sm z-30 lg:z-auto transform -translate-x-full lg:translate-x-0 transition-transform duration-300 ease-in-out">

<!-- DEPOIS -->
<div id="painel-sprints" class="fixed lg:static inset-y-16 lg:inset-y-0 left-0 lg:left-auto w-64 bg-white border-r border-gray-200 flex flex-col flex-shrink-0 z-30 lg:z-auto transform -translate-x-full lg:translate-x-0 transition-transform duration-300 ease-in-out" style="border-color: rgba(55, 53, 47, 0.09);">
```

**Estrutura Interna**:

```html
<!-- Header Sidebar -->
<div class="px-3 py-2 border-b" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center gap-2 px-2 py-1.5">
        <div class="w-5 h-5 rounded flex items-center justify-center" style="background: rgb(46, 170, 220);">
            <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
        </div>
        <span class="text-sm font-semibold" style="color: rgb(55, 53, 47);">Sprints</span>
    </div>
</div>

<!-- Botão Nova Sprint -->
<div class="px-3 py-2 border-b" style="border-color: rgba(55, 53, 47, 0.09);">
    <button id="btn-adicionar-sprint" class="w-full px-2 py-1.5 rounded text-sm flex items-center justify-center gap-1.5 transition-colors" style="background: rgba(55, 53, 47, 0.08); color: rgb(55, 53, 47);">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
        </svg>
        Nova Sprint
    </button>
</div>

<!-- Toggle Ativas/Lixeira -->
<div class="px-3 py-2 border-b" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex gap-1 p-0.5 rounded" style="background: rgba(55, 53, 47, 0.06);">
        <button id="btn-toggle-ativas" class="flex-1 px-2 py-1 text-xs font-medium rounded transition-all" style="background: white; box-shadow: rgba(15, 15, 15, 0.1) 0px 1px 2px; color: rgb(55, 53, 47);">
            Ativas
        </button>
        <button id="btn-toggle-lixeira" class="flex-1 px-2 py-1 text-xs font-medium rounded transition-all relative" style="color: rgba(55, 53, 47, 0.65);">
            Lixeira
            <span id="badge-lixeira-contador" class="hidden absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">0</span>
        </button>
    </div>
</div>

<!-- Lista de Sprints -->
<div class="flex-1 overflow-y-auto px-2 py-2" style="scrollbar-width: thin;">
    <ul id="lista-sprints" class="space-y-0.5"></ul>
    
    <!-- Lista de Sprints Excluídas (Lixeira) -->
    <div id="secao-lixeira" class="hidden">
        <div class="mb-3 flex items-center px-2" style="color: rgba(55, 53, 47, 0.65);">
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
            <span class="text-sm font-medium">Sprints Excluídas</span>
        </div>
        <ul id="lista-sprints-excluidas" class="space-y-0.5"></ul>
        <div id="lixeira-vazia" class="hidden py-8 text-center" style="color: rgba(55, 53, 47, 0.4);">
            <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
            <p class="text-sm">Nenhuma sprint excluída</p>
        </div>
    </div>
</div>
```

#### 1.2 JavaScript (`script.js`)

**Função**: `renderizarSprintsAtivas` (linha ~1244)

**Alterações**:

```javascript
// ANTES
item.className = `p-4 rounded-xl cursor-pointer transition-all duration-200 ${
    isSelected 
        ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-lg transform scale-105' 
        : 'bg-white hover:bg-indigo-50 text-gray-700 hover:text-indigo-700 hover:shadow-md border border-gray-100'
}`;

// DEPOIS
item.className = `px-2 py-1.5 rounded cursor-pointer transition-all duration-150 mb-0.5 ${
    isSelected 
        ? 'bg-blue-50 border border-blue-200' 
        : 'hover:bg-gray-50 border border-transparent hover:border-gray-200'
}`;
item.style.backgroundColor = isSelected ? 'rgba(46, 170, 220, 0.1)' : '';
item.style.color = isSelected ? 'rgb(55, 53, 47)' : 'rgb(55, 53, 47)';

// Conteúdo do card melhorado
const totalTarefas = sprint.tarefas ? sprint.tarefas.length : 0;
const totalCenarios = sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios?.length || 0), 0) : 0;

item.innerHTML = `
    <div class="flex items-center gap-2 mb-1">
        <svg class="w-3.5 h-3.5 ${isSelected ? 'text-blue-600' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: ${isSelected ? 'rgb(46, 170, 220)' : 'rgba(55, 53, 47, 0.4)'};">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
        </svg>
        <span class="text-sm font-medium flex-1 truncate" style="color: rgb(55, 53, 47);">${sprint.nome}</span>
    </div>
    ${totalTarefas > 0 || totalCenarios > 0 ? `
        <div class="flex items-center gap-3 text-xs ml-5" style="color: rgba(55, 53, 47, 0.4);">
            <span class="flex items-center gap-1">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                </svg>
                ${totalTarefas} tarefa${totalTarefas !== 1 ? 's' : ''}
            </span>
            <span class="flex items-center gap-1">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
                ${totalCenarios} cenário${totalCenarios !== 1 ? 's' : ''}
            </span>
        </div>
    ` : ''}
`;
```

---

### 2. Header da Área Principal - Estilo Notion

#### 2.1 HTML (`index.html`)

**Localização**: Linha ~311 (`<div id="painel-tarefas">`)

**Alterações**:

```html
<!-- ANTES -->
<div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
    <div class="flex-1 min-w-0">
        <h2 id="titulo-sprint-selecionada" class="text-2xl sm:text-3xl font-bold text-gray-800 mb-1 break-words">Selecione uma Sprint para começar</h2>
        <p class="text-sm text-gray-500">Gerencie tarefas e cenários de teste</p>
    </div>
    <!-- Botões... -->
</div>

<!-- DEPOIS -->
<header class="bg-white border-b px-6 py-4" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center justify-between">
        <div class="flex-1 min-w-0">
            <h1 id="titulo-sprint-selecionada" class="text-2xl font-semibold mb-1 break-words" style="color: rgb(55, 53, 47);">Selecione uma Sprint para começar</h1>
            <div id="sprint-metrics" class="flex items-center gap-4 text-sm hidden" style="color: rgba(55, 53, 47, 0.65);">
                <span class="flex items-center gap-1">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                    </svg>
                    <span id="total-tarefas">0</span> tarefas
                </span>
                <span class="flex items-center gap-1">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                    <span id="total-cenarios">0</span> cenários
                </span>
            </div>
        </div>
        <div class="flex items-center gap-2">
            <!-- Botões mantêm os mesmos IDs, apenas estilização muda -->
            <button id="btn-compartilhar-sprint" class="px-3 py-1.5 rounded text-sm flex items-center gap-1.5 transition-colors" style="background: transparent; color: rgb(55, 53, 47);" onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'" onmouseout="this.style.backgroundColor='transparent'">
                <!-- SVG e texto mantidos -->
            </button>
            <!-- Similar para outros botões -->
        </div>
    </div>
</header>
```

#### 2.2 JavaScript (`script.js`)

**Função**: `atualizarTituloSprint` (linha ~1400)

**Alterações**:

```javascript
// Adicionar atualização das métricas
const sprintMetrics = document.getElementById('sprint-metrics');
const totalTarefasEl = document.getElementById('total-tarefas');
const totalCenariosEl = document.getElementById('total-cenarios');

if (sprint && sprintMetrics) {
    const totalTarefas = sprint.tarefas ? sprint.tarefas.length : 0;
    const totalCenarios = sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios?.length || 0), 0) : 0;
    
    sprintMetrics.classList.remove('hidden');
    if (totalTarefasEl) totalTarefasEl.textContent = totalTarefas;
    if (totalCenariosEl) totalCenariosEl.textContent = totalCenarios;
} else if (sprintMetrics) {
    sprintMetrics.classList.add('hidden');
}
```

---

### 3. Board Kanban - Estilo Trello

#### 3.1 HTML (`index.html`)

**Localização**: Substituir `<div id="grid-tarefas">` (linha ~354)

**Alterações**:

```html
<!-- ANTES -->
<div id="grid-tarefas" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
</div>

<!-- DEPOIS -->
<div id="painel-tarefas-content" class="flex-1 overflow-x-auto" style="background: rgba(242, 241, 238, 0.6); scrollbar-width: thin;">
    <div id="kanban-board" class="flex gap-4 p-4 h-full" style="min-width: max-content;">
        <!-- Colunas serão criadas dinamicamente via JavaScript -->
    </div>
</div>
```

**Estrutura de Colunas** (criada via JavaScript):

```html
<!-- Coluna: Pendente -->
<div class="trello-column flex flex-col" data-status="pendente" style="background: rgba(242, 241, 238, 0.6); border-radius: 8px; min-width: 272px; height: fit-content; max-height: calc(100vh - 180px);">
    <div class="px-3 py-2 flex items-center justify-between">
        <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded" style="background: rgb(251, 243, 219);"></div>
            <h3 class="text-sm font-semibold" style="color: rgb(55, 53, 47);">Pendente</h3>
            <span class="px-1.5 py-0.5 text-xs rounded" style="background: rgba(55, 53, 47, 0.06); color: rgba(55, 53, 47, 0.65);">
                <span class="coluna-contador-pendente">0</span>
            </span>
        </div>
    </div>
    <div class="flex-1 overflow-y-auto px-2 pb-2 space-y-2" style="scrollbar-width: thin;">
        <!-- Cards de tarefas serão inseridos aqui -->
    </div>
</div>

<!-- Similar para "Aprovado" e "Falhou" -->
```

#### 3.2 JavaScript (`script.js`)

**Função**: `renderizarTarefas` (linha ~1400+)

**Nova Estrutura**:

```javascript
const renderizarTarefas = () => {
    const kanbanBoard = document.getElementById('kanban-board');
    if (!kanbanBoard) return;
    
    const sprint = estado.find(s => s.id === sprintSelecionadaId);
    if (!sprint || !sprint.tarefas || sprint.tarefas.length === 0) {
        kanbanBoard.innerHTML = `
            <div class="flex-1 flex items-center justify-center">
                <div class="text-center">
                    <p style="color: rgba(55, 53, 47, 0.4);">Nenhuma tarefa encontrada</p>
                </div>
            </div>
        `;
        return;
    }
    
    // Criar estrutura de colunas
    const statuses = [
        { id: 'pendente', nome: 'Pendente', cor: 'rgb(251, 243, 219)' },
        { id: 'aprovado', nome: 'Aprovado', cor: 'rgb(211, 229, 239)' },
        { id: 'falhou', nome: 'Falhou', cor: 'rgb(255, 226, 221)' }
    ];
    
    kanbanBoard.innerHTML = statuses.map(status => {
        const tarefasStatus = sprint.tarefas.filter(t => {
            const statusTarefa = determinarStatusTarefa(t);
            return statusTarefa === status.id;
        });
        
        return `
            <div class="trello-column flex flex-col" data-status="${status.id}" style="background: rgba(242, 241, 238, 0.6); border-radius: 8px; min-width: 272px; height: fit-content; max-height: calc(100vh - 180px);">
                <div class="px-3 py-2 flex items-center justify-between">
                    <div class="flex items-center gap-2">
                        <div class="w-3 h-3 rounded" style="background: ${status.cor};"></div>
                        <h3 class="text-sm font-semibold" style="color: rgb(55, 53, 47);">${status.nome}</h3>
                        <span class="px-1.5 py-0.5 text-xs rounded coluna-contador-${status.id}" style="background: rgba(55, 53, 47, 0.06); color: rgba(55, 53, 47, 0.65);">
                            ${tarefasStatus.length}
                        </span>
                    </div>
                </div>
                <div class="flex-1 overflow-y-auto px-2 pb-2 space-y-2 coluna-tarefas-${status.id}" style="scrollbar-width: thin;">
                    ${tarefasStatus.map(tarefa => criarCardTarefaKanban(tarefa, sprint)).join('')}
                </div>
            </div>
        `;
    }).join('');
    
    // Adicionar event listeners aos cards
    adicionarEventListenersTarefas();
};

const criarCardTarefaKanban = (tarefa, sprint) => {
    const totalCenarios = tarefa.cenarios ? tarefa.cenarios.length : 0;
    const statusTarefa = determinarStatusTarefa(tarefa);
    
    // Formatar data
    const dataFormatada = tarefa.criadaEm ? formatarDataRelativa(new Date(tarefa.criadaEm)) : '';
    
    return `
        <div class="trello-card p-3 cursor-pointer" data-tarefa-id="${tarefa.id}" style="background: #ffffff; border-radius: 8px; box-shadow: rgba(15, 15, 15, 0.1) 0px 1px 2px; transition: box-shadow 100ms ease-in 0s;" onmouseover="this.style.boxShadow='rgba(15, 15, 15, 0.2) 0px 2px 4px'" onmouseout="this.style.boxShadow='rgba(15, 15, 15, 0.1) 0px 1px 2px'">
            <h4 class="text-sm font-medium mb-1.5 line-clamp-2" style="color: rgb(55, 53, 47);">${escapeHtml(tarefa.nome || 'Tarefa sem nome')}</h4>
            ${tarefa.descricao ? `
                <p class="text-xs mb-2 line-clamp-2" style="color: rgba(55, 53, 47, 0.65);">${escapeHtml(tarefa.descricao)}</p>
            ` : ''}
            <div class="flex items-center gap-2 mb-2">
                <span class="text-xs flex items-center gap-1" style="color: rgba(55, 53, 47, 0.4);">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                    ${totalCenarios} cenário${totalCenarios !== 1 ? 's' : ''}
                </span>
            </div>
            <div class="flex items-center justify-between pt-2 border-t" style="border-color: rgba(55, 53, 47, 0.09);">
                <div class="flex -space-x-1">
                    <!-- Avatares de usuários compartilhados (se houver) -->
                </div>
                ${dataFormatada ? `<span class="text-xs" style="color: rgba(55, 53, 47, 0.4);">${dataFormatada}</span>` : ''}
            </div>
        </div>
    `;
};

// Função auxiliar para determinar status da tarefa
const determinarStatusTarefa = (tarefa) => {
    if (!tarefa.cenarios || tarefa.cenarios.length === 0) {
        return 'pendente';
    }
    
    const todosAprovados = tarefa.cenarios.every(c => c.status === 'aprovado');
    const algumFalhou = tarefa.cenarios.some(c => c.status === 'falhou');
    
    if (algumFalhou) return 'falhou';
    if (todosAprovados) return 'aprovado';
    return 'pendente';
};

// Função auxiliar para formatar data relativa
const formatarDataRelativa = (data) => {
    const agora = new Date();
    const diffMs = agora - data;
    const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDias === 0) return 'Hoje';
    if (diffDias === 1) return 'Há 1 dia';
    if (diffDias < 7) return `Há ${diffDias} dias`;
    if (diffDias < 30) return `Há ${Math.floor(diffDias / 7)} semanas`;
    return `Há ${Math.floor(diffDias / 30)} meses`;
};
```

**Manter Event Listeners**:

```javascript
// Garantir que os event listeners de clique nos cards continuem funcionando
const adicionarEventListenersTarefas = () => {
    const cards = document.querySelectorAll('[data-tarefa-id]');
    cards.forEach(card => {
        card.addEventListener('click', (e) => {
            const tarefaId = card.dataset.tarefaId;
            if (tarefaId) {
                abrirPainelCenarios(tarefaId);
            }
        });
    });
};
```

---

### 4. Resumo de Status - Estilo Notion

#### 4.1 HTML (`index.html`)

**Localização**: Linha ~341 (`<div id="resumo-sprint">`)

**Alterações**:

```html
<!-- ANTES -->
<div id="resumo-sprint" class="bg-white p-6 rounded-xl shadow-lg mb-8 border border-gray-100 hidden">
    <h3 class="text-lg font-bold mb-4 text-gray-800 flex items-center">
        <!-- ... -->
    </h3>
    <div id="grafico-resumo" class="h-24 flex rounded-xl overflow-hidden border-2 border-gray-200 shadow-inner">
    </div>
    <!-- ... -->
</div>

<!-- DEPOIS -->
<div id="resumo-sprint" class="bg-white rounded-lg border p-4 mb-6 hidden" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center gap-2 mb-3">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: rgba(55, 53, 47, 0.65);">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
        </svg>
        <span class="text-sm font-medium" style="color: rgb(55, 53, 47);">Resumo de Status</span>
    </div>
    <div id="grafico-resumo" class="h-8 flex rounded-lg overflow-hidden border mb-3" style="border-color: rgba(55, 53, 47, 0.09);">
    </div>
    <div id="legenda-resumo" class="flex flex-wrap gap-4 text-xs">
    </div>
</div>
```

#### 4.2 JavaScript (`script.js`)

**Função**: `renderizarGraficoResumo` (linha ~1600+)

**Alterações**:

```javascript
const renderizarGraficoResumo = (sprint) => {
    const grafico = document.getElementById('grafico-resumo');
    const legenda = document.getElementById('legenda-resumo');
    
    if (!grafico || !legenda || !sprint) return;
    
    const resumo = calcularResumoStatus(sprint);
    const total = resumo.pendente + resumo.aprovado + resumo.falhou;
    
    if (total === 0) {
        grafico.innerHTML = '<div class="w-full flex items-center justify-center text-xs" style="background: rgba(242, 241, 238, 0.6); color: rgba(55, 53, 47, 0.4);">Nenhum cenário</div>';
        legenda.innerHTML = '';
        return;
    }
    
    const percentuais = {
        pendente: (resumo.pendente / total) * 100,
        aprovado: (resumo.aprovado / total) * 100,
        falhou: (resumo.falhou / total) * 100
    };
    
    grafico.innerHTML = `
        <div class="flex h-full w-full">
            ${percentuais.pendente > 0 ? `<div style="width: ${percentuais.pendente}%; background: rgb(251, 243, 219);"></div>` : ''}
            ${percentuais.aprovado > 0 ? `<div style="width: ${percentuais.aprovado}%; background: rgb(211, 229, 239);"></div>` : ''}
            ${percentuais.falhou > 0 ? `<div style="width: ${percentuais.falhou}%; background: rgb(255, 226, 221);"></div>` : ''}
        </div>
    `;
    
    legenda.innerHTML = `
        <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded" style="background: rgb(251, 243, 219);"></div>
            <span style="color: rgba(55, 53, 47, 0.65);">Pendente: <strong style="color: rgb(55, 53, 47);">${resumo.pendente}</strong></span>
        </div>
        <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded" style="background: rgb(211, 229, 239);"></div>
            <span style="color: rgba(55, 53, 47, 0.65);">Aprovado: <strong style="color: rgb(55, 53, 47);">${resumo.aprovado}</strong></span>
        </div>
        <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded" style="background: rgb(255, 226, 221);"></div>
            <span style="color: rgba(55, 53, 47, 0.65);">Falhou: <strong style="color: rgb(55, 53, 47);">${resumo.falhou}</strong></span>
        </div>
    `;
};
```

---

### 5. Painel de Cenários - Manter Funcionalidade

**IMPORTANTE**: O painel de cenários (`#painel-cenarios`) deve manter sua funcionalidade atual. Apenas ajustar estilos se necessário.

---

### 6. CSS Adicional

**Adicionar ao arquivo de estilos ou `<style>` no HTML**:

```css
/* Scrollbar personalizado estilo Notion */
.kanban-scroll {
    scrollbar-width: thin;
    scrollbar-color: rgba(55, 53, 47, 0.2) transparent;
}

.kanban-scroll::-webkit-scrollbar {
    width: 8px;
    height: 8px;
}

.kanban-scroll::-webkit-scrollbar-track {
    background: transparent;
}

.kanban-scroll::-webkit-scrollbar-thumb {
    background: rgba(55, 53, 47, 0.2);
    border-radius: 4px;
}

.kanban-scroll::-webkit-scrollbar-thumb:hover {
    background: rgba(55, 53, 47, 0.3);
}

/* Line clamp utilities */
.line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

/* Transições suaves */
.notion-transition {
    transition: background-color 100ms ease-in 0s, box-shadow 100ms ease-in 0s;
}
```

---

## ✅ Checklist de Implementação

### Fase 1: Sidebar (Prioridade Alta)
- [ ] Atualizar HTML da sidebar (`#painel-sprints`)
- [ ] Modificar `renderizarSprintsAtivas` no JavaScript
- [ ] Modificar `renderizarSprintsExcluidas` no JavaScript
- [ ] Testar seleção de sprints
- [ ] Testar toggle Ativas/Lixeira
- [ ] Testar criação de sprint

### Fase 2: Header (Prioridade Alta)
- [ ] Atualizar HTML do header
- [ ] Adicionar elemento `#sprint-metrics`
- [ ] Modificar `atualizarTituloSprint` para atualizar métricas
- [ ] Testar exibição de métricas
- [ ] Testar botões de ação

### Fase 3: Board Kanban (Prioridade Alta)
- [ ] Substituir `#grid-tarefas` por estrutura Kanban
- [ ] Criar função `renderizarTarefas` com lógica Kanban
- [ ] Criar função `criarCardTarefaKanban`
- [ ] Criar função `determinarStatusTarefa`
- [ ] Criar função `formatarDataRelativa`
- [ ] Manter event listeners de clique nos cards
- [ ] Testar renderização de tarefas por status
- [ ] Testar navegação para cenários

### Fase 4: Resumo de Status (Prioridade Média)
- [ ] Atualizar HTML do resumo
- [ ] Modificar `renderizarGraficoResumo`
- [ ] Testar exibição do gráfico
- [ ] Testar atualização ao mudar status

### Fase 5: CSS e Polimento (Prioridade Baixa)
- [ ] Adicionar estilos de scrollbar
- [ ] Adicionar classes utilitárias
- [ ] Ajustar responsividade mobile
- [ ] Testar em diferentes tamanhos de tela

### Fase 6: Testes Finais (Crítico)
- [ ] Testar todas as funcionalidades de sprints
- [ ] Testar todas as funcionalidades de tarefas
- [ ] Testar todas as funcionalidades de cenários
- [ ] Testar compartilhamento
- [ ] Testar permissões (owner, editor, viewer)
- [ ] Testar responsividade
- [ ] Testar em diferentes navegadores

---

## 🔍 Pontos de Atenção

### 1. IDs e Classes Críticas

**NÃO REMOVER ou ALTERAR**:
- `#painel-sprints`
- `#lista-sprints`
- `#btn-adicionar-sprint`
- `#btn-toggle-ativas`
- `#btn-toggle-lixeira`
- `#painel-tarefas`
- `#titulo-sprint-selecionada`
- `#btn-adicionar-tarefa`
- `#btn-compartilhar-sprint`
- `#btn-excluir-sprint`
- `#resumo-sprint`
- `#painel-cenarios`
- `#lista-cenarios`

### 2. Event Listeners

**GARANTIR que continuem funcionando**:
- Clique em sprints (seleção)
- Clique em tarefas (abrir cenários)
- Botões de ação
- Formulários de criação/edição
- Modais e confirmações

### 3. Responsividade

**ADAPTAR para mobile**:
- Sidebar como overlay em mobile
- Board Kanban com scroll horizontal em mobile
- Cards empilhados verticalmente em telas pequenas

### 4. Performance

**OTIMIZAR**:
- Renderização de colunas apenas quando necessário
- Virtualização de scroll se houver muitas tarefas
- Debounce em atualizações de contadores

---

## 📝 Notas de Implementação

### Ordem Recomendada

1. **Começar pela Sidebar**: É a mudança mais isolada e fácil de testar
2. **Depois o Header**: Simples e não afeta outras funcionalidades
3. **Em seguida o Board Kanban**: Requer mais cuidado, mas é o coração da mudança
4. **Por último o Resumo**: Depende do board funcionando

### Estratégia de Testes

1. **Teste incremental**: Após cada fase, testar todas as funcionalidades
2. **Teste de regressão**: Garantir que nada quebrou
3. **Teste de integração**: Verificar fluxo completo
4. **Teste de UI**: Validar visual e usabilidade

### Rollback

**Manter backup**:
- Fazer commit antes de cada fase
- Criar branch separada para desenvolvimento
- Testar em ambiente de desenvolvimento antes de produção

---

## 🎨 Paleta de Cores Notion

```css
/* Cores principais */
--notion-bg: #ffffff;
--notion-bg-secondary: rgba(242, 241, 238, 0.6);
--notion-text: rgb(55, 53, 47);
--notion-text-secondary: rgba(55, 53, 47, 0.65);
--notion-text-tertiary: rgba(55, 53, 47, 0.4);
--notion-border: rgba(55, 53, 47, 0.09);

/* Cores de status */
--status-pendente: rgb(251, 243, 219);
--status-aprovado: rgb(211, 229, 239);
--status-falhou: rgb(255, 226, 221);

/* Cores de ação */
--action-primary: rgb(46, 170, 220);
--action-danger: rgb(235, 87, 87);
```

---

## 📚 Referências

- Design Notion: https://www.notion.so
- Design Trello: https://trello.com
- Arquivo de visualização: `visualizacao-design-notion-trello.html`

---

**Versão do Documento**: 1.0  
**Data**: 2024  
**Autor**: Plano de Implementação - Control QA V2

