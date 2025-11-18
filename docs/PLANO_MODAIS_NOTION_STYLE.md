# Plano Completo - Modais Estilo Notion para Control QA

## 📋 Resumo

Este documento detalha todas as alterações necessárias para aplicar o estilo Notion em todos os modais do projeto Control QA, divididas em **partes testáveis** para implementação incremental.

## 🎯 Objetivo

Transformar todos os modais do Control QA para seguir o design system do Notion, mantendo **100% das funcionalidades atuais** e melhorando a experiência do usuário.

---

## 📊 Modais Identificados

### Lista Completa de Modais

1. **Modal Nova Pasta** (`modal-nova-pasta`)
2. **Modal Editar Pasta Documento** (`modal-editar-pasta-documento`)
3. **Modal Cenário** (`modal-cenario`)
4. **Modal Sprint** (`modal-sprint`)
5. **Modal Tarefa** (`modal-tarefa`)
6. **Modal Suporte Registro** (`modal-suporte-registro`)
7. **Modal Editar Título** (`modal-editar-titulo`)
8. **Modal Notificação** (`modal-notificacao`)
9. **Modal Configurações** (`modal-settings`)
10. **Modal Compartilhar** (`modal-compartilhar`)

---

## 🎨 Design System Notion para Modais

### Paleta de Cores

```css
/* Backgrounds */
--modal-backdrop: rgba(55, 53, 47, 0.4); /* Backdrop mais suave */
--modal-bg: #ffffff;
--modal-bg-secondary: rgba(242, 241, 238, 0.6);

/* Textos */
--modal-text: rgb(55, 53, 47);
--modal-text-secondary: rgba(55, 53, 47, 0.65);
--modal-text-tertiary: rgba(55, 53, 47, 0.4);

/* Bordas */
--modal-border: rgba(55, 53, 47, 0.09);
--modal-border-hover: rgba(55, 53, 47, 0.16);

/* Ações */
--modal-action-primary: rgb(46, 170, 220);
--modal-action-danger: rgb(235, 87, 87);
--modal-action-success: rgb(34, 197, 94);
```

### Estrutura Base do Modal Notion

```html
<!-- Estrutura Base -->
<div id="modal-exemplo" class="fixed inset-0 z-50 flex items-center justify-center hidden" style="background: rgba(55, 53, 47, 0.4);">
    <div class="bg-white rounded-lg shadow-xl w-full max-w-md mx-4" style="box-shadow: rgba(15, 15, 15, 0.2) 0px 4px 12px;">
        <!-- Header -->
        <div class="px-6 py-4 border-b flex items-center justify-between" style="border-color: rgba(55, 53, 47, 0.09);">
            <h3 class="text-xl font-semibold" style="color: rgb(55, 53, 47);">Título do Modal</h3>
            <button class="p-1 rounded transition-colors" style="color: rgba(55, 53, 47, 0.65);" onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'; this.style.color='rgb(55, 53, 47)'" onmouseout="this.style.backgroundColor='transparent'; this.style.color='rgba(55, 53, 47, 0.65)'">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </button>
        </div>
        
        <!-- Body -->
        <div class="px-6 py-4">
            <!-- Conteúdo do modal -->
        </div>
        
        <!-- Footer -->
        <div class="px-6 py-4 border-t flex justify-end gap-2" style="border-color: rgba(55, 53, 47, 0.09);">
            <button class="px-3 py-1.5 rounded text-sm transition-colors" style="color: rgb(55, 53, 47); background: transparent;" onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'" onmouseout="this.style.backgroundColor='transparent'">
                Cancelar
            </button>
            <button class="px-3 py-1.5 rounded text-sm text-white transition-colors" style="background: rgb(46, 170, 220);" onmouseover="this.style.backgroundColor='rgb(37, 150, 190)'" onmouseout="this.style.backgroundColor='rgb(46, 170, 220)'">
                Salvar
            </button>
        </div>
    </div>
</div>
```

