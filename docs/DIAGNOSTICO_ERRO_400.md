# Diagnóstico: Erro 400 ao Carregar index.html

## 🔍 Passo 1: Identificar o Recurso que Está Falhando

1. **Abra o DevTools** (F12)
2. **Vá na aba Network** (Rede)
3. **Recarregue a página** (Ctrl+F5 ou F5)
4. **Procure por requisições com status 400** (vermelho)
5. **Clique na requisição** para ver detalhes:
   - **URL**: Qual arquivo/endpoint está falhando?
   - **Request Headers**: Quais headers estão sendo enviados?
   - **Response**: Qual é a mensagem de erro?

## 🔍 Passo 2: Verificar Console do Navegador

Abra o Console (F12 → Console) e procure por:
- Erros em vermelho
- Avisos em amarelo
- Mensagens do Firebase

## ✅ Possíveis Causas e Soluções

### Causa 1: Firebase Auth - INVALID_LOGIN_CREDENTIALS

**Sintoma**: Erro 400 ao tentar fazer login

**Solução**: 
- Verifique se está usando credenciais corretas para o ambiente (staging ou produção)
- Veja: `docs/SOLUCAO_INVALID_LOGIN_CREDENTIALS.md`

### Causa 2: Módulo ES6 Não Carregando

**Sintoma**: Erro 400 em arquivos `.js` na aba Network

**Solução**:
1. Verifique se está usando servidor HTTP (não `file://`)
2. Execute: `npm run build` para gerar CSS
3. Execute: `npm start` ou `npm run dev`
4. Acesse via `http://localhost:5500` (não `file://`)

### Causa 3: Firebase Config Incorreta

**Sintoma**: Erro 400 ao inicializar Firebase

**Solução**:
1. Verifique `js/config/firebase.config.staging.js`
2. Verifique `js/config/firebase.config.prod.js`
3. Verifique se o ambiente está correto (localhost = staging)

### Causa 4: CORS ou Domínio Não Autorizado

**Sintoma**: Erro 400 em requisições para Firebase

**Solução**:
1. Verifique se `localhost` e `127.0.0.1` estão autorizados no Firebase Console
2. Veja: `docs/DIAGNOSTICO_LOGIN_LOCALHOST.md`

### Causa 5: CSS Não Gerado

**Sintoma**: Erro 400 ao carregar `dist/output.css`

**Solução**:
```bash
npm run build
```

## 🛠️ Script de Diagnóstico Rápido

### Opção 1: Script Completo (Recomendado)

Abra o arquivo `docs/script-diagnostico-400.js` e cole o conteúdo completo no Console do Navegador (F12).

### Opção 2: Diagnóstico Manual

Execute no Console do Navegador (F12):

```javascript
// Diagnóstico completo
console.log('=== DIAGNÓSTICO ERRO 400 ===');
console.log('1. URL atual:', window.location.href);
console.log('2. Ambiente Firebase:', localStorage.getItem('firebase_env') || 'auto-detectado');
console.log('3. CSS carregado:', document.querySelector('link[href*="output.css"]') ? 'SIM' : 'NÃO');
console.log('4. Módulos ES6:', typeof window.Module !== 'undefined' ? 'SIM' : 'NÃO');

// Verificar requisições falhadas
const networkErrors = performance.getEntriesByType('resource')
    .filter(r => r.responseStatus >= 400);
console.log('5. Recursos com erro:', networkErrors.map(r => ({
    url: r.name,
    status: r.responseStatus
})));

// Verificar Firebase
if (window.firebase) {
    console.log('6. Firebase inicializado: SIM');
} else {
    console.log('6. Firebase inicializado: NÃO');
}
```

## 📋 Checklist de Verificação

- [ ] Servidor HTTP rodando (não `file://`)
- [ ] CSS gerado (`dist/output.css` existe)
- [ ] Ambiente Firebase correto (staging para localhost)
- [ ] Domínios autorizados no Firebase Console
- [ ] Credenciais corretas no arquivo de config
- [ ] Console do navegador sem erros críticos
- [ ] Aba Network mostra qual recurso está falhando

## 🆘 Se o Problema Persistir

1. **Capture informações**:
   - Screenshot da aba Network mostrando o erro 400
   - Screenshot do Console com erros
   - URL completa do recurso que está falhando

2. **Execute o script de diagnóstico** acima no console

3. **Verifique os logs**:
   - Mensagens do Firebase no console
   - Erros de JavaScript
   - Avisos de CORS

---

**Dica**: O erro 400 geralmente indica uma requisição malformada ou credenciais inválidas. Identifique qual recurso está falhando na aba Network para diagnosticar melhor.

