# Plano Completo - Estilo Notion para Control QA

## 📋 Resumo

Este documento detalha todas as alterações necessárias para aplicar o estilo Notion em todo o projeto Control QA, divididas em **partes testáveis** para implementação incremental.

## 🎯 Objetivo

Transformar toda a interface do Control QA para seguir o design system do Notion, mantendo **100% das funcionalidades atuais**.

---

## 📊 Estado Atual vs. Notion

### Paleta de Cores Notion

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
--action-success: rgb(34, 197, 94);
```

### Tipografia Notion

- **Títulos**: `font-semibold` (600), não `font-bold` (700)
- **Corpo**: `font-normal` (400)
- **Tamanhos**: `text-2xl` para títulos principais, `text-sm` para secundário
- **Line-height**: 1.4 para melhor legibilidade

### Espaçamentos Notion

- **Padding padrão**: `px-6 py-4` para headers
- **Gaps**: `gap-2` para elementos próximos, `gap-4` para grupos
- **Bordas**: `border-b` com `rgba(55, 53, 47, 0.09)`

---

## 🗂️ Estrutura de Implementação

O projeto será atualizado em **8 partes testáveis**:

1. ✅ **Parte 1: Tela de App (Sprints e Kanban)** - JÁ IMPLEMENTADA
2. **Parte 2: Sidebar de Navegação**
3. **Parte 3: Tela de Login e Autenticação**
4. **Parte 4: Dashboard**
5. **Parte 5: Biblioteca de Documentos**
6. **Parte 6: Editor de Documentos**
7. **Parte 7: Painel de Cenários**
8. **Parte 8: Editor de Cenários**

---

## ✅ PARTE 1: Tela de App (Sprints e Kanban)

**Status**: ✅ JÁ IMPLEMENTADA

**O que foi feito**:
- Sidebar de sprints estilo Notion
- Header principal com nome da sprint e métricas
- Board Kanban estilo Trello
- Resumo de status
- Cards de tarefas

**Testes realizados**: Funcionalidades preservadas

---

## 📝 PARTE 2: Sidebar de Navegação

### 2.1 Objetivo

Atualizar a sidebar de navegação principal para seguir o estilo Notion.

### 2.2 Alterações Necessárias

#### 2.2.1 HTML (`index.html`)

**Localização**: Linha ~208 (`<aside id="sidebar-navigation">`)

**Alterações**:

```html
<!-- ANTES -->
<aside id="sidebar-navigation" class="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 z-50 hidden transform -translate-x-full transition-transform duration-300 ease-in-out">

<!-- DEPOIS -->
<aside id="sidebar-navigation" class="fixed left-0 top-0 h-screen w-64 bg-white border-r z-50 hidden transform -translate-x-full transition-transform duration-300 ease-in-out" style="border-color: rgba(55, 53, 47, 0.09);">
```

**Header da Sidebar**:

```html
<!-- ANTES -->
<div class="flex items-center px-6 py-5 border-b border-gray-200">
    <img src="2.svg" alt="Logo" class="w-8 h-8 mr-3 flex-shrink-0">
    <div class="flex-1 min-w-0">
        <h1 class="text-lg font-semibold text-gray-900 truncate">Controle QA</h1>
        <p class="text-xs text-gray-500 truncate">Cenários de Teste</p>
    </div>
</div>

<!-- DEPOIS -->
<div class="flex items-center px-3 py-2 border-b" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="w-5 h-5 rounded flex items-center justify-center mr-2 flex-shrink-0" style="background: rgb(46, 170, 220);">
        <img src="2.svg" alt="Logo" class="w-4 h-4">
    </div>
    <div class="flex-1 min-w-0">
        <h1 class="text-sm font-semibold truncate" style="color: rgb(55, 53, 47);">Controle QA</h1>
    </div>
</div>
```

**Itens do Menu**:

```html
<!-- ANTES -->
<button id="btn-open-app" class="nav-menu-item w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors duration-150" data-view="app">

<!-- DEPOIS -->
<button id="btn-open-app" class="nav-menu-item w-full flex items-center px-2 py-1.5 text-sm rounded transition-colors duration-150" style="color: rgb(55, 53, 47);" onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'" onmouseout="this.style.backgroundColor='transparent'" data-view="app">
    <svg class="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: rgba(55, 53, 47, 0.65);">
        <!-- SVG paths -->
    </svg>
    <span style="color: rgb(55, 53, 47);">App</span>
