# Diagnóstico de Login em Staging

## Problema
Não consigo fazer login no ambiente de staging com `dev@local.test` / `dev123456`

## Verificações

### 1. Verificar Ambiente Detectado

Abra o Console do Navegador (F12) e procure pela mensagem:
```
🔥 Firebase: Ambiente detectado automaticamente: STAGING (controlqastaging.web.app)
```

**Se mostrar PROD ao invés de STAGING:**
- A detecção de ambiente não está funcionando corretamente
- Solução: Force staging manualmente no console:
```javascript
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

### 2. Verificar Credenciais do Firebase

No console, execute:
```javascript
import { app, currentEnvironment } from './js/config/firebase.js';
console.log('Ambiente:', currentEnvironment);
console.log('Project ID:', app.options.projectId);
console.log('Auth Domain:', app.options.authDomain);
```

**Deve mostrar:**
- Ambiente: `staging`
- Project ID: `controlqastaging`
- Auth Domain: `controlqastaging.firebaseapp.com`

### 3. Testar Login Diretamente

No console do navegador, execute:
```javascript
import { auth, signInWithEmailAndPassword } from './js/config/firebase.js';

signInWithEmailAndPassword(auth, 'dev@local.test', 'dev123456')
    .then(userCredential => {
        console.log('✅ Login bem-sucedido!', userCredential.user);
    })
    .catch(error => {
        console.error('❌ Erro no login:', error.code, error.message);
    });
```

### 4. Verificar Erro Específico

Se houver erro, verifique o código:
- `auth/invalid-credential` ou `auth/wrong-password` → Senha incorreta
- `auth/user-not-found` → Usuário não existe no projeto correto
- `auth/too-many-requests` → Muitas tentativas, aguarde

### 5. Usar Script de Teste

Abra o arquivo `scripts/test-staging-login.html` no navegador para um teste completo.

## Soluções Comuns

### Solução 1: Forçar Ambiente Staging
```javascript
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

### Solução 2: Limpar Cache e Recarregar
```javascript
localStorage.clear();
sessionStorage.clear();
location.reload();
```

### Solução 3: Verificar se Usuário Existe
Execute o script:
```bash
node scripts/configure-staging-user.js dev@local.test dev123456
```

### Solução 4: Recriar Usuário
1. Delete o usuário no Firebase Console
2. Execute: `node scripts/create-staging-user.js dev@local.test dev123456`

