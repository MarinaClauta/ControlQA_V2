# Diagnóstico e Correção: Problemas de Login em Localhost

**Data**: 2025-01-XX  
**Problema**: Não consigo fazer login usando `http://127.0.0.1:5500/index.html`

---

## 🔍 Passo 1: Verificar Ambiente Firebase

Abra o Console do Navegador (F12) e verifique qual ambiente está sendo usado:

```javascript
// Deve aparecer no console:
🔥 Firebase: Ambiente detectado automaticamente: STAGING (127.0.0.1)
```

**Se não aparecer ou aparecer PROD:**
```javascript
// Force staging no console:
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

---

## 🔍 Passo 2: Verificar Erros no Console

Abra o Console do Navegador (F12) e tente fazer login. Procure por:

1. **Erros de domínio não autorizado:**
   ```
   Firebase: Error (auth/unauthorized-domain)
   ```

2. **Erros de rede:**
   ```
   auth/network-request-failed
   ```

3. **Erros de credenciais:**
   ```
   auth/invalid-credential
   auth/user-not-found
   auth/wrong-password
   ```

---

## ✅ Solução 1: Autorizar Domínio no Firebase Console

O problema mais comum é que `127.0.0.1` não está autorizado no Firebase.

### Para Ambiente de STAGING:

1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Selecione o projeto **controlqastaging** (staging)
3. Vá em **Authentication** → **Settings** → **Authorized domains**
4. Clique em **Add domain**
5. Adicione:
   - `127.0.0.1`
   - `localhost`
6. Clique em **Add**

### Para Ambiente de PRODUÇÃO:

1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Selecione o projeto **controlqa-b59fb** (produção)
3. Vá em **Authentication** → **Settings** → **Authorized domains**
4. Clique em **Add domain**
5. Adicione:
   - `127.0.0.1`
   - `localhost`
6. Clique em **Add**

**⚠️ IMPORTANTE:** O Firebase já inclui `localhost` por padrão, mas `127.0.0.1` precisa ser adicionado manualmente.

---

## ✅ Solução 2: Verificar Configuração do Firebase

Verifique se as credenciais estão corretas:

### Arquivo: `js/config/firebase.config.staging.js`

```javascript
export const firebaseConfig = {
    apiKey: "AIzaSyBZjqeEhjdNYjJzTSb5l-Bv-ard4-u-2Ws",
    authDomain: "controlqastaging.firebaseapp.com",
    projectId: "controlqastaging",
    // ... resto das credenciais
};
```

**Verifique:**
- ✅ `authDomain` está correto
- ✅ `projectId` está correto
- ✅ `apiKey` está correto

---

## ✅ Solução 3: Limpar Cache e Recarregar

1. **Limpar localStorage:**
   ```javascript
   localStorage.clear();
   location.reload();
   ```

2. **Limpar cache do navegador:**
   - Pressione `Ctrl + Shift + Delete`
   - Selecione "Cache" e "Cookies"
   - Clique em "Limpar dados"

3. **Recarregar página:**
   - Pressione `Ctrl + F5` (hard refresh)

---

## ✅ Solução 4: Verificar Método de Autenticação

No Firebase Console, verifique se **Email/Password** está habilitado:

1. Acesse **Authentication** → **Sign-in method**
2. Verifique se **Email/Password** está **Enabled**
3. Se não estiver, clique em **Email/Password** e habilite

---

## ✅ Solução 5: Testar com Usuário de Staging

Certifique-se de que o usuário existe no projeto de **STAGING**:

1. Acesse Firebase Console → Projeto **controlqastaging**
2. Vá em **Authentication** → **Users**
3. Verifique se o usuário existe
4. Se não existir, crie um novo usuário manualmente ou use a tela de cadastro

---

## 🔍 Passo 3: Debug Detalhado

Adicione logs temporários para diagnosticar:

### No Console do Navegador:

```javascript
// Verificar ambiente
console.log('Ambiente:', localStorage.getItem('firebase_env') || 'auto');

// Verificar se Firebase está inicializado
import { auth, currentEnvironment } from './js/config/firebase.js';
console.log('Auth:', auth);
console.log('Ambiente atual:', currentEnvironment);

// Tentar login manualmente
import { signInWithEmailAndPassword } from './js/config/firebase.js';
signInWithEmailAndPassword(auth, 'seu-email@exemplo.com', 'sua-senha')
    .then(user => console.log('Login OK:', user))
    .catch(error => console.error('Erro login:', error.code, error.message));
```

---

## 🐛 Erros Comuns e Soluções

### Erro: `auth/unauthorized-domain`

**Causa:** Domínio não autorizado no Firebase Console

**Solução:** Adicione `127.0.0.1` em Authentication → Settings → Authorized domains

---

### Erro: `auth/network-request-failed`

**Causa:** Problema de conexão ou bloqueio por extensão

**Solução:**
1. Verifique sua conexão com internet
2. Desabilite bloqueadores de anúncios (AdBlock, uBlock Origin)
3. Verifique se o Firestore não está sendo bloqueado

---

### Erro: `auth/invalid-credential` ou `auth/user-not-found`

**Causa:** Credenciais incorretas ou usuário não existe no ambiente correto

**Solução:**
1. Verifique se está usando o ambiente correto (staging vs prod)
2. Verifique se o usuário existe no projeto Firebase correto
3. Tente criar um novo usuário

---

### Erro: `auth/too-many-requests`

**Causa:** Muitas tentativas de login falharam

**Solução:** Aguarde alguns minutos antes de tentar novamente

---

## 📋 Checklist Rápido

- [ ] Console mostra ambiente STAGING
- [ ] `127.0.0.1` está autorizado no Firebase Console (staging)
- [ ] `localhost` está autorizado no Firebase Console (staging)
- [ ] Email/Password está habilitado em Sign-in method
- [ ] Usuário existe no projeto de staging
- [ ] Credenciais em `firebase.config.staging.js` estão corretas
- [ ] Cache do navegador foi limpo
- [ ] Sem erros no console do navegador

---

## 🚀 Teste Rápido

Execute no Console do Navegador após carregar a página:

```javascript
// 1. Verificar ambiente
console.log('Ambiente:', localStorage.getItem('firebase_env') || 'auto (staging)');

// 2. Verificar Firebase
import { auth, currentEnvironment } from './js/config/firebase.js';
console.log('Firebase Auth:', auth ? 'OK' : 'ERRO');
console.log('Ambiente:', currentEnvironment);

// 3. Tentar login (substitua email/senha)
import { signInWithEmailAndPassword } from './js/config/firebase.js';
signInWithEmailAndPassword(auth, 'teste@exemplo.com', 'senha123')
    .then(() => console.log('✅ Login funcionou!'))
    .catch(err => console.error('❌ Erro:', err.code, err.message));
```

---

## 📞 Se Nada Funcionar

1. Verifique se o servidor está rodando corretamente
2. Tente usar `http://localhost:5500` em vez de `127.0.0.1`
3. Verifique se não há extensões do navegador bloqueando
4. Tente em modo anônimo/privado
5. Verifique se o projeto Firebase de staging está ativo

---

**Última atualização**: 2025-01-XX

