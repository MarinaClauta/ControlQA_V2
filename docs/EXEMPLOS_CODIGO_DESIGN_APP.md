# Exemplos de Código - Design Moderno para Tela de App

## 📋 Resumo

Este documento contém exemplos de código específicos para implementar melhorias de design na tela de app, baseados em interfaces modernas como Linear, Notion e Trello.

## 🎨 1. Sidebar de Sprints - Design Moderno

### HTML Atual vs Proposto

#### Antes (Atual):
```html
<div id="painel-sprints" class="fixed lg:static inset-y-16 lg:inset-y-0 left-0 lg:left-auto w-72 bg-gradient-to-b from-indigo-50 to-white border-r border-indigo-100 p-4 sm:p-5">
  <h2 class="text-xl font-bold mb-1 text-indigo-800">Sprints</h2>
  <button class="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 text-white py-3 rounded-xl">Nova Sprint</button>
</div>
```

#### Depois (Estilo Linear/Notion):
```html
<div id="painel-sprints" class="fixed lg:static inset-y-16 lg:inset-y-0 left-0 lg:left-auto w-72 bg-white border-r border-gray-200">
  <!-- Header -->
  <div class="px-4 py-3 border-b border-gray-100">
    <h2 class="text-xs font-semibold text-gray-900 uppercase tracking-wide">Sprints</h2>
  </div>
  
  <!-- Botão Nova Sprint -->
  <div class="p-3 border-b border-gray-100">
    <button id="btn-adicionar-sprint" class="w-full px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-sm transition-colors flex items-center justify-center">
      <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
      </svg>
      Nova Sprint
    </button>
  </div>
  
  <!-- Toggle Ativas/Lixeira -->
  <div class="px-3 py-2 border-b border-gray-100">
    <div class="flex gap-1 bg-gray-100 p-1 rounded-lg">
      <button id="btn-toggle-ativas" class="flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-all bg-white text-gray-900 shadow-sm">
        Ativas
      </button>
      <button id="btn-toggle-lixeira" class="flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-all text-gray-600 hover:text-gray-900 relative">
        Lixeira
        <span id="badge-lixeira-contador" class="hidden absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">0</span>
      </button>
    </div>
  </div>
  
  <!-- Lista de Sprints -->
  <div class="px-2 py-2 overflow-y-auto" style="max-height: calc(100vh - 200px);">
    <ul id="lista-sprints" class="space-y-1"></ul>
  </div>
</div>
```

### JavaScript - Renderização de Cards de Sprint

#### Antes (Atual):
```javascript
item.className = `p-4 rounded-xl cursor-pointer transition-all duration-200 ${
    isSelected 
        ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-lg transform scale-105' 
        : 'bg-white hover:bg-indigo-50 text-gray-700 hover:text-indigo-700 hover:shadow-md border border-gray-100'
}`;
```

