# Guia de Acessibilidade - Control QA V2

**Data**: 2025-01-XX  
**Status**: Implementado

---

## 📋 Visão Geral

Este documento descreve as funcionalidades de acessibilidade implementadas no projeto e como utilizá-las.

---

## 🛠️ Utilitários Disponíveis

### 1. ARIA Labels e Descrições

#### Adicionar Label a Elemento
```javascript
import { addAriaLabel } from './js/utils/accessibility.js';

const button = document.getElementById('btn-salvar');
addAriaLabel(button, 'Salvar sprint');
```

#### Adicionar Descrição
```javascript
import { addAriaDescription } from './js/utils/accessibility.js';

const input = document.getElementById('sprint-nome');
addAriaDescription(input, 'Digite o nome da sprint');
```

#### Adicionar Múltiplos Atributos ARIA
```javascript
import { addAriaAttributes } from './js/utils/accessibility.js';

const modal = document.getElementById('modal-sprint');
addAriaAttributes(modal, {
    'role': 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'modal-title'
});
```

---

### 2. Melhorar Botões

```javascript
import { enhanceButton } from './js/utils/accessibility.js';

const button = document.getElementById('btn-criar-sprint');
enhanceButton(button, {
    label: 'Criar nova sprint',
    description: 'Abre modal para criar uma nova sprint',
    loading: false,
    disabled: false
});
```

---

### 3. Melhorar Modais

```javascript
import { enhanceModal } from './js/utils/accessibility.js';

const modal = document.getElementById('modal-sprint');
enhanceModal(modal, {
    title: 'Criar Nova Sprint',
    description: 'Preencha os campos para criar uma nova sprint'
});
```

---

### 4. Melhorar Formulários e Inputs

```javascript
import { enhanceForm, enhanceInput } from './js/utils/accessibility.js';

// Formulário
const form = document.getElementById('form-sprint');
enhanceForm(form, {
    name: 'Formulário de criação de sprint',
    description: 'Preencha os campos obrigatórios'
});

// Input
const input = document.getElementById('sprint-nome');
enhanceInput(input, {
    label: 'Nome da Sprint',
    description: 'Digite um nome descritivo para a sprint',
    required: true,
    invalid: false
});
```

---

### 5. Navegação por Teclado

```javascript
import { makeKeyboardAccessible } from './js/utils/accessibility.js';

const card = document.querySelector('.sprint-card');
makeKeyboardAccessible(card, (e) => {
    // Handler de clique/Enter/Space
    abrirSprint(card.dataset.sprintId);
});
```

---

### 6. Anúncios para Leitores de Tela

```javascript
import { announceToScreenReader } from './js/utils/accessibility.js';

// Anúncio normal (polite)
announceToScreenReader('Sprint criada com sucesso');

// Anúncio urgente (assertive)
announceToScreenReader('Erro ao salvar dados', 'assertive');
```

---

### 7. Gerenciamento de Foco

```javascript
import { FocusManager } from './js/utils/accessibility.js';

// Salvar foco atual
FocusManager.saveFocus();

// Abrir modal e prender foco
const modal = document.getElementById('modal-sprint');
FocusManager.trapFocus(modal);

// Fechar modal e restaurar foco
FocusManager.restoreFocus();

// Mover foco para elemento específico
FocusManager.focus('btn-salvar');
```

---

## 📝 Exemplos de Aplicação

### Exemplo 1: Botão de Login

```javascript
import { enhanceButton } from './js/utils/accessibility.js';

const btnLogin = document.getElementById('btn-login');
enhanceButton(btnLogin, {
    label: 'Entrar na aplicação',
    description: 'Faz login com email e senha'
});

// Quando estiver carregando
enhanceButton(btnLogin, {
    label: 'Entrar na aplicação',
    loading: true
});
```

### Exemplo 2: Modal de Criação de Sprint

```javascript
import { enhanceModal, enhanceInput, FocusManager } from './js/utils/accessibility.js';

function abrirModalSprint() {
    const modal = document.getElementById('modal-sprint');
    
    // Melhorar modal
    enhanceModal(modal, {
        title: 'Criar Nova Sprint',
        description: 'Preencha o nome da sprint para criar'
    });
    
    // Melhorar input
    const input = document.getElementById('sprint-nome-input');
    enhanceInput(input, {
        label: 'Nome da Sprint',
        required: true
    });
    
    // Salvar foco e prender no modal
    FocusManager.saveFocus();
    FocusManager.trapFocus(modal);
    
    // Focar no input
    FocusManager.focus(input);
}

function fecharModalSprint() {
    const modal = document.getElementById('modal-sprint');
    modal.classList.add('hidden');
    
    // Restaurar foco
    FocusManager.restoreFocus();
}
```

### Exemplo 3: Card de Sprint Clicável

```javascript
import { makeKeyboardAccessible, addAriaLabel } from './js/utils/accessibility.js';

function renderizarSprintCard(sprint) {
    const card = document.createElement('div');
    card.className = 'sprint-card';
    card.dataset.sprintId = sprint.id;
    
    // Adicionar label
    addAriaLabel(card, `Sprint ${sprint.titulo}, ${sprint.tarefas?.length || 0} tarefas`);
    
    // Tornar acessível por teclado
    makeKeyboardAccessible(card, () => {
        abrirSprint(sprint.id);
    });
    
    return card;
}
```

---

## ✅ Checklist de Acessibilidade

### Botões
- [ ] Todos os botões têm `aria-label` ou texto descritivo
- [ ] Botões desabilitados têm `aria-disabled="true"`
- [ ] Botões com loading têm `aria-busy="true"`
- [ ] Botões de menu têm `aria-expanded`

### Formulários
- [ ] Todos os inputs têm labels associados
- [ ] Inputs obrigatórios têm `aria-required="true"`
- [ ] Inputs inválidos têm `aria-invalid="true"` e mensagem de erro
- [ ] Formulários têm descrição quando necessário

### Modais
- [ ] Modais têm `role="dialog"` e `aria-modal="true"`
- [ ] Modais têm título (`aria-labelledby`)
- [ ] Foco é preso dentro do modal
- [ ] Foco é restaurado ao fechar

### Navegação
- [ ] Todos os elementos interativos são acessíveis por teclado
- [ ] Ordem de tab é lógica
- [ ] Indicadores de foco são visíveis

### Anúncios
- [ ] Mudanças importantes são anunciadas para leitores de tela
- [ ] Mensagens de erro são anunciadas
- [ ] Mensagens de sucesso são anunciadas

---

## 🎯 Próximos Passos

1. **Aplicar em elementos existentes**: Adicionar acessibilidade aos elementos principais
2. **Testar com leitores de tela**: Testar com NVDA, JAWS, VoiceOver
3. **Testar navegação por teclado**: Garantir que tudo funciona sem mouse
4. **Verificar contraste**: Garantir contraste adequado de cores
5. **Documentar padrões**: Criar guia de padrões de acessibilidade

---

**Última atualização**: 2025-01-XX

