# Solução Rápida: Erro 400 ao Testar Localmente

## 🚀 Solução Rápida (3 Passos)

### 1. Verificar se o Servidor Está Rodando

```bash
# Certifique-se de que o servidor está rodando
npm run dev
```

**Importante**: Acesse via `http://localhost:5500` (NÃO use `file://`)

### 2. Verificar se o CSS Foi Gerado

```bash
# Gere o CSS se ainda não foi gerado
npm run build
```

### 3. Verificar Qual Recurso Está Falhando

1. Abra o DevTools (F12)
2. Vá na aba **Network** (Rede)
3. Recarregue a página (Ctrl+F5)
4. Procure por requisições com status **400** (vermelho)
5. Clique na requisição para ver qual arquivo está falhando

## 🔍 Causas Mais Comuns

### ❌ Causa 1: Abrindo arquivo diretamente (file://)

**Sintoma**: Erro 400 em módulos ES6

**Solução**: Use servidor HTTP:
```bash
npm run dev
# Acesse: http://localhost:5500
```

### ❌ Causa 2: CSS não gerado

**Sintoma**: Erro 400 ao carregar `dist/output.css`

**Solução**:
```bash
npm run build
```

### ❌ Causa 3: Firebase Auth - Credenciais Inválidas

**Sintoma**: Erro 400 ao fazer login

**Solução**: 
- Verifique se está usando credenciais corretas para staging
- Veja: `docs/SOLUCAO_INVALID_LOGIN_CREDENTIALS.md`

### ❌ Causa 4: Domínio não autorizado no Firebase

**Sintoma**: Erro 400 em requisições do Firebase

**Solução**:
1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Selecione o projeto **controlqastaging**
3. Vá em **Authentication** → **Settings** → **Authorized domains**
4. Adicione `127.0.0.1` se não estiver lá

## 🛠️ Diagnóstico Completo

### Opção 1: Página de Diagnóstico (Recomendado - Mais Fácil)

1. Abra o arquivo `docs/diagnostico-400.html` no navegador
2. Clique no botão "Executar Diagnóstico"
3. Revise os resultados automaticamente

**Vantagem**: Não precisa colar código no console!

### Opção 2: Script no Console

1. Abra o Console do Navegador (F12)
2. Digite `allow pasting` e pressione Enter (para permitir colar código)
3. Abra o arquivo `docs/script-diagnostico-400.js`
4. Cole o conteúdo completo no console
5. Pressione Enter

O script mostrará:
- ✅ URL atual e protocolo
- ✅ Ambiente Firebase
- ✅ Recursos carregados
- ✅ Requisições com erro
- ✅ Status do Firebase
- ✅ Checklist de verificação

## 📋 Checklist Rápido

- [ ] Servidor HTTP rodando (`npm run dev`)
- [ ] Acessando via `http://localhost:5500` (não `file://`)
- [ ] CSS gerado (`npm run build`)
- [ ] Aba Network mostra qual recurso está falhando
- [ ] Console mostra mensagem do Firebase sobre ambiente

## 🆘 Ainda Não Funciona?

1. **Capture informações**:
   - Screenshot da aba Network mostrando o erro 400
   - URL completa do recurso que está falhando
   - Mensagem de erro completa do Console

2. **Execute o diagnóstico**:
   - Use o script em `docs/script-diagnostico-400.js`

3. **Verifique documentação relacionada**:
   - `docs/DIAGNOSTICO_ERRO_400.md` - Diagnóstico detalhado
   - `docs/SOLUCAO_INVALID_LOGIN_CREDENTIALS.md` - Se for erro de login
   - `docs/DIAGNOSTICO_LOGIN_LOCALHOST.md` - Se for problema de localhost

---

**Dica**: O erro 400 geralmente indica uma requisição malformada ou credenciais inválidas. Identifique qual recurso está falhando na aba Network para diagnosticar melhor.

