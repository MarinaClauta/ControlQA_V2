# Plano Completo - Tela de Criação de Sprint

## 📋 Resumo

Este documento detalha todas as alterações necessárias para transformar o modal de criação de sprint em uma **tela dedicada e moderna**, seguindo o estilo Notion e inspirada em ferramentas como Linear, Asana e ClickUp. A nova tela oferecerá uma experiência mais rica e intuitiva para criar sprints.

## 🎯 Objetivo

Substituir o modal atual (`modal-sprint`) por uma tela dedicada (`view-criar-sprint`) que ofereça:
- **Mais espaço** para informações e configurações
- **Melhor UX** com navegação clara e feedback visual
- **Design moderno** alinhado ao estilo Notion
- **Funcionalidades expandidas** para configuração completa da sprint

---

## 🔍 Estado Atual

### Modal Atual (`modal-sprint`)
- **Estrutura**: Modal simples com apenas campo de nome
- **Limitações**:
  - ❌ Espaço limitado para adicionar mais campos
  - ❌ Não permite configurações avançadas
  - ❌ Experiência básica sem contexto adicional
  - ❌ Não segue padrão de telas dedicadas de criação

### Funcionalidades Atuais
- Campo de nome da sprint (obrigatório)
- Botão Criar e Cancelar
- Validação básica

---

## 🎨 Design System Notion para Tela de Criação

### Paleta de Cores

```css
/* Backgrounds */
--view-bg: #ffffff;
--view-bg-secondary: rgba(242, 241, 238, 0.6);
--view-bg-hover: rgba(55, 53, 47, 0.03);

/* Textos */
--view-text: rgb(55, 53, 47);
--view-text-secondary: rgba(55, 53, 47, 0.65);
--view-text-tertiary: rgba(55, 53, 47, 0.4);

/* Bordas */
--view-border: rgba(55, 53, 47, 0.09);
--view-border-hover: rgba(55, 53, 47, 0.16);

/* Ações */
--view-action-primary: rgb(46, 170, 220);
--view-action-danger: rgb(235, 87, 87);
--view-action-success: rgb(34, 197, 94);
```

### Estrutura Base da Tela

