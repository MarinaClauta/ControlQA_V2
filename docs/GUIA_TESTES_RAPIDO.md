# Guia Rápido de Testes - Control QA V2

**Data**: 2025-01-XX  
**Status**: Pronto para Testes

---

## 🚀 Início Rápido

### 1. Preparar Ambiente

1. **Abrir o projeto** em um servidor HTTP local
   ```bash
   # Se usar Python
   python -m http.server 5501
   
   # Se usar Node.js
   npx http-server -p 5501
   ```

2. **Abrir no navegador**: `http://localhost:5501`

3. **Abrir DevTools** (F12)

---

## ✅ Testes Rápidos (5 minutos)

### Teste 1: Code Splitting
1. Abrir DevTools → Network
2. Recarregar a página (Ctrl+F5)
3. Verificar se módulos são carregados sob demanda
4. Aguardar 1 segundo e verificar precarregamento de módulos críticos

**✅ Sucesso**: Módulos aparecem na aba Network após ~1s

---

### Teste 2: Loading States
1. Fazer login
2. Criar uma nova sprint
3. Verificar se botão mostra loading durante criação

**✅ Sucesso**: Botão mostra spinner e texto "Criando..."

---

### Teste 3: Toast Notifications
1. Criar uma sprint
2. Verificar se toast de sucesso aparece
3. Tentar criar sprint com nome vazio
4. Verificar se toast de erro aparece

**✅ Sucesso**: Toasts aparecem no canto superior direito

---

### Teste 4: Validação de Formulários
1. Tentar criar sprint com nome vazio
2. Tentar criar sprint com nome muito curto (< 3 caracteres)
3. Verificar se mensagens de erro aparecem

**✅ Sucesso**: Mensagens de erro aparecem abaixo dos campos

---

### Teste 5: Otimização de Renderização
1. Abrir DevTools → Performance
2. Gravar performance
3. Criar múltiplas sprints rapidamente
4. Parar gravação
5. Verificar se não há renderizações excessivas

**✅ Sucesso**: Renderizações são agrupadas (debounce/throttle funcionando)

---

## 🔍 Testes Detalhados (15 minutos)

### Teste 6: Error Handling
1. Abrir console (F12)
2. Desconectar internet
3. Tentar criar sprint
4. Verificar mensagem de erro amigável
5. Reconectar internet
6. Verificar se aplicação continua funcionando

**✅ Sucesso**: Erro é capturado e mensagem amigável é exibida

---

### Teste 7: Acessibilidade
1. Abrir DevTools → Elements
2. Inspecionar botão "Criar Sprint"
3. Verificar se tem `aria-label`
4. Testar navegação por teclado (Tab, Enter)
5. Verificar se foco é visível

**✅ Sucesso**: Elementos têm ARIA labels e são navegáveis por teclado

---

### Teste 8: Cache de Queries
1. Abrir DevTools → Network
2. Carregar dashboard
3. Recarregar página
4. Verificar se queries são servidas do cache

**✅ Sucesso**: Menos requisições na segunda carga

---

### Teste 9: Skeleton Loaders
1. Limpar cache (Ctrl+Shift+Del)
2. Recarregar página
3. Verificar se skeletons aparecem durante carregamento

**✅ Sucesso**: Skeletons aparecem antes dos dados reais

---

### Teste 10: Logging
1. Abrir console (F12)
2. Habilitar modo debug:
   ```javascript
   localStorage.setItem('controlqa_debug', 'true');
   localStorage.setItem('controlqa_log_level', 'debug');
   location.reload();
   ```
3. Criar uma sprint
4. Verificar se logs aparecem no console

**✅ Sucesso**: Logs estruturados aparecem no console

---

## 🛠️ Testes Avançados (30 minutos)

### Teste 11: Ferramentas de Debug
1. No console, executar:
   ```javascript
   window.inspectAppState()
   ```
2. Verificar se retorna estado completo
3. Executar:
   ```javascript
   window.exportAppData()
   ```
4. Verificar se arquivo JSON é baixado

**✅ Sucesso**: Ferramentas de debug funcionam

---

### Teste 12: Analytics
1. No console, executar:
   ```javascript
   window.analytics.getEvents()
   ```
2. Criar algumas sprints
3. Executar novamente
4. Verificar se eventos foram registrados

**✅ Sucesso**: Eventos são registrados

---

### Teste 13: i18n
1. No console, executar:
   ```javascript
   import { i18n } from './js/utils/i18n.js';
   i18n.setLocale('en-US');
   location.reload();
   ```
2. Verificar se textos mudam para inglês

**✅ Sucesso**: Textos são traduzidos

---

### Teste 14: Batch Operations
1. Criar múltiplas sprints rapidamente
2. Verificar no Network se operações são agrupadas
3. Verificar se todas são criadas corretamente

**✅ Sucesso**: Operações são agrupadas em batch

---

### Teste 15: Performance Monitor
1. No console, executar:
   ```javascript
   import { performanceMonitor } from './js/utils/dev-tools.js';
   ```
2. Executar algumas operações
3. Verificar métricas:
   ```javascript
   performanceMonitor.getStats()
   ```

**✅ Sucesso**: Métricas são coletadas

---

## 📋 Checklist de Testes

### Funcionalidades Básicas
- [ ] Login funciona
- [ ] Criar sprint funciona
- [ ] Editar sprint funciona
- [ ] Excluir sprint funciona
- [ ] Criar tarefa funciona
- [ ] Criar cenário funciona

### Melhorias Implementadas
- [ ] Code splitting funciona
- [ ] Loading states aparecem
- [ ] Toasts aparecem
- [ ] Validação funciona
- [ ] Renderização otimizada
- [ ] Cache funciona
- [ ] Error handling funciona
- [ ] Acessibilidade funciona
- [ ] Logging funciona
- [ ] Analytics funciona

### Performance
- [ ] Tempo de carregamento < 2s
- [ ] Renderizações não são excessivas
- [ ] Cache reduz requisições
- [ ] Batch operations funcionam

---

## 🐛 Como Reportar Problemas

Se encontrar algum problema:

1. **Descreva o problema**:
   - O que você estava fazendo?
   - O que aconteceu?
   - O que você esperava?

2. **Capture informações**:
   - Screenshot do erro
   - Mensagens do console (F12)
   - Passos para reproduzir

3. **Informações do ambiente**:
   - Navegador e versão
   - Sistema operacional
   - Modo debug ativado?

---

## ✅ Critérios de Sucesso

Os testes serão considerados bem-sucedidos se:

- ✅ Todas as funcionalidades básicas funcionam
- ✅ Melhorias não quebram funcionalidades existentes
- ✅ Performance não degradou
- ✅ Console não mostra erros críticos
- ✅ Loading states e toasts aparecem corretamente
- ✅ Validação funciona em todos os formulários

---

**Última atualização**: 2025-01-XX