</button>
```

**Botão Sair**:

```html
<!-- ANTES -->
<button id="btn-logout" class="w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors duration-150">

<!-- DEPOIS -->
<button id="btn-logout" class="w-full flex items-center px-2 py-1.5 text-sm rounded transition-colors duration-150" style="color: rgb(235, 87, 87);" onmouseover="this.style.backgroundColor='rgba(235, 87, 87, 0.1)'" onmouseout="this.style.backgroundColor='transparent'">
```

#### 2.2.2 CSS (`index.html` - seção `<style>`)

**Adicionar**:

```css
/* Estilo Notion para menu ativo */
.nav-menu-item.active {
    background-color: rgba(46, 170, 220, 0.1) !important;
    color: rgb(55, 53, 47) !important;
}

.nav-menu-item.active svg {
    color: rgb(46, 170, 220) !important;
}
```

### 2.3 Checklist de Testes

- [ ] Sidebar abre e fecha corretamente
- [ ] Menu ativo é destacado corretamente
- [ ] Hover funciona em todos os itens
- [ ] Logo e título estão visíveis
- [ ] Botão Sair funciona
- [ ] Responsividade mobile funciona
- [ ] Navegação entre views funciona

### 2.4 Arquivos a Modificar

- `index.html` (linhas ~208-264)

---

## 📝 PARTE 3: Tela de Login e Autenticação

### 3.1 Objetivo

Atualizar todas as telas de autenticação (Login, Signup, Forgot Password, Reset Password) para estilo Notion.

### 3.2 Alterações Necessárias

#### 3.2.1 Tela de Login (`view-login`)

**Localização**: Linha ~845

**Alterações**:

```html
<!-- ANTES -->
<section id="view-login" class="h-screen w-screen bg-gray-900 flex items-center justify-center px-3 py-3 sm:px-5 sm:py-5 overflow-y-auto">

<!-- DEPOIS -->
<section id="view-login" class="h-screen w-screen flex items-center justify-center px-3 py-3 sm:px-5 sm:py-5 overflow-y-auto" style="background: rgba(242, 241, 238, 0.6);">
```

**Card de Login**:

```html
<!-- Estrutura do card -->
<div class="w-full max-w-md bg-white rounded-lg border p-8" style="border-color: rgba(55, 53, 47, 0.09); box-shadow: rgba(15, 15, 15, 0.1) 0px 2px 4px;">
    <!-- Logo/Título -->
    <div class="text-center mb-6">
        <div class="w-12 h-12 rounded flex items-center justify-center mx-auto mb-3" style="background: rgb(46, 170, 220);">
            <img src="2.svg" alt="Logo" class="w-8 h-8">
        </div>
        <h1 class="text-2xl font-semibold mb-1" style="color: rgb(55, 53, 47);">Controle QA</h1>
        <p class="text-sm" style="color: rgba(55, 53, 47, 0.65);">Entre na sua conta</p>
    </div>
    
    <!-- Formulário -->
    <form id="form-login" class="space-y-4">
        <!-- Campos de input estilo Notion -->
    </form>
</div>
```

**Inputs Estilo Notion**:

```html
<!-- Input de Email -->
<div class="space-y-1">
    <label class="text-sm font-medium block" style="color: rgb(55, 53, 47);">Email</label>
    <input 
        type="email" 
        id="login-email" 
        class="w-full px-3 py-2 rounded border text-sm transition-colors" 
        style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: rgba(242, 241, 238, 0.3);"
        onfocus="this.style.borderColor='rgb(46, 170, 220)'; this.style.background='white';"
        onblur="this.style.borderColor='rgba(55, 53, 47, 0.16)'; this.style.background='rgba(242, 241, 238, 0.3)';"
        placeholder="seu@email.com"
    >
</div>
```

**Botões Estilo Notion**:

```html
<!-- Botão Principal -->
<button 
    type="submit" 
    id="btn-login" 
    class="w-full px-4 py-2 rounded text-sm font-medium text-white transition-colors" 
    style="background: rgb(46, 170, 220);"
    onmouseover="this.style.backgroundColor='rgb(37, 150, 190)'"
    onmouseout="this.style.backgroundColor='rgb(46, 170, 220)'"
>
    Entrar
</button>