```html
<!-- View de Criação de Sprint -->
<section id="view-criar-sprint" class="hidden min-h-screen" style="background: #ffffff;">
    <!-- Header Fixo -->
    <header class="sticky top-0 z-40 border-b bg-white" style="border-color: rgba(55, 53, 47, 0.09);">
        <div class="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
            <div class="flex items-center gap-3">
                <button id="btn-voltar-criar-sprint" class="p-1.5 rounded transition-colors" 
                        style="color: rgba(55, 53, 47, 0.65);"
                        onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'; this.style.color='rgb(55, 53, 47)'"
                        onmouseout="this.style.backgroundColor='transparent'; this.style.color='rgba(55, 53, 47, 0.65)'">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
                    </svg>
                </button>
                <h1 class="text-2xl font-semibold" style="color: rgb(55, 53, 47);">Criar Nova Sprint</h1>
            </div>
            <div class="flex items-center gap-2">
                <button type="button" id="btn-cancelar-criar-sprint" class="px-3 py-1.5 rounded text-sm transition-colors" 
                        style="color: rgb(55, 53, 47); background: transparent;"
                        onmouseover="this.style.backgroundColor='rgba(55, 53, 47, 0.08)'"
                        onmouseout="this.style.backgroundColor='transparent'">
                    Cancelar
                </button>
                <button type="submit" form="form-criar-sprint" class="px-4 py-1.5 rounded text-sm text-white transition-colors font-medium" 
                        style="background: rgb(46, 170, 220);"
                        onmouseover="this.style.backgroundColor='rgb(37, 150, 190)'"
                        onmouseout="this.style.backgroundColor='rgb(46, 170, 220)'">
                    Criar Sprint
                </button>
            </div>
        </div>
    </header>

    <!-- Conteúdo Principal -->
    <main class="max-w-4xl mx-auto px-6 py-8">
        <form id="form-criar-sprint" class="space-y-8">
            <!-- Seção: Informações Básicas -->
            <section class="space-y-4">
                <h2 class="text-lg font-semibold mb-4" style="color: rgb(55, 53, 47);">Informações Básicas</h2>
                
                <!-- Campo Nome -->
                <div>
                    <label for="sprint-nome-criar" class="block text-sm font-medium mb-1.5" style="color: rgb(55, 53, 47);">
                        Nome da Sprint <span style="color: rgb(235, 87, 87);">*</span>
                    </label>
                    <input 
                        type="text" 
                        id="sprint-nome-criar" 
                        name="nome"
                        required 
                        class="w-full px-3 py-2 rounded text-sm border transition-all" 
                        style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
                        onfocus="this.style.borderColor='rgb(46, 170, 220)'; this.style.boxShadow='0 0 0 2px rgba(46, 170, 220, 0.1)'"
                        onblur="this.style.borderColor='rgba(55, 53, 47, 0.16)'; this.style.boxShadow='none'"
                        placeholder="Ex.: Sprint 25 - Melhorias de Performance"
                    />
                    <p class="text-xs mt-1" style="color: rgba(55, 53, 47, 0.4);">
                        Dê um nome descritivo para sua sprint
                    </p>
                </div>

                <!-- Campo Descrição (Opcional) -->
                <div>
                    <label for="sprint-descricao-criar" class="block text-sm font-medium mb-1.5" style="color: rgb(55, 53, 47);">
                        Descrição
                    </label>
                    <textarea 
                        id="sprint-descricao-criar" 
                        name="descricao"
                        rows="3"
                        class="w-full px-3 py-2 rounded text-sm border transition-all resize-none" 
                        style="border-color: rgba(55, 53, 47, 0.16); color: rgb(55, 53, 47); background: white;"
                        onfocus="this.style.borderColor='rgb(46, 170, 220)'; this.style.boxShadow='0 0 0 2px rgba(46, 170, 220, 0.1)'"
                        onblur="this.style.borderColor='rgba(55, 53, 47, 0.16)'; this.style.boxShadow='none'"
                        placeholder="Descreva os objetivos principais desta sprint..."
                    ></textarea>
                    <p class="text-xs mt-1" style="color: rgba(55, 53, 47, 0.4);">
                        Adicione uma descrição opcional para contextualizar a sprint
                    </p>
                </div>
            </section>

            <!-- Seção: Configurações (Opcional - Futuro) -->
            <section class="space-y-4 border-t pt-6" style="border-color: rgba(55, 53, 47, 0.09);">
                <h2 class="text-lg font-semibold mb-4" style="color: rgb(55, 53, 47);">Configurações</h2>
                <p class="text-sm" style="color: rgba(55, 53, 47, 0.65);">
                    Configurações adicionais poderão ser adicionadas no futuro
                </p>
            </section>
        </form>
    </main>
</section>
```

---

## 📐 Estrutura da Nova Tela

### Componentes Principais

1. **Header Fixo**
   - Botão voltar (←)
   - Título "Criar Nova Sprint"
   - Botões de ação (Cancelar, Criar Sprint)

2. **Área de Conteúdo**
   - Formulário com seções organizadas
   - Campos de entrada estilo Notion
   - Textos de ajuda contextuais

3. **Seções do Formulário**
   - **Informações Básicas**: Nome (obrigatório) e Descrição (opcional)
   - **Configurações**: Preparado para expansão futura

---

## 🎨 Exemplos de Referência

### 1. Linear App - Create Issue
- **Características**:
  - Header fixo com ações
  - Formulário em tela cheia
  - Campos bem organizados
  - Feedback visual imediato
- **Inspiração**: Layout limpo e focado

### 2. Asana - Create Project
- **Características**:
  - Seções bem definidas
  - Campos opcionais claramente marcados
  - Preview/Preview lateral
- **Inspiração**: Organização de seções

### 3. ClickUp - Create Sprint
- **Características**:
  - Wizard multi-step (opcional)
  - Campos contextuais
  - Validação em tempo real
- **Inspiração**: Fluxo guiado

### 4. Notion - Create Page
- **Características**:
  - Tela dedicada
  - Header minimalista
  - Foco no conteúdo
  - Transições suaves
- **Inspiração**: Estilo visual e UX

---

## 🚀 Implementação em Partes Testáveis

### Parte 1: Estrutura Base e Navegação ✅

**Objetivo**: Criar a estrutura HTML da nova tela e implementar navegação básica.

