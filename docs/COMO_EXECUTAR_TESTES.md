# Como Executar os Testes - Control QA V2

**Data**: 2025-01-XX  
**Status**: Pronto para Testes

---

## 🚀 Métodos de Teste

Existem 3 formas de testar as melhorias implementadas:

1. **Página de Testes Interativa** (Recomendado para início)
2. **Script de Testes Automatizados** (Console do navegador)
3. **Testes Manuais** (Seguindo checklist)

---

## Método 1: Página de Testes Interativa

### Passos:

1. **Iniciar servidor local**
   ```bash
   # Python
   python -m http.server 5501
   
   # Node.js
   npx http-server -p 5501
   ```

2. **Abrir página de testes**
   ```
   http://localhost:5501/tests/manual/testes-melhorias.html
   ```

3. **Executar testes**
   - Clique nos botões "Executar Teste" em cada seção
   - Observe os resultados na tela
   - Verifique o console para detalhes

### Vantagens:
- ✅ Interface visual
- ✅ Testes interativos
- ✅ Resultados imediatos
- ✅ Não requer conhecimento técnico

---

## Método 2: Script de Testes Automatizados

### Passos:

1. **Abrir aplicação principal**
   ```
   http://localhost:5501/index.html
   ```

2. **Abrir console do navegador** (F12)

3. **Importar e executar testes**
   ```javascript
   // Importar script de testes
   import('./tests/manual/executar-testes.js')
       .then(() => {
           // Executar todos os testes
           runAllTests();
       });
   ```

4. **Ver resultados no console**

### Vantagens:
- ✅ Testes automatizados
- ✅ Resultados detalhados
- ✅ Fácil de repetir
- ✅ Integração com aplicação real

---

## Método 3: Testes Manuais (Checklist)

### Passos:

1. **Seguir checklist em `docs/TESTES_MELHORIAS.md`**

2. **Ou seguir guia rápido em `docs/GUIA_TESTES_RAPIDO.md`**

3. **Marcar cada teste conforme executa**

### Vantagens:
- ✅ Testes completos e detalhados
- ✅ Validação de funcionalidades reais
- ✅ Testes de integração
- ✅ Documentação de resultados

---

## 📋 Testes Rápidos (5 minutos)

### 1. Code Splitting
```javascript
// No console
// Verificar se módulos são carregados
// Abrir Network tab e recarregar página
// Aguardar 1s e verificar precarregamento
```

### 2. Loading States
```javascript
// Criar uma sprint e verificar loading no botão
```

### 3. Toast Notifications
```javascript
// Criar sprint e verificar toast de sucesso
```

### 4. Validação
```javascript
// Tentar criar sprint com nome vazio
// Verificar mensagem de erro
```

### 5. Performance
```javascript
// Abrir Performance tab
// Gravar criação de múltiplas sprints
// Verificar se renderizações são otimizadas
```

---

## 🔍 Testes Detalhados (15 minutos)

### 6. Error Handling
```javascript
// Desconectar internet
// Tentar criar sprint
// Verificar mensagem de erro amigável
```

### 7. Acessibilidade
```javascript
// Inspecionar elementos
// Verificar ARIA labels
// Testar navegação por teclado
```

### 8. Cache
```javascript
// Carregar dashboard
// Recarregar página
// Verificar se queries são do cache
```

---

## 🛠️ Testes Avançados (30 minutos)

### 9. Ferramentas de Debug
```javascript
// Habilitar modo debug
localStorage.setItem('controlqa_debug', 'true');
location.reload();

// No console:
window.inspectAppState()
window.clearAllCache()
window.exportAppData()
```

### 10. Analytics
```javascript
// No console:
window.analytics.getEvents()
// Criar sprints
window.analytics.getEvents() // Verificar novos eventos
```

---

## ✅ Checklist Rápido

### Funcionalidades Básicas
- [ ] Login funciona
- [ ] Criar sprint funciona
- [ ] Editar sprint funciona
- [ ] Excluir sprint funciona

### Melhorias
- [ ] Code splitting funciona
- [ ] Loading states aparecem
- [ ] Toasts aparecem
- [ ] Validação funciona
- [ ] Renderização otimizada
- [ ] Error handling funciona

### Performance
- [ ] Tempo de carregamento < 2s
- [ ] Renderizações não são excessivas
- [ ] Cache funciona

---

## 🐛 Troubleshooting

### Problema: Módulos não carregam
**Solução**: Verificar caminhos em `code-splitting.js` e garantir que servidor está rodando

### Problema: Toasts não aparecem
**Solução**: Verificar se `toast.js` foi importado e se container foi criado

### Problema: Validação não funciona
**Solução**: Verificar se `form-validation.js` foi importado e se formulário tem IDs corretos

### Problema: Erros no console
**Solução**: Verificar imports e garantir que todos os módulos estão disponíveis

---

## 📊 Relatório de Testes

Após executar os testes, documente:

1. **Data do teste**: _______________
2. **Navegador**: _______________
3. **Testes passados**: _______________
4. **Testes falhados**: _______________
5. **Observações**: _______________

---

**Última atualização**: 2025-01-XX