<!-- Botão Secundário (Google) -->
<button 
    type="button" 
    id="btn-google" 
    class="w-full px-4 py-2 rounded text-sm font-medium border transition-colors" 
    style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
    onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.06)'"
    onmouseout="this.style.backgroundColor='white'"
>
    <svg class="w-4 h-4 inline mr-2" fill="currentColor" viewBox="0 0 24 24">
        <!-- Google icon -->
    </svg>
    Entrar com Google
</button>
```

#### 3.2.2 Tela de Signup (`view-signup`)

**Localização**: Linha ~596

**Alterações**: Similar à tela de login, mas com campos adicionais.

#### 3.2.3 Tela de Forgot Password (`view-forgot-password`)

**Localização**: Linha ~949

**Alterações**: Card simples estilo Notion com campo de email.

#### 3.2.4 Tela de Reset Password (`view-reset-password`)

**Localização**: Linha ~972

**Alterações**: Card com dois campos de senha estilo Notion.

### 3.3 Checklist de Testes

- [ ] Login funciona corretamente
- [ ] Signup funciona corretamente
- [ ] Forgot password envia email
- [ ] Reset password funciona
- [ ] Validações de formulário funcionam
- [ ] Mensagens de erro são exibidas corretamente
- [ ] Responsividade funciona
- [ ] Google login funciona

### 3.4 Arquivos a Modificar

- `index.html` (linhas ~845-971)

---

## 📝 PARTE 4: Dashboard

### 4.1 Objetivo

Atualizar a tela de Dashboard para estilo Notion com cards limpos e métricas bem apresentadas.

### 4.2 Alterações Necessárias

#### 4.2.1 HTML (`index.html`)

**Localização**: Linha ~496 (`<section id="view-dashboard">`)

**Alterações**:

```html
<!-- ANTES -->
<section id="view-dashboard" class="pt-16 lg:pt-0 lg:pl-64 px-6 pb-24 lg:pb-8 hidden bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">

<!-- DEPOIS -->
<section id="view-dashboard" class="pt-16 lg:pt-0 lg:pl-64 px-6 pb-24 lg:pb-8 hidden min-h-screen" style="background: rgba(242, 241, 238, 0.6);">
```

**Header do Dashboard**:

```html
<!-- Header Estilo Notion -->
<header class="bg-white border-b px-6 py-4 mb-6" style="border-color: rgba(55, 53, 47, 0.09);">
    <h1 class="text-2xl font-semibold" style="color: rgb(55, 53, 47);">Dashboard</h1>
    <p class="text-sm mt-1" style="color: rgba(55, 53, 47, 0.65);">Visão geral das métricas e estatísticas</p>
</header>
```

**Cards de Métricas**:

```html
<!-- Card Estilo Notion -->
<div class="bg-white rounded-lg border p-6" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center gap-2 mb-3">
        <div class="w-8 h-8 rounded flex items-center justify-center" style="background: rgba(46, 170, 220, 0.1);">
            <svg class="w-4 h-4" style="color: rgb(46, 170, 220);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <!-- Icon -->
            </svg>
        </div>
        <span class="text-sm font-medium" style="color: rgba(55, 53, 47, 0.65);">Total de Sprints</span>
    </div>
    <div class="text-3xl font-semibold" style="color: rgb(55, 53, 47);">0</div>
</div>
```

**Gráficos**:

```html
<!-- Container de Gráfico -->
<div class="bg-white rounded-lg border p-6" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center gap-2 mb-4">
        <svg class="w-4 h-4" style="color: rgba(55, 53, 47, 0.65);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <!-- Icon -->
        </svg>
        <span class="text-sm font-medium" style="color: rgb(55, 53, 47);">Status dos Cenários</span>
    </div>
    <!-- Gráfico aqui -->
</div>
```

### 4.3 Checklist de Testes

- [ ] Dashboard carrega corretamente
- [ ] Métricas são exibidas corretamente
- [ ] Gráficos são renderizados
- [ ] Cards estão bem formatados
- [ ] Responsividade funciona
- [ ] Dados são atualizados em tempo real

### 4.4 Arquivos a Modificar

- `index.html` (linha ~496)
- `script.js` (funções de renderização do dashboard)

---

## 📝 PARTE 5: Biblioteca de Documentos

### 5.1 Objetivo

Atualizar a tela de biblioteca de documentos para estilo Notion com lista limpa e cards de documentos.

### 5.2 Alterações Necessárias

#### 5.2.1 HTML (`index.html`)

**Localização**: Linha ~1067 (`<section id="view-biblioteca-documentos">`)

**Alterações**:

```html
<!-- ANTES -->
<section id="view-biblioteca-documentos" class="pt-16 lg:pt-0 lg:pl-64 px-6 pb-24 lg:pb-8 hidden bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">