**Tarefas**:
1. Criar seção `view-criar-sprint` no `index.html`
2. Implementar header fixo com botões
3. Criar estrutura do formulário básico
4. Implementar funções JavaScript:
   - `abrirViewCriarSprint()`: Mostra a tela
   - `fecharViewCriarSprint()`: Fecha e volta para view anterior
5. Adicionar event listeners para navegação
6. Integrar com `mostrarView()` existente

**Testes**:
- [ ] Tela aparece ao clicar em "Criar Sprint"
- [ ] Botão voltar fecha a tela
- [ ] Botão cancelar fecha a tela
- [ ] Navegação funciona corretamente

---

### Parte 2: Formulário e Validação ✅

**Objetivo**: Implementar campos do formulário com validação e estilo Notion.

**Tarefas**:
1. Adicionar campo "Nome da Sprint" (obrigatório)
2. Adicionar campo "Descrição" (opcional)
3. Aplicar estilos Notion aos inputs
4. Implementar validação em tempo real
5. Adicionar mensagens de erro/validação
6. Implementar submit do formulário
7. Conectar com função `adicionarSprint()` existente

**Testes**:
- [ ] Campo nome é obrigatório e valida corretamente
- [ ] Campo descrição é opcional
- [ ] Estilos Notion aplicados corretamente
- [ ] Validação mostra mensagens apropriadas
- [ ] Submit cria sprint corretamente
- [ ] Após criar, fecha tela e atualiza lista

---

### Parte 3: Melhorias de UX e Feedback Visual ✅

**Objetivo**: Adicionar feedback visual, estados de loading e melhorias de UX.

**Tarefas**:
1. Adicionar estado de loading no botão "Criar Sprint"
2. Implementar feedback de sucesso após criação
3. Adicionar animações de transição
4. Melhorar acessibilidade (ARIA labels, keyboard navigation)
5. Adicionar confirmação antes de cancelar (se houver dados)
6. Implementar auto-save de rascunho (opcional)

**Testes**:
- [ ] Loading state aparece durante criação
- [ ] Feedback de sucesso é exibido
- [ ] Transições são suaves
- [ ] Navegação por teclado funciona
- [ ] Confirmação de cancelamento funciona

---

## 📝 Detalhamento Técnico

### JavaScript - Funções Principais

```javascript
// Abrir view de criação de sprint
const abrirViewCriarSprint = () => {
    const viewCriarSprint = document.getElementById('view-criar-sprint');
    const viewApp = document.getElementById('view-app');
    const viewSprints = document.getElementById('view-sprints');
    
    // Esconde outras views
    if (viewApp) viewApp.classList.add('hidden');
    if (viewSprints) viewSprints.classList.add('hidden');
    
    // Mostra view de criação
    if (viewCriarSprint) {
        viewCriarSprint.classList.remove('hidden');
        // Foca no primeiro campo
        const inputNome = document.getElementById('sprint-nome-criar');
        if (inputNome) {
            setTimeout(() => inputNome.focus(), 100);
        }
    }
    
    // Scroll para o topo
    window.scrollTo(0, 0);
};

// Fechar view de criação de sprint
const fecharViewCriarSprint = () => {
    const viewCriarSprint = document.getElementById('view-criar-sprint');
    if (viewCriarSprint) {
        viewCriarSprint.classList.add('hidden');
        // Limpa formulário
        const form = document.getElementById('form-criar-sprint');
        if (form) form.reset();
    }
    // Volta para view anterior (app ou sprints)
    mostrarView('app');
};

// Submit do formulário
document.getElementById('form-criar-sprint')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const nome = document.getElementById('sprint-nome-criar').value.trim();
    const descricao = document.getElementById('sprint-descricao-criar').value.trim();
    
    if (!nome) {
        mostrarModalAviso('O nome da sprint é obrigatório.', 'Atenção');
        return;
    }
    
    // Estado de loading
    const btnSubmit = document.querySelector('#form-criar-sprint button[type="submit"]');
    const btnTextOriginal = btnSubmit?.textContent;
    if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Criando...';
    }
    
    try {
        await adicionarSprint(nome, false);
        // Descrição pode ser salva no futuro se necessário
        
        // Feedback de sucesso
        mostrarModalSucesso('Sprint criada com sucesso!');
        
        // Fecha tela
        fecharViewCriarSprint();
        
        // Atualiza UI
        renderizarUI();
    } catch (error) {
        console.error('Erro ao criar sprint:', error);
        mostrarModalErro('Erro ao criar sprint. Tente novamente.');
    } finally {
        // Restaura botão
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.textContent = btnTextOriginal || 'Criar Sprint';
        }
    }
});
```

