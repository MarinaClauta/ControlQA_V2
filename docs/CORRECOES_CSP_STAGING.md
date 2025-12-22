# Correções de CSP e Staging - Control QA V2

**Data**: 2025-01-XX  
**Status**: ✅ Correções Aplicadas

---

## 🔧 Problemas Identificados e Corrigidos

### 1. Content Security Policy (CSP) Bloqueando Recursos

**Problema**: O CSP estava bloqueando recursos necessários:
- ❌ Stylesheet do ToastUI Editor (`https://uicdn.toast.com`)
- ❌ Conexões para CDNs (`esm.sh`, `unpkg.com`)
- ❌ Conexões para Firebase Storage (`*.firebasestorage.app`)

**Solução**: Atualizado o CSP no `index.html` para permitir:

```html
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; 
               script-src 'self' 'unsafe-inline' 'unsafe-eval' 
                          https://www.gstatic.com 
                          https://cdn.jsdelivr.net 
                          https://cdnjs.cloudflare.com 
                          https://esm.sh 
                          https://unpkg.com; 
               style-src 'self' 'unsafe-inline' 
                        https://fonts.googleapis.com 
                        https://uicdn.toast.com; 
               font-src 'self' https://fonts.gstatic.com; 
               img-src 'self' data: https: blob:; 
               connect-src 'self' 
                          https://*.firebaseio.com 
                          https://*.googleapis.com 
                          https://*.firebaseapp.com 
                          https://*.firebasestorage.app 
                          https://uicdn.toast.com 
                          https://cdn.jsdelivr.net 
                          https://cdnjs.cloudflare.com 
                          https://esm.sh 
                          https://unpkg.com; 
               frame-src 'self' https://*.firebaseapp.com;">
```

**Domínios Adicionados**:
- ✅ `https://uicdn.toast.com` - ToastUI Editor (styles e connections)
- ✅ `https://esm.sh` - ESM CDN (scripts e connections)
- ✅ `https://unpkg.com` - Unpkg CDN (scripts e connections)
- ✅ `https://*.firebasestorage.app` - Firebase Storage (connections)

---

### 2. Mensagem de Ambiente Staging

**Status**: A mensagem de staging **deve aparecer** no console quando o projeto roda em `localhost` ou `127.0.0.1`.

**Como Verificar**:
1. Abra o Console do Navegador (F12)
2. Procure por: `🔥 Firebase: Ambiente detectado automaticamente: STAGING (127.0.0.1)`

**Se não aparecer**:
- Verifique se está rodando em `localhost` ou `127.0.0.1`
- Verifique se há override no localStorage:
  ```javascript
  localStorage.getItem('firebase_env')
  ```
- Limpe o localStorage se necessário:
  ```javascript
  localStorage.removeItem('firebase_env');
  location.reload();
  ```

---

## ✅ Verificação de Staging

### 1. Verificar Ambiente no Console

Execute no Console do Navegador:

```javascript
// Verificar ambiente atual
import('./js/config/firebase.js').then(module => {
    console.log('Ambiente:', module.currentEnvironment);
});
```

Ou verifique diretamente:

```javascript
// Verificar hostname
console.log('Hostname:', window.location.hostname);

// Verificar override
console.log('Override:', localStorage.getItem('firebase_env'));

// Ambiente esperado para staging
const isStaging = window.location.hostname === 'localhost' || 
                  window.location.hostname === '127.0.0.1' ||
                  localStorage.getItem('firebase_env') === 'staging';
console.log('É staging?', isStaging);
```

### 2. Forçar Staging

Se necessário, force staging:

```javascript
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

---

## 🔍 Troubleshooting

### Erro: "Loading the stylesheet 'https://uicdn.toast.com/...' violates CSP"

**Status**: ✅ **Corrigido**

O CSP foi atualizado para permitir `https://uicdn.toast.com` no `style-src`.

**Solução**: Recarregue a página (Ctrl+F5) para aplicar o novo CSP.

### Erro: "Connecting to '<URL>' violates CSP directive: connect-src"

**Status**: ✅ **Corrigido**

O CSP foi atualizado para permitir conexões com:
- `https://*.firebasestorage.app`
- `https://uicdn.toast.com`
- `https://cdn.jsdelivr.net`
- `https://cdnjs.cloudflare.com`
- `https://esm.sh`
- `https://unpkg.com`

**Solução**: Recarregue a página (Ctrl+F5) para aplicar o novo CSP.

### Mensagem de Staging Não Aparece

**Possíveis Causas**:
1. Cache do navegador
2. Override no localStorage
3. Hostname não é localhost/127.0.0.1

**Solução**:
1. Limpe o cache (Ctrl+Shift+Delete)
2. Limpe o localStorage:
   ```javascript
   localStorage.removeItem('firebase_env');
   location.reload();
   ```
3. Verifique o hostname:
   ```javascript
   console.log(window.location.hostname);
   ```

---

## 📝 Checklist de Verificação

Após as correções, verifique:

- [ ] CSP não bloqueia mais recursos do ToastUI Editor
- [ ] CSP permite conexões com CDNs necessários
- [ ] Mensagem de staging aparece no console (se rodando em localhost)
- [ ] Projeto carrega sem erros de CSP
- [ ] ToastUI Editor carrega corretamente
- [ ] Firebase conecta sem erros de CSP

---

## 🎯 Próximos Passos

1. **Recarregue a página** (Ctrl+F5) para aplicar o novo CSP
2. **Verifique o console** para confirmar que não há mais erros de CSP
3. **Confirme o ambiente** verificando a mensagem de staging no console

---

**Última atualização**: 2025-01-XX  
**Status**: ✅ Correções aplicadas - Recarregue a página para aplicar

