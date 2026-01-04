# Configuração: Auto-Login em Ambiente Local

## 🚀 Funcionalidade

Quando você testar o projeto localmente (localhost ou 127.0.0.1), o sistema tentará fazer login automaticamente com credenciais de desenvolvimento, evitando a necessidade de passar pela tela de login.

## ⚙️ Como Funciona

1. **Detecção Automática**: O sistema detecta automaticamente se está rodando em localhost
2. **Auto-Login**: Tenta fazer login com credenciais de desenvolvimento
3. **Bypass da Tela de Login**: Se o login for bem-sucedido, a tela de login não é exibida

## 📋 Pré-requisitos

### 1. Criar Usuário de Teste no Firebase

Você precisa criar um usuário de teste no Firebase Staging com as seguintes credenciais:

- **Email**: `dev@local.test`
- **Senha**: `dev123456`

**Como criar:**

1. Acesse: https://console.firebase.google.com/project/controlqastaging/authentication/users
2. Clique em **"Add user"**
3. Digite:
   - Email: `dev@local.test`
   - Senha: `dev123456`
4. Clique em **"Add user"**

### 2. Personalizar Credenciais (Opcional)

Se você quiser usar credenciais diferentes, edite o arquivo `js/config/local-dev.js`:

```javascript
export const LOCAL_DEV_CREDENTIALS = {
    email: 'seu-email@exemplo.com',
    password: 'sua-senha'
};
```

**Importante**: Certifique-se de que o usuário existe no Firebase Staging!

## 🎛️ Controles

### Desabilitar Auto-Login

Se você quiser desabilitar o auto-login temporariamente:

```javascript
localStorage.setItem('local_dev_auto_login_disabled', 'true');
location.reload();
```

### Reabilitar Auto-Login

Para reabilitar o auto-login:

```javascript
localStorage.removeItem('local_dev_auto_login_disabled');
location.reload();
```

## 🔍 Verificação

### Verificar se Auto-Login Está Funcionando

1. Abra o Console do Navegador (F12)
2. Recarregue a página
3. Você deve ver:
   ```
   🔧 [DEV] Tentando auto-login...
   ✅ [DEV] Auto-login bem-sucedido!
   ```

### Se Auto-Login Falhar

Se o auto-login falhar, você verá:

```
⚠️ [DEV] Auto-login falhou: [mensagem de erro]
💡 [DEV] Certifique-se de que o usuário existe no Firebase Staging:
   Email: dev@local.test
   Senha: dev123456
```

**Soluções:**

1. Verifique se o usuário existe no Firebase Staging
2. Verifique se as credenciais estão corretas
3. Verifique se está usando o ambiente correto (staging)
4. Se necessário, crie o usuário novamente

## 📝 Notas Importantes

- **Apenas em Localhost**: O auto-login só funciona em `localhost`, `127.0.0.1` ou `0.0.0.0`
- **Apenas Staging**: O auto-login usa o ambiente de staging
- **Segurança**: Esta funcionalidade é apenas para desenvolvimento local. Não funciona em produção
- **Fallback**: Se o auto-login falhar, a tela de login será exibida normalmente

## 🆘 Troubleshooting

### Problema: Auto-login não está funcionando

**Verificações:**

1. ✅ Está em localhost? (`http://localhost:5500` ou `http://127.0.0.1:5500`)
2. ✅ Auto-login não está desabilitado? (`localStorage.getItem('local_dev_auto_login_disabled')`)
3. ✅ Usuário existe no Firebase Staging?
4. ✅ Credenciais estão corretas?
5. ✅ Console mostra algum erro?

### Problema: Tela de login ainda aparece

**Possíveis causas:**

1. Auto-login falhou (verifique o console)
2. Usuário não existe no Firebase
3. Credenciais incorretas
4. Auto-login está desabilitado

**Solução:**

1. Verifique o console para mensagens de erro
2. Crie o usuário no Firebase se necessário
3. Verifique as credenciais em `js/config/local-dev.js`
4. Reabilite o auto-login se estiver desabilitado

---

**Última atualização**: 2025-01-XX

