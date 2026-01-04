# 🚀 Guia Rápido: Fazer Login em Staging

## ⚡ Passos Rápidos (2 minutos)

### 1. Verificar Ambiente

Abra o Console do Navegador (F12) e procure:
```
🔥 Firebase: Ambiente detectado automaticamente: STAGING (localhost)
```

Se não aparecer, force staging:
```javascript
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

### 2. Criar Usuário de Teste

1. Acesse: https://console.firebase.google.com/project/controlqastaging/authentication/users
2. Clique em **"Add user"**
3. Digite:
   - **Email**: `teste@exemplo.com` (ou qualquer email válido)
   - **Senha**: `senha123` (mínimo 6 caracteres)
4. Clique em **"Add user"**

### 3. Fazer Login

Use as credenciais criadas no passo 2.

---

## ✅ Pronto!

Agora você pode fazer login e testar o sistema.

---

## 🆘 Problemas?

### Erro: "INVALID_LOGIN_CREDENTIALS"

**Causa**: Usuário não existe ou está no ambiente errado.

**Solução**:
1. Verifique se está em **STAGING** (localhost)
2. Verifique se o usuário existe em: https://console.firebase.google.com/project/controlqastaging/authentication/users
3. Crie um novo usuário se necessário

### Erro: "Domínio não autorizado"

**Solução**:
1. Acesse: https://console.firebase.google.com/project/controlqastaging/authentication/settings
2. Vá em **"Authorized domains"**
3. Adicione `127.0.0.1` se não estiver lá

---

## 📋 Links Úteis

- **Staging Console**: https://console.firebase.google.com/project/controlqastaging
- **Staging Users**: https://console.firebase.google.com/project/controlqastaging/authentication/users

---

**Dica**: Sempre use staging para desenvolvimento local!

