# Solução: Erro INVALID_LOGIN_CREDENTIALS

**Erro**: `{code: 400, message: "INVALID_LOGIN_CREDENTIALS"}`

---

## 🔍 O que significa este erro?

Este erro indica que as credenciais (email/senha) fornecidas não são válidas para o projeto Firebase que está sendo usado.

---

## ✅ Soluções

### 1. Verificar Ambiente (Staging vs Produção)

O erro mais comum é tentar fazer login com credenciais do ambiente errado.

**Verifique qual ambiente está sendo usado:**

1. Abra o Console do Navegador (F12)
2. Procure pela mensagem:
   ```
   🔥 Firebase: Ambiente detectado automaticamente: STAGING (127.0.0.1)
   ```
   ou
   ```
   🔥 Firebase: Ambiente detectado automaticamente: PROD (...)
   ```

**Se estiver em localhost (127.0.0.1 ou localhost):**
- Você está usando o ambiente de **STAGING**
- Use credenciais de usuários criados no projeto **controlqastaging**

**Se estiver em outro domínio:**
- Você está usando o ambiente de **PRODUÇÃO**
- Use credenciais de usuários criados no projeto **controlqa-b59fb**

---

### 2. Verificar se o Usuário Existe no Projeto Correto

**Para STAGING:**
1. Acesse: https://console.firebase.google.com/project/controlqastaging/authentication/users
2. Verifique se o usuário existe na lista
3. Se não existir, crie um novo usuário ou use a tela de cadastro

**Para PRODUÇÃO:**
1. Acesse: https://console.firebase.google.com/project/controlqa-b59fb/authentication/users
2. Verifique se o usuário existe na lista
3. Se não existir, crie um novo usuário ou use a tela de cadastro

---

### 3. Forçar Ambiente Específico

Se você sabe que o usuário está em um ambiente específico, force o uso desse ambiente:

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

### 4. Verificar Credenciais

Certifique-se de que:
- ✅ O email está correto (sem espaços, formato válido)
- ✅ A senha está correta (case-sensitive)
- ✅ O usuário não foi desabilitado no Firebase Console

---

### 5. Criar Novo Usuário

Se o usuário não existe, crie um novo:

**Opção 1: Via Firebase Console**
1. Acesse Firebase Console → Authentication → Users
2. Clique em "Add user"
3. Digite email e senha
4. Clique em "Add user"

**Opção 2: Via Tela de Cadastro**
1. Use a tela de cadastro da aplicação
2. Crie uma nova conta
3. Faça login com as novas credenciais

---

### 6. Resetar Senha

Se você esqueceu a senha:

1. Use a opção "Esqueci minha senha" na tela de login
2. Ou acesse Firebase Console → Authentication → Users
3. Selecione o usuário
4. Clique em "Reset password"

---

## 🐛 Debug Detalhado

Execute no Console do Navegador para diagnosticar:

```javascript
// 1. Verificar ambiente
console.log('Ambiente:', localStorage.getItem('firebase_env') || 'auto');

// 2. Verificar Firebase
import { auth, currentEnvironment, app } from './js/config/firebase.js';
console.log('Ambiente atual:', currentEnvironment);
console.log('Project ID:', app.options.projectId);
console.log('Auth Domain:', app.options.authDomain);

// 3. Verificar usuários no Firestore (se tiver acesso)
// Isso requer que você esteja logado, então não funciona para diagnóstico de login
```

---

## 📋 Checklist

- [ ] Verifiquei qual ambiente está sendo usado (staging ou prod)
- [ ] Verifiquei se o usuário existe no projeto Firebase correto
- [ ] Verifiquei se as credenciais estão corretas
- [ ] Tentei criar um novo usuário
- [ ] Tentei forçar o ambiente correto via localStorage
- [ ] Verifiquei se o usuário não foi desabilitado

---

## 💡 Dica

**Para desenvolvimento local (localhost):**
- Use sempre o ambiente de **STAGING**
- Crie usuários no projeto **controlqastaging**
- Não use credenciais de produção em localhost

**Para produção:**
- Use o ambiente de **PRODUÇÃO**
- Crie usuários no projeto **controlqa-b59fb**
- Não use credenciais de staging em produção

---

## 🔗 Links Úteis

- **Staging Console**: https://console.firebase.google.com/project/controlqastaging
- **Produção Console**: https://console.firebase.google.com/project/controlqa-b59fb
- **Staging Users**: https://console.firebase.google.com/project/controlqastaging/authentication/users
- **Produção Users**: https://console.firebase.google.com/project/controlqa-b59fb/authentication/users

---

**Última atualização**: 2025-01-XX