### CSS - Estilos Adicionais

```css
/* View de Criação de Sprint */
#view-criar-sprint {
    transition: opacity 200ms ease-in-out;
}

#view-criar-sprint.hidden {
    display: none;
}

/* Header Fixo */
#view-criar-sprint header {
    backdrop-filter: blur(8px);
    background: rgba(255, 255, 255, 0.95);
}

/* Inputs com foco */
#view-criar-sprint input:focus,
#view-criar-sprint textarea:focus {
    outline: none;
}

/* Botão de submit com loading */
#form-criar-sprint button[type="submit"]:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}
```

---

## 🔄 Integração com Sistema Existente

### Pontos de Integração

1. **Função `adicionarSprint()`**
   - Manter compatibilidade
   - Adicionar suporte para descrição (futuro)

2. **Função `mostrarView()`**
   - Adicionar caso `'criar-sprint'`
   - Integrar com navegação existente

3. **Botões de Acesso**
   - Substituir `abrirModalSprint()` por `abrirViewCriarSprint()` nos pontos de entrada
   - Manter compatibilidade com código existente

4. **Atualização de UI**
   - Após criar sprint, atualizar lista automaticamente
   - Manter sincronização com Firebase

---

## 📱 Responsividade

### Breakpoints

- **Desktop** (> 1024px): Layout completo com max-width
- **Tablet** (768px - 1024px): Layout adaptado
- **Mobile** (< 768px): Layout empilhado, header compacto

### Adaptações Mobile

- Header com botões menores
- Campos em largura total
- Botões de ação em stack vertical
- Espaçamento reduzido

---

## ✨ Funcionalidades Futuras (Opcional)

### Fase 2 - Expansões Possíveis

1. **Datas de Sprint**
   - Data de início
   - Data de término
   - Duração calculada automaticamente

2. **Objetivos e Metas**
   - Lista de objetivos
   - KPIs da sprint
   - Métricas de sucesso

3. **Tarefas Iniciais**
   - Adicionar tarefas durante criação
   - Importar do backlog
   - Templates de tarefas

4. **Configurações Avançadas**
   - Cor/tema da sprint
   - Tags/categorias
   - Integrações externas

---

## ✅ Checklist de Implementação

### Parte 1: Estrutura Base
- [ ] Criar HTML da view `view-criar-sprint`
- [ ] Implementar header fixo
- [ ] Criar estrutura do formulário
- [ ] Implementar `abrirViewCriarSprint()`
- [ ] Implementar `fecharViewCriarSprint()`
- [ ] Adicionar event listeners
- [ ] Integrar com `mostrarView()`
- [ ] Testar navegação

### Parte 2: Formulário
- [ ] Adicionar campo nome (obrigatório)
- [ ] Adicionar campo descrição (opcional)
- [ ] Aplicar estilos Notion
- [ ] Implementar validação
- [ ] Conectar submit com `adicionarSprint()`
- [ ] Testar criação de sprint
- [ ] Testar validações

### Parte 3: UX
- [ ] Adicionar loading state
- [ ] Implementar feedback de sucesso
- [ ] Adicionar transições
- [ ] Melhorar acessibilidade
- [ ] Testar fluxo completo

---

## 🎯 Resultado Esperado

Após a implementação completa, teremos:

✅ **Tela dedicada** para criação de sprint
✅ **Design moderno** estilo Notion
✅ **Melhor UX** com mais espaço e contexto
✅ **Navegação intuitiva** com header fixo
✅ **Validação clara** com feedback visual
✅ **Preparado para expansão** futura de funcionalidades
✅ **100% compatível** com sistema existente

---

## 📚 Referências

- [Linear App - Create Issue](https://linear.app)
- [Asana - Create Project](https://asana.com)
- [ClickUp - Sprint Planning](https://clickup.com)
- [Notion - Design System](https://www.notion.so)
- [Figma Community - Sprint Templates](https://www.figma.com/community)

---

**Versão**: 1.0  
**Data**: 2024  
**Autor**: Control QA Team