<!-- DEPOIS -->
<section id="view-biblioteca-documentos" class="pt-16 lg:pt-0 lg:pl-64 px-6 pb-24 lg:pb-8 hidden min-h-screen" style="background: rgba(242, 241, 238, 0.6);">
```

**Header**:

```html
<header class="bg-white border-b px-6 py-4 mb-6" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center justify-between">
        <div>
            <h1 class="text-2xl font-semibold" style="color: rgb(55, 53, 47);">Biblioteca de Documentos</h1>
            <p class="text-sm mt-1" style="color: rgba(55, 53, 47, 0.65);">Gerencie seus documentos</p>
        </div>
        <button id="btn-novo-documento" class="px-3 py-1.5 rounded text-sm text-white flex items-center gap-1.5" style="background: rgb(46, 170, 220);">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
            </svg>
            Novo Documento
        </button>
    </div>
</header>
```

**Lista de Documentos**:

```html
<!-- Grid de Documentos -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
    <!-- Card de Documento Estilo Notion -->
    <div class="bg-white rounded-lg border p-4 cursor-pointer transition-all" style="border-color: rgba(55, 53, 47, 0.09);" onmouseover="this.style.boxShadow='rgba(15, 15, 15, 0.1) 0px 2px 4px'" onmouseout="this.style.boxShadow='none'">
        <div class="flex items-start gap-3 mb-2">
            <div class="w-8 h-8 rounded flex items-center justify-center flex-shrink-0" style="background: rgba(46, 170, 220, 0.1);">
                <svg class="w-4 h-4" style="color: rgb(46, 170, 220);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <!-- Document icon -->
                </svg>
            </div>
            <div class="flex-1 min-w-0">
                <h3 class="text-sm font-medium mb-1 truncate" style="color: rgb(55, 53, 47);">Nome do Documento</h3>
                <p class="text-xs truncate" style="color: rgba(55, 53, 47, 0.4);">Última edição há 2 dias</p>
            </div>
        </div>
    </div>
</div>
```

### 5.3 Checklist de Testes

- [ ] Lista de documentos carrega
- [ ] Criar novo documento funciona
- [ ] Abrir documento funciona
- [ ] Excluir documento funciona
- [ ] Cards estão bem formatados
- [ ] Responsividade funciona

### 5.4 Arquivos a Modificar

- `index.html` (linha ~1067)
- `script.js` (função `renderizarBibliotecaDocumentos`)

---

## 📝 PARTE 6: Editor de Documentos

### 6.1 Objetivo

Atualizar o editor de documentos (TipTap) para estilo Notion com barra de ferramentas limpa.

### 6.2 Alterações Necessárias

#### 6.2.1 HTML (`index.html`)

**Localização**: Linha ~1008 (`<section id="view-editor-documentos">`)

**Alterações**:

```html
<!-- Header do Editor -->
<header class="bg-white border-b px-6 py-4 flex-shrink-0" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center justify-between">
        <div class="flex-1 min-w-0">
            <input 
                type="text" 
                id="documento-titulo" 
                class="text-2xl font-semibold w-full border-none outline-none" 
                style="color: rgb(55, 53, 47); background: transparent;"
                placeholder="Sem título"
            >
        </div>
        <div class="flex items-center gap-2">
            <!-- Botões de ação -->
        </div>
    </div>
</header>

<!-- Barra de Ferramentas Estilo Notion -->
<div class="bg-white border-b px-6 py-2 flex items-center gap-1 flex-wrap" style="border-color: rgba(55, 53, 47, 0.09);">
    <!-- Botões da toolbar com estilo Notion -->
</div>
```

**Botões da Toolbar**:

```html
<button 
    class="px-2 py-1 rounded text-sm transition-colors" 
    style="color: rgb(55, 53, 47);"
    onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'"
    onmouseout="this.style.backgroundColor='transparent'"
    data-command="bold"
>
    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <!-- Bold icon -->
    </svg>