### Inputs e Formulários Estilo Notion

```html
<!-- Input Text -->
<div>
    <label class="block text-sm font-medium mb-1.5" style="color: rgb(55, 53, 47);">
        Nome <span style="color: rgb(235, 87, 87);">*</span>
    </label>
    <input 
        type="text" 
        class="w-full px-3 py-2 rounded text-sm border transition-colors" 
        style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
        onfocus="this.style.borderColor='rgb(46, 170, 220)'; this.style.boxShadow='0 0 0 2px rgba(46, 170, 220, 0.1)'"
        onblur="this.style.borderColor='rgba(55, 53, 47, 0.16)'; this.style.boxShadow='none'"
        placeholder="Digite o nome..."
    />
</div>

<!-- Textarea -->
<div>
    <label class="block text-sm font-medium mb-1.5" style="color: rgb(55, 53, 47);">
        Descrição
    </label>
    <textarea 
        class="w-full px-3 py-2 rounded text-sm border transition-colors resize-none" 
        rows="4"
        style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
        onfocus="this.style.borderColor='rgb(46, 170, 220)'; this.style.boxShadow='0 0 0 2px rgba(46, 170, 220, 0.1)'"
        onblur="this.style.borderColor='rgba(55, 53, 47, 0.16)'; this.style.boxShadow='none'"
        placeholder="Digite a descrição..."
    ></textarea>
</div>

<!-- Select -->
<div>
    <label class="block text-sm font-medium mb-1.5" style="color: rgb(55, 53, 47);">
        Status
    </label>
    <select 
        class="w-full px-3 py-2 rounded text-sm border transition-colors" 
        style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
        onfocus="this.style.borderColor='rgb(46, 170, 220)'; this.style.boxShadow='0 0 0 2px rgba(46, 170, 220, 0.1)'"
        onblur="this.style.borderColor='rgba(55, 53, 47, 0.16)'; this.style.boxShadow='none'"
    >
        <option value="">Selecione...</option>
        <option value="pendente">Pendente</option>
        <option value="aprovado">Aprovado</option>
        <option value="falhou">Falhou</option>
    </select>
</div>
```

---

## 🗂️ Estrutura de Implementação

O projeto será atualizado em **3 partes testáveis**:

1. **Parte 1: Modais Simples** (Nova Pasta, Editar Pasta, Editar Título, Suporte)
2. **Parte 2: Modais de Formulário** (Sprint, Tarefa, Cenário)
3. **Parte 3: Modais Complexos** (Notificação, Configurações, Compartilhar)

---

## 📝 PARTE 1: Modais Simples

### 1.1 Modal Nova Pasta

**Localização**: `index.html` linha ~1211

**Alterações**:

