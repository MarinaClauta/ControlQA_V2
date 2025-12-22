# Quick Start: Modo Debug

**Guia Rápido** para executar o projeto em modo debug.

---

## 🚀 Executar em Debug (3 Métodos)

### Método 1: Script NPM (Mais Rápido)

```bash
npm run debug
```

Isso iniciará o servidor em `http://localhost:5500` pronto para debug.

### Método 2: Habilitar Debug no Console

1. Abra o projeto no navegador
2. Abra o Console (F12)
3. Execute:

```javascript
window.enableDebugMode()
```

A página recarregará automaticamente com debug habilitado.

### Método 3: VS Code Debugger

1. Pressione **F5** no VS Code
2. Selecione **"Debug: Chrome (Staging)"**
3. O Chrome abrirá com debugger conectado

---

## 🛠️ Ferramentas de Debug

Com debug habilitado, você tem acesso a:

```javascript
// Inspecionar estado da aplicação
window.inspectAppState()

// Limpar cache
window.clearAllCache()

// Exportar dados
window.exportAppData()

// Ver métricas de performance
window.performanceMonitor.getMetrics()
```

---

## 📝 Desabilitar Debug

```javascript
window.disableDebugMode()
```

---

**Mais detalhes**: Veja `docs/GUIA_DEBUG.md`