</button>
```

### 6.3 Checklist de Testes

- [ ] Editor carrega corretamente
- [ ] Barra de ferramentas funciona
- [ ] Formatação de texto funciona
- [ ] Salvar documento funciona
- [ ] Título é editável
- [ ] Exportação funciona

### 6.4 Arquivos a Modificar

- `index.html` (linha ~1008)
- `script.js` (funções do editor TipTap)

---

## 📝 PARTE 7: Painel de Cenários

### 7.1 Objetivo

Atualizar o painel lateral de cenários para estilo Notion.

### 7.2 Alterações Necessárias

#### 7.2.1 HTML (`index.html`)

**Localização**: Linha ~450 (`<div id="painel-cenarios">`)

**Alterações**:

```html
<!-- Header do Painel -->
<div class="bg-white border-b px-6 py-4 flex-shrink-0" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center justify-between">
        <div class="flex-1 min-w-0">
            <h2 id="titulo-tarefa-painel" class="text-xl font-semibold truncate" style="color: rgb(55, 53, 47);">Tarefa</h2>
        </div>
        <button id="btn-fechar-painel-cenarios" class="p-2 rounded transition-colors" style="color: rgba(55, 53, 47, 0.65);">
            <!-- Close icon -->
        </button>
    </div>
</div>

<!-- Lista de Cenários -->
<div class="flex-1 overflow-y-auto px-6 py-4 kanban-scroll">
    <!-- Cards de cenário estilo Notion -->
</div>
```

**Card de Cenário**:

```html
<div class="bg-white rounded-lg border p-4 mb-3" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-start justify-between mb-2">
        <h3 class="text-sm font-medium flex-1" style="color: rgb(55, 53, 47);">Nome do Cenário</h3>
        <select class="text-xs rounded border px-2 py-1" style="border-color: rgba(55, 53, 47, 0.16);">
            <!-- Status options -->
        </select>
    </div>
    <p class="text-xs mb-3" style="color: rgba(55, 53, 47, 0.65);">Descrição do cenário...</p>
    <div class="flex items-center gap-2">
        <button class="px-2 py-1 rounded text-xs transition-colors" style="color: rgb(55, 53, 47); background: rgba(55, 53, 47, 0.06);">
            Editar
        </button>
    </div>
</div>
```

### 7.3 Checklist de Testes

- [ ] Painel abre e fecha corretamente
- [ ] Lista de cenários carrega
- [ ] Criar cenário funciona
- [ ] Editar cenário funciona
- [ ] Alterar status funciona
- [ ] Cards estão bem formatados

### 7.4 Arquivos a Modificar

- `index.html` (linha ~450)
- `script.js` (função `renderizarCenarios`)

---

## 📝 PARTE 8: Editor de Cenários

### 8.1 Objetivo

Atualizar o editor de cenários para estilo Notion.

### 8.2 Alterações Necessárias

#### 8.2.1 HTML (`index.html`)

**Localização**: Linha ~652 (`<section id="view-editar-cenario">`)

**Alterações**:

```html
<!-- Header -->
<header class="bg-white border-b px-6 py-4" style="border-color: rgba(55, 53, 47, 0.09);">
    <div class="flex items-center justify-between">
        <h1 class="text-2xl font-semibold" style="color: rgb(55, 53, 47);">Criar Novo Cenário de Teste</h1>
        <button id="btn-fechar-editor-cenario" class="p-2 rounded transition-colors" style="color: rgba(55, 53, 47, 0.65);">
            <!-- Close icon -->
        </button>
    </div>
</header>

<!-- Formulário -->
<div class="max-w-4xl mx-auto px-6 py-6">
    <form id="form-cenario" class="space-y-6">
        <!-- Campos estilo Notion -->
    </form>
</div>
```

**Campos do Formulário**:

```html
<!-- Campo de Input -->
<div class="space-y-2">
    <label class="text-sm font-medium block" style="color: rgb(55, 53, 47);">Título do Cenário</label>
    <input 
        type="text" 
        id="cenario-titulo" 
        class="w-full px-3 py-2 rounded border text-sm" 
        style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
        placeholder="Digite o título do cenário"
    >
</div>