```html
<!-- ANTES -->
<div id="modal-nova-pasta" class="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex justify-center items-center hidden p-4">
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-2xl font-bold mb-4 text-indigo-700" id="modal-pasta-titulo">Criar Nova Pasta</h3>
        <!-- ... -->
    </div>
</div>

<!-- DEPOIS -->
<div id="modal-nova-pasta" class="fixed inset-0 z-50 flex items-center justify-center hidden p-4" style="background: rgba(55, 53, 47, 0.4);">
    <div class="bg-white rounded-lg shadow-xl w-full max-w-md mx-4" style="box-shadow: rgba(15, 15, 15, 0.2) 0px 4px 12px;">
        <!-- Header -->
        <div class="px-6 py-4 border-b flex items-center justify-between" style="border-color: rgba(55, 53, 47, 0.09);">
            <h3 class="text-xl font-semibold" style="color: rgb(55, 53, 47);" id="modal-pasta-titulo">Criar Nova Pasta</h3>
            <button id="btn-fechar-modal-pasta" class="p-1 rounded transition-colors" style="color: rgba(55, 53, 47, 0.65);" onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'; this.style.color='rgb(55, 53, 47)'" onmouseout="this.style.backgroundColor='transparent'; this.style.color='rgba(55, 53, 47, 0.65)'">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </button>
        </div>
        
        <!-- Body -->
        <form id="form-pasta" class="px-6 py-4 space-y-4">
            <div>
                <label for="pasta-nome" class="block text-sm font-medium mb-1.5" style="color: rgb(55, 53, 47);">
                    Nome da Pasta <span style="color: rgb(235, 87, 87);">*</span>
                </label>
                <input 
                    type="text" 
                    id="pasta-nome" 
                    required 
                    class="w-full px-3 py-2 rounded text-sm border transition-colors" 
                    style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
                    onfocus="this.style.borderColor='rgb(46, 170, 220)'; this.style.boxShadow='0 0 0 2px rgba(46, 170, 220, 0.1)'"
                    onblur="this.style.borderColor='rgba(55, 53, 47, 0.16)'; this.style.boxShadow='none'"
                    placeholder="Ex.: Documentação, Projetos, etc."
                />
            </div>
            <div>
                <label for="pasta-pai" class="block text-sm font-medium mb-1.5" style="color: rgb(55, 53, 47);">
                    Pasta Pai (opcional)
                </label>
                <select 
                    id="pasta-pai" 
                    class="w-full px-3 py-2 rounded text-sm border transition-colors" 
                    style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
                    onfocus="this.style.borderColor='rgb(46, 170, 220)'; this.style.boxShadow='0 0 0 2px rgba(46, 170, 220, 0.1)'"
                    onblur="this.style.borderColor='rgba(55, 53, 47, 0.16)'; this.style.boxShadow='none'"
                >
                    <option value="root">Raiz</option>
                </select>
                <p class="text-xs mt-1" style="color: rgba(55, 53, 47, 0.4);">Deixe em "Raiz" para criar na pasta principal</p>
            </div>
        </form>
        
        <!-- Footer -->
        <div class="px-6 py-4 border-t flex justify-end gap-2" style="border-color: rgba(55, 53, 47, 0.09);">
            <button type="button" id="btn-cancelar-pasta" class="px-3 py-1.5 rounded text-sm transition-colors" style="color: rgb(55, 53, 47); background: transparent;" onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'" onmouseout="this.style.backgroundColor='transparent'">
                Cancelar
            </button>
            <button type="submit" form="form-pasta" class="px-3 py-1.5 rounded text-sm text-white transition-colors" style="background: rgb(46, 170, 220);" onmouseover="this.style.backgroundColor='rgb(37, 150, 190)'" onmouseout="this.style.backgroundColor='rgb(46, 170, 220)'">
                Criar
            </button>
        </div>
    </div>
</div>
```

### 1.2 Modal Editar Pasta Documento

**Localização**: `index.html` linha ~1235

**Alterações**: Similar ao Modal Nova Pasta, mas com título "Mover Documento" e botão "Mover" ao invés de "Criar".

### 1.3 Modal Editar Título

**Localização**: `index.html` linha ~1387

**Alterações**: Modal simples com apenas um input de texto e botões de ação.

### 1.4 Modal Suporte Registro

**Localização**: `index.html` linha ~1365

**Alterações**: Modal informativo com mensagem e botão de fechar.

---

## 📝 PARTE 2: Modais de Formulário

### 2.1 Modal Sprint

**Localização**: `index.html` linha ~1331

**Alterações**: Aplicar estilo Notion ao formulário de criação/edição de Sprint.

### 2.2 Modal Tarefa

**Localização**: `index.html` linha ~1348

**Alterações**: Aplicar estilo Notion ao formulário de criação/edição de Tarefa.

### 2.3 Modal Cenário

**Localização**: `index.html` linha ~1253

**Alterações**: Aplicar estilo Notion ao formulário de criação/edição de Cenário (mais complexo, com múltiplos campos).

---

## 📝 PARTE 3: Modais Complexos

