# 🔧 Resolver: INVALID_LOGIN_CREDENTIALS (Erro 400)

## ⚡ Solução Rápida (3 Passos)

### Passo 1: Verificar Ambiente Firebase

1. **Abra o Console do Navegador** (F12)
2. **Procure pela mensagem**:
   ```
   🔥 Firebase: Ambiente detectado automaticamente: STAGING (localhost)
   ```
   ou
   ```
   🔥 Firebase: Ambiente detectado automaticamente: PROD (...)
   ```

3. **Anote qual ambiente está sendo usado**

### Passo 2: Verificar/Criar Usuário no Firebase

**Se estiver em STAGING (localhost):**

1. Acesse: https://console.firebase.google.com/project/controlqastaging/authentication/users
2. Verifique se o usuário existe
3. Se não existir, **crie um novo usuário**:
   - Clique em **"Add user"**
   - Digite o **email** e **senha**
   - Clique em **"Add user"**

**Se estiver em PRODUÇÃO:**

1. Acesse: https://console.firebase.google.com/project/controlqa-b59fb/authentication/users
2. Verifique se o usuário existe
3. Se não existir, **crie um novo usuário** (mesmo processo acima)

### Passo 3: Fazer Login

Use as credenciais do usuário criado no **projeto Firebase correto**:
- **Staging** → Use usuário do projeto `controlqastaging`
- **Produção** → Use usuário do projeto `controlqa-b59fb`

---

## 🔍 Diagnóstico Detalhado

### Verificar Ambiente Atual

Execute no Console do Navegador (F12):

```javascript
// 1. Verificar ambiente configurado
console.log('Ambiente configurado:', localStorage.getItem('firebase_env') || 'auto-detectado');

// 2. Verificar ambiente detectado
const hostname = window.location.hostname;
const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
console.log('Ambiente detectado:', isLocalhost ? 'STAGING' : 'PRODUÇÃO');
console.log('Hostname:', hostname);

// 3. Verificar projeto Firebase atual
import('./js/config/firebase.js').then(module => {
    console.log('Projeto Firebase:', module.app.options.projectId);
    console.log('Auth Domain:', module.app.options.authDomain);
});
```

### Forçar Ambiente Específico

Se você sabe que o usuário está em um ambiente específico:

**Forçar STAGING:**
```javascript
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

**Forçar PRODUÇÃO:**
```javascript
localStorage.setItem('firebase_env', 'prod');
location.reload();
```

---

## ✅ Checklist de Verificação

- [ ] Verifiquei qual ambiente está sendo usado (staging ou produção)
- [ ] Verifiquei se o usuário existe no projeto Firebase correto
- [ ] Criei um novo usuário se necessário
- [ ] Usei as credenciais corretas (email e senha)
- [ ] Verifiquei se o email está correto (sem espaços)
- [ ] Verifiquei se a senha está correta (case-sensitive)
- [ ] Tentei forçar o ambiente correto via localStorage

---

## 🆘 Problemas Comuns

### Problema 1: "Estou em localhost mas usando credenciais de produção"

**Solução:**
- Em localhost, você está automaticamente em **STAGING**
- Use credenciais de usuários criados no projeto **controlqastaging**
- Ou force staging: `localStorage.setItem('firebase_env', 'staging'); location.reload();`

### Problema 2: "O usuário não existe"

**Solução:**
1. Acesse o Firebase Console do ambiente correto
2. Vá em **Authentication** → **Users**
3. Clique em **"Add user"**
4. Digite email e senha
5. Clique em **"Add user"**
6. Tente fazer login novamente

### Problema 3: "Esqueci a senha"

**Solução:**
1. Acesse o Firebase Console
2. Vá em **Authentication** → **Users**
3. Encontre o usuário
4. Clique nos **3 pontos** → **"Reset password"**
5. Ou use a opção "Esqueci minha senha" na tela de login

### Problema 4: "O usuário foi desabilitado"

**Solução:**
1. Acesse o Firebase Console
2. Vá em **Authentication** → **Users**
3. Encontre o usuário
4. Verifique se está **habilitado** (Enabled)
5. Se estiver desabilitado, clique em **"Enable"**

---

## 📋 Links Úteis

- **Staging Console**: https://console.firebase.google.com/project/controlqastaging
- **Produção Console**: https://console.firebase.google.com/project/controlqa-b59fb
- **Staging Users**: https://console.firebase.google.com/project/controlqastaging/authentication/users
- **Produção Users**: https://console.firebase.google.com/project/controlqa-b59fb/authentication/users

---

## 💡 Dica Importante

**Para desenvolvimento local (localhost/127.0.0.1):**
- ✅ Use sempre o ambiente de **STAGING**
- ✅ Crie usuários no projeto **controlqastaging**
- ❌ Não use credenciais de produção em localhost

**Para produção:**
- ✅ Use o ambiente de **PRODUÇÃO**
- ✅ Crie usuários no projeto **controlqa-b59fb**
- ❌ Não use credenciais de staging em produção

---

**Última atualização**: 2025-01-XX

