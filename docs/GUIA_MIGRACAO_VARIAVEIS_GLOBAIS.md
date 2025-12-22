# Guia de Migração de Variáveis Globais - Control QA V2

**Data**: 2025-01-XX  
**Status**: 📋 Guia de Migração

---

## 📋 Sumário

- [Visão Geral](#visão-geral)
- [Variáveis Globais Atuais](#variáveis-globais-atuais)
- [Migração para AppState](#migração-para-appstate)
- [Exemplos de Migração](#exemplos-de-migração)
- [Checklist de Migração](#checklist-de-migração)

---

## 🎯 Visão Geral

Este guia descreve como migrar variáveis globais para usar `AppState` centralizado, eliminando dependências de variáveis globais espalhadas.

### Objetivo

- ✅ Centralizar estado em `AppState`
- ✅ Eliminar variáveis globais redundantes
- ✅ Melhorar testabilidade
- ✅ Facilitar manutenção

---

## 📊 Variáveis Globais Atuais

### Variáveis no `script.js`

Atualmente, existem aliases para `AppState`:

```javascript
// Aliases (devem ser migrados)
let estado = appState.sprints;
let sprintSelecionadaId = appState.selectedSprintId;
let tarefaSelecionadaId = appState.selectedTarefaId;
let currentUser = appState.currentUser;
let currentUserProfile = appState.currentUserProfile;
```

### Serviços Globais

Serviços disponibilizados via `window.*`:

```javascript
// Em js/main.js
window.appState = appState;
window.firestoreService = firestoreService;
window.authService = authService;
window.sprintService = sprintService;
window.sharingService = sharingService;
```

**Nota**: Serviços via `window.*` são mantidos para compatibilidade durante migração.

---

## 🔄 Migração para AppState

### Passo 1: Identificar Uso de Variáveis Globais

**Antes**:
```javascript
// Usa variável global
if (estado.length === 0) {
    mostrarMensagemVazia();
}

// Usa alias
const sprint = estado.find(s => s.id === sprintSelecionadaId);
```

**Depois**:
```javascript
// Usa AppState diretamente
if (appState.sprints.length === 0) {
    mostrarMensagemVazia();
}

// Usa AppState diretamente
const sprint = appState.getSprint(appState.selectedSprintId);
```

### Passo 2: Substituir Aliases

**Antes**:
```javascript
// Alias no início do arquivo
let estado = appState.sprints;
let sprintSelecionadaId = appState.selectedSprintId;

// Uso
estado.forEach(sprint => {
    // ...
});
```

**Depois**:
```javascript
// Remove alias, usa diretamente
appState.sprints.forEach(sprint => {
    // ...
});
```

### Passo 3: Usar Métodos do AppState

**Antes**:
```javascript
// Busca manual
const sprint = estado.find(s => s.id === sprintId);
const tarefa = sprint?.tarefas?.find(t => t.id === tarefaId);
```

**Depois**:
```javascript
// Usa métodos do AppState
const sprint = appState.getSprint(sprintId);
const tarefa = appState.getTarefa(sprintId, tarefaId);
```

---

## 💡 Exemplos de Migração

### Exemplo 1: Migrar `estado`

**Antes**:
```javascript
// script.js
let estado = appState.sprints;

function renderizarSprints() {
    estado.forEach(sprint => {
        // renderiza sprint
    });
}
```

**Depois**:
```javascript
// script.js
// Remove: let estado = appState.sprints;

function renderizarSprints() {
    appState.sprints.forEach(sprint => {
        // renderiza sprint
    });
}
```

### Exemplo 2: Migrar `sprintSelecionadaId`

**Antes**:
```javascript
// script.js
let sprintSelecionadaId = appState.selectedSprintId;

function selecionarSprint(id) {
    sprintSelecionadaId = id;
    appState.selectSprint(id);
}
```

**Depois**:
```javascript
// script.js
// Remove: let sprintSelecionadaId = appState.selectedSprintId;

function selecionarSprint(id) {
    appState.selectSprint(id);
    // Usa appState.selectedSprintId quando necessário
}
```

### Exemplo 3: Migrar `currentUser`

**Antes**:
```javascript
// script.js
let currentUser = appState.currentUser;

function verificarPermissao() {
    if (!currentUser) {
        return false;
    }
    // ...
}
```

**Depois**:
```javascript
// script.js
// Remove: let currentUser = appState.currentUser;

function verificarPermissao() {
    if (!appState.currentUser) {
        return false;
    }
    // ...
}
```

---

## ✅ Checklist de Migração

### Fase 1: Preparação
- [ ] Identificar todas as variáveis globais
- [ ] Documentar onde cada variável é usada
- [ ] Criar plano de migração

### Fase 2: Migração Gradual
- [ ] Migrar `estado` → `appState.sprints`
- [ ] Migrar `sprintSelecionadaId` → `appState.selectedSprintId`
- [ ] Migrar `tarefaSelecionadaId` → `appState.selectedTarefaId`
- [ ] Migrar `currentUser` → `appState.currentUser`
- [ ] Migrar `currentUserProfile` → `appState.currentUserProfile`

### Fase 3: Limpeza
- [ ] Remover aliases do `script.js`
- [ ] Atualizar todas as referências
- [ ] Testar funcionalidades
- [ ] Verificar que não há regressões

### Fase 4: Validação
- [ ] Executar testes
- [ ] Verificar funcionalidades principais
- [ ] Documentar mudanças

---

## 🔍 Como Encontrar Variáveis Globais

### Buscar no Código

```bash
# Buscar uso de 'estado'
grep -r "estado" script.js

# Buscar uso de 'sprintSelecionadaId'
grep -r "sprintSelecionadaId" script.js

# Buscar uso de 'currentUser'
grep -r "currentUser" script.js
```

### Padrões a Buscar

1. **Declarações**:
   ```javascript
   let estado = ...
   let sprintSelecionadaId = ...
   const currentUser = ...
   ```

2. **Atribuições**:
   ```javascript
   estado = ...
   sprintSelecionadaId = ...
   currentUser = ...
   ```

3. **Uso**:
   ```javascript
   if (estado.length > 0)
   const sprint = estado.find(...)
   if (currentUser && currentUser.uid)
   ```

---

## 📝 Notas Importantes

### Compatibilidade

Durante a migração:
- ✅ Mantém `window.*` para serviços (compatibilidade)
- ✅ Migra gradualmente (não tudo de uma vez)
- ✅ Testa após cada mudança

### AppState Methods

Use métodos do AppState quando disponíveis:

```javascript
// ✅ Bom - Usa método
const sprint = appState.getSprint(sprintId);

// ⚠️ Aceitável - Acesso direto
const sprint = appState.sprints.find(s => s.id === sprintId);

// ❌ Ruim - Variável global
const sprint = estado.find(s => s.id === sprintId);
```

---

## 🎯 Meta Final

Após migração completa:

- ✅ Zero variáveis globais desnecessárias
- ✅ Todo estado em `AppState`
- ✅ Código mais testável
- ✅ Manutenção facilitada

---

**Última atualização**: 2025-01-XX  
**Status**: 📋 Guia de Migração (migração pode ser feita gradualmente)