### 3.1 Modal Notificação

**Localização**: `index.html` linha ~1404

**Alterações**:

```html
<!-- ANTES -->
<div id="modal-notificacao" class="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex justify-center items-center hidden p-4">
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 transform transition-all">
        <!-- ... -->
    </div>
</div>

<!-- DEPOIS -->
<div id="modal-notificacao" class="fixed inset-0 z-50 flex items-center justify-center hidden p-4" style="background: rgba(55, 53, 47, 0.4);">
    <div class="bg-white rounded-lg shadow-xl w-full max-w-md mx-4" style="box-shadow: rgba(15, 15, 15, 0.2) 0px 4px 12px;">
        <div class="px-6 py-4">
            <div class="flex items-start gap-3">
                <!-- Ícone -->
                <div id="modal-notificacao-icone" class="flex-shrink-0">
                    <!-- Ícone será preenchido dinamicamente -->
                </div>
                <!-- Conteúdo -->
                <div class="flex-1 min-w-0">
                    <div class="flex items-start justify-between mb-2">
                        <h3 id="modal-notificacao-titulo" class="text-lg font-semibold" style="color: rgb(55, 53, 47);"></h3>
                        <button id="btn-fechar-modal-notificacao" class="p-1 rounded transition-colors ml-2" style="color: rgba(55, 53, 47, 0.65);" onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'; this.style.color='rgb(55, 53, 47)'" onmouseout="this.style.backgroundColor='transparent'; this.style.color='rgba(55, 53, 47, 0.65)'">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                        </button>
                    </div>
                    <p id="modal-notificacao-mensagem" class="text-sm whitespace-pre-wrap break-words" style="color: rgba(55, 53, 47, 0.65);"></p>
                </div>
            </div>
            <div class="flex justify-end mt-4">
                <button id="btn-ok-modal-notificacao" type="button" class="px-3 py-1.5 rounded text-sm text-white transition-colors" style="background: rgb(46, 170, 220);" onmouseover="this.style.backgroundColor='rgb(37, 150, 190)'" onmouseout="this.style.backgroundColor='rgb(46, 170, 220)'">
                    OK
                </button>
            </div>
        </div>
    </div>
</div>
```

### 3.2 Modal Configurações

**Localização**: `index.html` linha ~1429

**Alterações**: Aplicar estilo Notion ao formulário de configurações do usuário (múltiplas seções, campos de senha, etc.).

### 3.3 Modal Compartilhar

**Localização**: `index.html` linha ~1514

**Alterações**: Aplicar estilo Notion ao modal de compartilhamento (lista de usuários, inputs, botões de ação).

---

## 🔧 Alterações no JavaScript

### Funções de Abertura/Fechamento

**Localização**: `script.js`

**Alterações necessárias**:

1. **Manter funcionalidade existente**: Todas as funções de abertura/fechamento devem continuar funcionando
2. **Adicionar fechamento por backdrop**: Clicar fora do modal deve fechá-lo
3. **Adicionar fechamento por ESC**: Pressionar ESC deve fechar o modal

**Exemplo de função genérica**:

```javascript
const abrirModal = (modalId) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    
    modal.classList.remove('hidden');
    
    // Adicionar listener para fechar ao clicar no backdrop
    const backdropHandler = (e) => {
        if (e.target === modal) {
            fecharModal(modalId);
            modal.removeEventListener('click', backdropHandler);
        }
    };
    modal.addEventListener('click', backdropHandler);
    
    // Adicionar listener para fechar com ESC
    const escHandler = (e) => {
        if (e.key === 'Escape') {
            fecharModal(modalId);
            document.removeEventListener('keydown', escHandler);
        }
    };
    document.addEventListener('keydown', escHandler);
};

const fecharModal = (modalId) => {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
    }
};
```

---

## ✅ Checklist de Implementação