<!-- Textarea -->
<div class="space-y-2">
    <label class="text-sm font-medium block" style="color: rgb(55, 53, 47);">Descrição</label>
    <textarea 
        id="cenario-descricao" 
        class="w-full px-3 py-2 rounded border text-sm min-h-24" 
        style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
        placeholder="Descreva o cenário de teste"
    ></textarea>
</div>
```

### 8.3 Checklist de Testes

- [ ] Editor abre corretamente
- [ ] Todos os campos funcionam
- [ ] Salvar cenário funciona
- [ ] Validações funcionam
- [ ] Upload de evidências funciona
- [ ] Formato Gherkin funciona

### 8.4 Arquivos a Modificar

- `index.html` (linha ~652)
- `script.js` (funções do editor de cenários)

---

## 🎨 CSS Global - Estilos Notion

### Adicionar ao `<style>` em `index.html`

```css
/* Variáveis CSS Notion */
:root {
    --notion-bg: #ffffff;
    --notion-bg-secondary: rgba(242, 241, 238, 0.6);
    --notion-text: rgb(55, 53, 47);
    --notion-text-secondary: rgba(55, 53, 47, 0.65);
    --notion-text-tertiary: rgba(55, 53, 47, 0.4);
    --notion-border: rgba(55, 53, 47, 0.09);
    --notion-action-primary: rgb(46, 170, 220);
    --notion-action-danger: rgb(235, 87, 87);
    --notion-action-success: rgb(34, 197, 94);
}

/* Scrollbar Notion */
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

/* Inputs Notion */
.notion-input {
    border-color: rgba(55, 53, 47, 0.16);
    color: rgb(55, 53, 47);
    background: rgba(242, 241, 238, 0.3);
    transition: all 100ms ease-in;
}

.notion-input:focus {
    border-color: rgb(46, 170, 220);
    background: white;
    outline: none;
}

/* Botões Notion */
.notion-button {
    background: transparent;
    color: rgb(55, 53, 47);
    transition: background-color 100ms ease-in;
}

.notion-button:hover {
    background: rgba(55, 53, 47, 0.08);
}

.notion-button-primary {
    background: rgb(46, 170, 220);
    color: white;
}

.notion-button-primary:hover {
    background: rgb(37, 150, 190);
}

/* Cards Notion */
.notion-card {
    background: white;
    border: 1px solid rgba(55, 53, 47, 0.09);
    border-radius: 8px;
    transition: box-shadow 100ms ease-in;
}

.notion-card:hover {
    box-shadow: rgba(15, 15, 15, 0.1) 0px 2px 4px;
}
```

---

## 📋 Ordem Recomendada de Implementação

1. ✅ **Parte 1** - Já implementada
2. **Parte 2** - Sidebar (rápida, impacto visual alto)
3. **Parte 3** - Login/Auth (importante para primeira impressão)
4. **Parte 7** - Painel de Cenários (usa a mesma área do App)
5. **Parte 4** - Dashboard (visualização de dados)
6. **Parte 5** - Biblioteca (lista simples)
7. **Parte 6** - Editor de Documentos (mais complexo)
8. **Parte 8** - Editor de Cenários (mais complexo)

---

## ✅ Checklist Geral de Testes

Após cada parte, testar:

- [ ] Funcionalidades preservadas
- [ ] Responsividade mobile/tablet/desktop
- [ ] Navegação entre telas
- [ ] Estados de loading
- [ ] Mensagens de erro
- [ ] Validações de formulário
- [ ] Permissões de usuário
- [ ] Performance (sem lag)

---

## 📝 Notas Importantes

1. **Preservar Funcionalidades**: Todas as funcionalidades atuais devem continuar funcionando
2. **IDs e Classes**: Manter todos os IDs existentes para JavaScript funcionar
3. **Event Listeners**: Não remover event listeners existentes
4. **Responsividade**: Garantir que todas as alterações sejam responsivas
5. **Acessibilidade**: Manter contraste adequado e navegação por teclado

---

## 🔄 Processo de Implementação

Para cada parte:

1. **Fazer backup** do código atual
2. **Implementar** as alterações HTML/CSS
3. **Testar** funcionalidades básicas
4. **Ajustar** JavaScript se necessário
5. **Testar** em diferentes navegadores
6. **Testar** responsividade
7. **Documentar** problemas encontrados
8. **Marcar** como concluída no checklist

---

**Versão do Documento**: 1.0  
**Data**: 2024  
**Autor**: Plano Completo Notion Style - Control QA V2

