# Guia de Debug - Control QA V2

**Data**: 2025-01-XX  
**Status**: ✅ Guia Completo

---

## 🐛 Modo Debug

O projeto possui um sistema completo de debug que permite inspecionar estado, logs detalhados e ferramentas de desenvolvimento.

---

## 🚀 Como Executar em Modo Debug

### Método 1: Via Script NPM (Recomendado)

```bash
# Executar em modo debug (com servidor)
npm run debug
```

Isso iniciará o servidor em `http://localhost:5500` com cache desabilitado.

### Método 2: Habilitar Debug no Console

1. Abra o projeto no navegador
2. Abra o Console do Navegador (F12)
3. Execute:

```javascript
// Habilitar modo debug
localStorage.setItem('controlqa_debug', 'true');
localStorage.setItem('controlqa_log_level', 'debug');
location.reload();
```

### Método 3: Via VS Code (Debugger Integrado)

1. Abra o projeto no VS Code
2. Vá em **Run and Debug** (Ctrl+Shift+D)
3. Selecione **"Debug: Chrome (Staging)"**
4. Pressione F5 ou clique em "Start Debugging"

O VS Code abrirá o Chrome com debugger conectado.

---

## 🔧 Ferramentas de Debug Disponíveis

### 1. Inspecionar Estado da Aplicação

```javascript
// No console do navegador
window.inspectAppState()
```

Mostra:
- Estado atual das sprints
- Sprint selecionada
- Tarefa selecionada
- Usuário atual
- Perfil do usuário

### 2. Limpar Cache

```javascript
// Limpar todo o cache
window.clearAllCache()
```

### 3. Exportar Dados

```javascript
// Exportar dados da aplicação
window.exportAppData()
```

### 4. Ver Logs de Debug

Com debug habilitado, você verá logs detalhados no console:

```
[DEBUG] Mensagem de debug
[DEBUG] Contexto adicional: {...}
```

### 5. Monitorar Performance

```javascript
// Ver métricas de performance
window.performanceMonitor.getMetrics()
```

---

## 📊 Níveis de Log

O sistema suporta diferentes níveis de log:

- **debug**: Logs detalhados (apenas em modo debug)
- **info**: Informações gerais
- **warn**: Avisos
- **error**: Erros

### Configurar Nível de Log

```javascript
// No console
localStorage.setItem('controlqa_log_level', 'debug'); // ou 'info', 'warn', 'error'
location.reload();
```

---

## 🛠️ Debug no VS Code

### Configuração de Launch

O projeto já possui configuração de debug no `.vscode/launch.json`:

- **Debug: Chrome (Staging)**: Abre Chrome com debugger conectado
- **Attach: Chrome (Debug)**: Conecta a uma instância do Chrome já aberta
- **Debug: Node.js (Tests)**: Debug de testes

### Como Usar

1. **Iniciar Debug**:
   - Pressione F5
   - Ou vá em Run > Start Debugging
   - Selecione "Debug: Chrome (Staging)"

2. **Breakpoints**:
   - Clique na margem esquerda do editor para adicionar breakpoints
   - O código pausará quando o breakpoint for atingido

3. **Inspecionar Variáveis**:
   - No painel "Variables" você verá variáveis locais
   - No painel "Watch" você pode adicionar expressões para monitorar

4. **Console Interativo**:
   - Use o "Debug Console" para executar código no contexto atual

---

## 🔍 Debug de Código Específico

### Debug de Funções Assíncronas

```javascript
// Adicionar debug em função assíncrona
async function minhaFuncao() {
    debugLog('Iniciando função');
    try {
        const resultado = await algumaOperacao();
        debugLog('Resultado:', resultado);
        return resultado;
    } catch (error) {
        debugLog('Erro:', error);
        throw error;
    }
}
```

### Debug de Estado

```javascript
// Verificar estado em qualquer momento
if (DEBUG_MODE) {
    console.log('Estado atual:', {
        sprints: appState.sprints.length,
        sprintSelecionada: appState.selectedSprintId,
        usuario: appState.currentUser?.email
    });
}
```

### Debug de Firestore

```javascript
// Ver queries do Firestore
if (DEBUG_MODE) {
    console.log('[Firestore] Query:', collection, queryOptions);
}
```

---

## 📝 Variáveis de Ambiente de Debug

### localStorage Keys

- `controlqa_debug`: `'true'` ou `'false'` - Habilita/desabilita debug
- `controlqa_log_level`: `'debug'` | `'info'` | `'warn'` | `'error'` - Nível de log
- `firebase_env`: `'staging'` | `'prod'` - Ambiente Firebase

### Verificar Configuração Atual

```javascript
// No console
console.log({
    debug: localStorage.getItem('controlqa_debug'),
    logLevel: localStorage.getItem('controlqa_log_level'),
    firebaseEnv: localStorage.getItem('firebase_env')
});
```

---

## 🎯 Scripts NPM Disponíveis

```bash
# Desenvolvimento normal
npm run dev

# Debug (mesmo que dev, mas com nome mais claro)
npm run debug

# Habilitar debug (mostra instruções)
npm run debug:enable

# Testes com debug
npm run test:watch

# E2E com debug
npm run test:e2e:debug
```

---

## 🔄 Desabilitar Debug

### Via Console

```javascript
// Desabilitar modo debug
localStorage.setItem('controlqa_debug', 'false');
localStorage.setItem('controlqa_log_level', 'info');
location.reload();
```

### Limpar Tudo

```javascript
// Limpar todas as configurações de debug
localStorage.removeItem('controlqa_debug');
localStorage.removeItem('controlqa_log_level');
location.reload();
```

---

## 🐛 Troubleshooting

### Debug não está funcionando

**Problema**: Logs de debug não aparecem

**Solução**:
1. Verifique se debug está habilitado:
   ```javascript
   localStorage.getItem('controlqa_debug') === 'true'
   ```
2. Verifique o nível de log:
   ```javascript
   localStorage.getItem('controlqa_log_level')
   ```
3. Recarregue a página (Ctrl+F5)

### Breakpoints não funcionam no VS Code

**Problema**: Breakpoints não são atingidos

**Solução**:
1. Verifique se source maps estão habilitados
2. Verifique se o arquivo está sendo servido corretamente
3. Tente usar "Attach: Chrome (Debug)" ao invés de "Launch"

### Console muito poluído

**Problema**: Muitos logs no console

**Solução**:
1. Ajuste o nível de log:
   ```javascript
   localStorage.setItem('controlqa_log_level', 'warn'); // ou 'error'
   location.reload();
   ```
2. Use filtros no console do navegador
3. Desabilite debug quando não necessário

---

## 📚 Recursos Adicionais

### Chrome DevTools

- **Sources**: Inspecionar código e adicionar breakpoints
- **Console**: Executar código e ver logs
- **Network**: Monitorar requisições
- **Application**: Inspecionar localStorage, sessionStorage, etc.

### VS Code Debugger

- **Breakpoints**: Pausar execução
- **Step Over/Into/Out**: Navegar pelo código
- **Variables**: Inspecionar variáveis
- **Call Stack**: Ver pilha de chamadas
- **Watch**: Monitorar expressões

---

## ✅ Checklist de Debug

- [ ] Debug habilitado via localStorage ou script
- [ ] Nível de log configurado
- [ ] Console do navegador aberto
- [ ] Breakpoints configurados (se usando VS Code)
- [ ] Ferramentas de debug disponíveis (`window.inspectAppState()`, etc.)

---

**Última atualização**: 2025-01-XX  
**Status**: ✅ Guia completo - Pronto para uso