### Parte 1: Modais Simples
- [ ] Modal Nova Pasta
- [ ] Modal Editar Pasta Documento
- [ ] Modal Editar Título
- [ ] Modal Suporte Registro
- [ ] Testar funcionalidades
- [ ] Verificar responsividade mobile

### Parte 2: Modais de Formulário
- [ ] Modal Sprint
- [ ] Modal Tarefa
- [ ] Modal Cenário
- [ ] Testar validações de formulário
- [ ] Verificar submissão de dados
- [ ] Testar responsividade mobile

### Parte 3: Modais Complexos
- [ ] Modal Notificação
- [ ] Modal Configurações
- [ ] Modal Compartilhar
- [ ] Testar todas as interações
- [ ] Verificar listas dinâmicas
- [ ] Testar responsividade mobile

### Geral
- [ ] Adicionar fechamento por backdrop em todos os modais
- [ ] Adicionar fechamento por ESC em todos os modais
- [ ] Verificar acessibilidade (ARIA labels)
- [ ] Testar em diferentes navegadores
- [ ] Verificar performance

---

## 📱 Responsividade

### Mobile (< 640px)

- Modais devem ocupar quase toda a tela (`max-w-[95vw]`)
- Padding reduzido (`px-4 py-3`)
- Botões em largura total se necessário
- Scroll interno para conteúdo longo

### Tablet (640px - 1024px)

- Modais com largura máxima adequada
- Layout flexível

### Desktop (> 1024px)

- Modais centralizados
- Largura máxima conforme conteúdo
- Animações suaves

---

## 🎨 Animações e Transições

### Abertura do Modal

```css
.modal-entering {
    animation: modalFadeIn 200ms ease-out;
}

@keyframes modalFadeIn {
    from {
        opacity: 0;
        transform: scale(0.95);
    }
    to {
        opacity: 1;
        transform: scale(1);
    }
}
```

### Fechamento do Modal

```css
.modal-exiting {
    animation: modalFadeOut 150ms ease-in;
}

@keyframes modalFadeOut {
    from {
        opacity: 1;
        transform: scale(1);
    }
    to {
        opacity: 0;
        transform: scale(0.95);
    }
}
```

---

## 🔍 Testes

### Testes Funcionais

1. **Abertura/Fechamento**:
   - Clicar no botão abre o modal
   - Clicar no X fecha o modal
   - Clicar no backdrop fecha o modal
   - Pressionar ESC fecha o modal
   - Clicar em "Cancelar" fecha o modal

2. **Formulários**:
   - Validação de campos obrigatórios
   - Submissão de formulários
   - Limpeza de campos ao fechar
   - Foco no primeiro campo ao abrir

3. **Interações**:
   - Hover em botões
   - Focus em inputs
   - Scroll em conteúdo longo
   - Responsividade mobile

### Testes Visuais

1. **Cores**: Verificar paleta Notion
2. **Tipografia**: Verificar fontes e tamanhos
3. **Espaçamentos**: Verificar padding e gaps
4. **Bordas**: Verificar cores e espessuras
5. **Sombras**: Verificar box-shadows

---

## 📝 Notas de Implementação

1. **Manter IDs**: Todos os IDs existentes devem ser mantidos para compatibilidade com JavaScript
2. **Manter Event Listeners**: Não remover event listeners existentes
3. **Adicionar Novos Listeners**: Adicionar listeners para backdrop e ESC
4. **Testar Incrementalmente**: Testar cada modal após implementação
5. **Documentar Mudanças**: Documentar qualquer mudança de comportamento

---

## 🚀 Próximos Passos

1. Implementar Parte 1 (Modais Simples)
2. Testar Parte 1
3. Implementar Parte 2 (Modais de Formulário)
4. Testar Parte 2
5. Implementar Parte 3 (Modais Complexos)
6. Testar Parte 3
7. Testes finais e ajustes
8. Documentação final

---

**Última atualização**: 2025-01-XX
**Versão**: 1.0.0