#### Depois (Estilo Linear):
```javascript
item.className = `group px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-150 ${
    isSelected 
        ? 'bg-indigo-50 border border-indigo-200 text-indigo-900' 
        : 'hover:bg-gray-50 text-gray-700 border border-transparent hover:border-gray-200'
}`;

// Conteúdo do card melhorado
const totalTarefas = sprint.tarefas ? sprint.tarefas.length : 0;
const totalCenarios = sprint.tarefas ? sprint.tarefas.reduce((acc, t) => acc + (t.cenarios?.length || 0), 0) : 0;

item.innerHTML = `
  <div class="flex items-start justify-between mb-1">
    <div class="flex items-center flex-1 min-w-0">
      <svg class="w-4 h-4 mr-2 flex-shrink-0 ${isSelected ? 'text-indigo-600' : 'text-gray-400'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
      </svg>
      <span class="font-medium text-sm truncate ${isSelected ? 'text-indigo-900' : 'text-gray-900'}">${sprint.nome}</span>
    </div>
    ${isSelected ? '<span class="px-2 py-0.5 text-xs font-medium bg-indigo-200 text-indigo-800 rounded-full">Ativa</span>' : ''}
  </div>
  ${totalTarefas > 0 || totalCenarios > 0 ? `
    <div class="mt-2 flex items-center gap-3 text-xs text-gray-500">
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

## 🎨 2. Cards de Tarefa - Design Moderno

### HTML/CSS Proposto

```html
<div class="group bg-white border border-gray-200 rounded-lg p-5 hover:border-indigo-300 hover:shadow-lg transition-all cursor-pointer">
  <!-- Header do Card -->
  <div class="flex items-start justify-between mb-3">
    <div class="flex-1 min-w-0">
      <h4 class="font-semibold text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors line-clamp-2">
        Nome da Tarefa
      </h4>
      <p class="text-sm text-gray-500 line-clamp-2">
        Descrição da tarefa que pode ser longa...
      </p>
    </div>
    <button class="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded">
      <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path>
      </svg>
    </button>
  </div>
  
  <!-- Status e Métricas -->
  <div class="flex items-center gap-2 mb-3">
    <span class="px-2.5 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
      Pendente
    </span>
    <span class="text-xs text-gray-400 flex items-center gap-1">
      <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
      </svg>
      3 cenários
    </span>
  </div>
  
  <!-- Footer com Data e Usuários -->
  <div class="flex items-center justify-between pt-3 border-t border-gray-100">
    <div class="flex -space-x-2">
      <!-- Avatares de usuários compartilhados -->
      <div class="w-6 h-6 rounded-full bg-indigo-500 border-2 border-white flex items-center justify-center text-white text-xs font-medium">
        A
      </div>
    </div>
    <span class="text-xs text-gray-400">Há 2 dias</span>
  </div>
</div>
```

## 🎨 3. Header da Área Principal - Design Limpo

### HTML Proposto

```html
<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b border-gray-200">
  <div class="flex-1 min-w-0">
    <h1 id="titulo-sprint-selecionada" class="text-2xl font-semibold text-gray-900 mb-1 break-words">
      Selecione uma Sprint para começar
    </h1>
    <div id="sprint-metrics" class="flex items-center gap-4 text-sm text-gray-500 hidden">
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
  
  <div class="flex flex-wrap gap-2">
    <button id="btn-compartilhar-sprint" class="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center">
      <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"></path>
      </svg>
      Compartilhar
    </button>
    <button id="btn-excluir-sprint" class="px-4 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg hover:bg-red-100 font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center">
      <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
      </svg>
      Excluir
    </button>
    <button id="btn-adicionar-tarefa" class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center shadow-sm">
      <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
      </svg>
      Nova Tarefa
    </button>
  </div>
</div>
```

## 🎨 4. Resumo de Status - Design Moderno

### HTML Proposto

```html
<div id="resumo-sprint" class="bg-white border border-gray-200 rounded-lg p-6 mb-6 hidden">
  <div class="flex items-center justify-between mb-4">
    <h3 class="text-base font-semibold text-gray-900 flex items-center">
      <svg class="w-5 h-5 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
      </svg>
      Resumo de Status
    </h3>
  </div>
  
  <!-- Gráfico de Barras Horizontal -->
  <div id="grafico-resumo" class="h-8 flex rounded-lg overflow-hidden border border-gray-200 mb-4">
    <!-- Barras serão inseridas via JavaScript -->
  </div>
  
  <!-- Legenda -->
  <div id="legenda-resumo" class="flex flex-wrap gap-4 text-sm">
    <!-- Itens serão inseridos via JavaScript -->
  </div>
</div>
```

### JavaScript - Renderização do Gráfico

```javascript
function renderizarGraficoResumoModerno(sprint) {
    const grafico = document.getElementById('grafico-resumo');
    const legenda = document.getElementById('legenda-resumo');
    
    if (!grafico || !legenda || !sprint) return;
    
    const resumo = calcularResumoStatus(sprint);
    const total = resumo.pendente + resumo.aprovado + resumo.falhou;
    
    if (total === 0) {
        grafico.innerHTML = '<div class="w-full bg-gray-100 flex items-center justify-center text-xs text-gray-500">Nenhum cenário</div>';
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
            ${percentuais.pendente > 0 ? `<div class="bg-yellow-400" style="width: ${percentuais.pendente}%"></div>` : ''}
            ${percentuais.aprovado > 0 ? `<div class="bg-green-500" style="width: ${percentuais.aprovado}%"></div>` : ''}
            ${percentuais.falhou > 0 ? `<div class="bg-red-500" style="width: ${percentuais.falhou}%"></div>` : ''}
        </div>
    `;
    
    legenda.innerHTML = `
        <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded bg-yellow-400"></div>
            <span class="text-gray-600">Pendente: <strong>${resumo.pendente}</strong></span>
        </div>
        <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded bg-green-500"></div>
            <span class="text-gray-600">Aprovado: <strong>${resumo.aprovado}</strong></span>
        </div>
        <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded bg-red-500"></div>
            <span class="text-gray-600">Falhou: <strong>${resumo.falhou}</strong></span>
        </div>
    `;
}
```

## 🎨 5. Estado Vazio - Design Moderno

### HTML Proposto

```html
<!-- Estado vazio quando não há sprints -->
<div class="flex flex-col items-center justify-center py-12 px-4">
  <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
    <svg class="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
    </svg>
  </div>
  <h3 class="text-lg font-semibold text-gray-900 mb-1">Nenhuma sprint encontrada</h3>
  <p class="text-sm text-gray-500 mb-6 text-center max-w-sm">
    Comece criando sua primeira sprint para organizar tarefas e cenários de teste
  </p>
  <button id="btn-adicionar-sprint-empty" class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-sm transition-colors">
    Criar Primeira Sprint
  </button>
</div>
```

## 🎨 6. CSS Adicional - Classes Utilitárias

### Adicionar ao arquivo de estilos:

```css
/* Cards modernos */
.card-modern {
  @apply bg-white border border-gray-200 rounded-lg p-5;
  @apply transition-all duration-200;
  @apply hover:border-indigo-300 hover:shadow-lg;
  @apply cursor-pointer;
}

/* Badges de status refinados */
.badge-status-pendente {
  @apply px-2.5 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full;
}

.badge-status-aprovado {
  @apply px-2.5 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full;
}

.badge-status-falhou {
  @apply px-2.5 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full;
}

/* Botões modernos */
.btn-primary-modern {
  @apply px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium text-sm;
  @apply hover:bg-indigo-700 active:scale-95 transition-all;
  @apply shadow-sm hover:shadow-md;
}

.btn-secondary-modern {
  @apply px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg font-medium text-sm;
  @apply hover:bg-gray-50 active:scale-95 transition-all;
}

.btn-danger-modern {
  @apply px-4 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg font-medium text-sm;
  @apply hover:bg-red-100 active:scale-95 transition-all;
}

/* Line clamp utilities */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
```

## 📱 7. Responsividade Melhorada

### Grid Responsivo

```html
<!-- Grid de tarefas responsivo -->
<div id="grid-tarefas" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
  <!-- Cards de tarefa -->
</div>
```

### Sidebar Responsiva

```html
<!-- Sidebar com melhor responsividade -->
<div id="painel-sprints" class="fixed lg:static inset-y-16 lg:inset-y-0 left-0 lg:left-auto w-72 lg:w-64 bg-white border-r border-gray-200">
  <!-- Conteúdo -->
</div>
```

## 🎯 8. Animações e Transições

### CSS para Animações Suaves

```css
/* Transições suaves */
.transition-modern {
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Hover states */
.hover-lift {
  transition: transform 0.2s, box-shadow 0.2s;
}

.hover-lift:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
}

/* Fade in */
.fade-in {
  animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

## 🔍 9. Melhorias de Acessibilidade

### Adicionar ARIA labels

```html
<button id="btn-adicionar-sprint" 
        aria-label="Criar nova sprint"
        class="...">
  Nova Sprint
</button>

<div role="region" aria-label="Lista de sprints">
  <ul id="lista-sprints" role="list">
    <!-- Items -->
  </ul>
</div>
```

## 📊 10. Exemplo Completo - Card de Sprint Moderno

```html
<li data-sprint-id="sprint-123" class="group px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-150 bg-indigo-50 border border-indigo-200">
  <div class="flex items-start justify-between mb-1">
    <div class="flex items-center flex-1 min-w-0">
      <svg class="w-4 h-4 mr-2 flex-shrink-0 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
      </svg>
      <span class="font-medium text-sm text-indigo-900 truncate">Sprint 23 - Feature de Login</span>
    </div>
    <span class="px-2 py-0.5 text-xs font-medium bg-indigo-200 text-indigo-800 rounded-full ml-2">Ativa</span>
  </div>
  <div class="mt-2 flex items-center gap-3 text-xs text-gray-500">
    <span class="flex items-center gap-1">
      <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
      </svg>
      5 tarefas
    </span>
    <span class="flex items-center gap-1">
      <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
      </svg>
      12 cenários
    </span>
  </div>
</li>
```

## 🎨 11. Exemplo Completo - Card de Tarefa Moderno

```html
<div class="group bg-white border border-gray-200 rounded-lg p-5 hover:border-indigo-300 hover:shadow-lg transition-all cursor-pointer">
  <!-- Header -->
  <div class="flex items-start justify-between mb-3">
    <div class="flex-1 min-w-0">
      <h4 class="font-semibold text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors line-clamp-2">
        Implementar autenticação OAuth
      </h4>
      <p class="text-sm text-gray-500 line-clamp-2">
        Implementar sistema de autenticação usando OAuth 2.0 com suporte a múltiplos provedores
      </p>
    </div>
    <button class="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded" aria-label="Mais opções">
      <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path>
      </svg>
    </button>
  </div>
  
  <!-- Status e Métricas -->
  <div class="flex items-center gap-2 mb-3">
    <span class="px-2.5 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
      Pendente
    </span>
    <span class="text-xs text-gray-400 flex items-center gap-1">
      <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
      </svg>
      3 cenários
    </span>
  </div>
  
  <!-- Footer -->
  <div class="flex items-center justify-between pt-3 border-t border-gray-100">
    <div class="flex -space-x-2">
      <div class="w-6 h-6 rounded-full bg-indigo-500 border-2 border-white flex items-center justify-center text-white text-xs font-medium" title="Usuário">
        A
      </div>
      <div class="w-6 h-6 rounded-full bg-green-500 border-2 border-white flex items-center justify-center text-white text-xs font-medium" title="Usuário">
        B
      </div>
    </div>
    <span class="text-xs text-gray-400">Há 2 dias</span>
  </div>
</div>
```

## 🚀 Próximos Passos

1. **Implementar Sidebar Moderna** - Aplicar design limpo estilo Linear
2. **Atualizar Cards de Sprint** - Adicionar métricas e hover states
3. **Refinar Cards de Tarefa** - Design mais informativo
4. **Melhorar Header** - Layout mais limpo com divisória
5. **Atualizar Resumo** - Gráfico mais moderno
6. **Adicionar Animações** - Transições suaves
7. **Testar Responsividade** - Garantir funcionamento em todos os dispositivos

---

**Versão do Documento**: 1.0  
**Data**: 2024  
**Autor**: Exemplos de Código - Control QA V2

