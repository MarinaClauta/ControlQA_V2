# 🔍 Diagnóstico: INVALID_LOGIN_CREDENTIALS com Credenciais Corretas

## Situação

Você está recebendo o erro `INVALID_LOGIN_CREDENTIALS` mesmo quando:
- ✅ O usuário está cadastrado corretamente no Firebase
- ✅ O ambiente está sendo detectado corretamente
- ✅ O domínio está autorizado no Firebase

## 🔧 Soluções a Testar

### 1. Habilitar Modo Debug

Execute no Console do Navegador (F12):

```javascript
localStorage.setItem('controlqa_debug', 'true');
location.reload();
```

Agora tente fazer login novamente. O console mostrará informações detalhadas sobre o erro.

### 2. Testar Login Direto

Execute o script de diagnóstico detalhado:

1. Abra o arquivo `docs/script-diagnostico-login-detalhado.js`
2. Cole o conteúdo completo no Console do Navegador
3. Execute: `testarLogin("seu-email@exemplo.com", "sua-senha")`

Isso testará o login diretamente e mostrará informações detalhadas sobre o erro.

### 3. Verificar Caracteres Especiais

O problema pode ser causado por:

- **Espaços invisíveis** no email ou senha
- **Caracteres especiais** na senha que não estão sendo tratados corretamente
- **Case sensitivity** na senha

**Teste:**
```javascript
// No console, teste com email e senha limpos
const email = "seu-email@exemplo.com".trim();
const senha = "sua-senha";

// Verificar se há espaços
console.log('Email tem espaços?', email !== email.trim());
console.log('Senha tem espaços?', senha.includes(' '));
```

### 4. Verificar Formato do Erro

O erro pode estar vindo em um formato diferente. Execute no Console:

```javascript
// Habilitar debug
localStorage.setItem('controlqa_debug', 'true');

// Tentar fazer login e capturar o erro completo
import('./js/services/AuthService.js').then(async (module) => {
    const { authService } = module;
    try {
        await authService.login('seu-email@exemplo.com', 'sua-senha');
    } catch (error) {
        console.log('Erro completo:', error);
        console.log('Erro.error:', error.error);
        console.log('Erro.errors:', error.errors);
        console.log('Erro.code:', error.code);
        console.log('Erro.message:', error.message);
    }
});
```

### 5. Verificar se o Usuário Está Habilitado

No Firebase Console:

1. Acesse: https://console.firebase.google.com/project/controlqastaging/authentication/users
2. Encontre o usuário
3. Verifique se está **habilitado** (Enabled)
4. Se estiver desabilitado, clique em **"Enable"**

### 6. Resetar Senha do Usuário

Às vezes, resetar a senha resolve o problema:

1. No Firebase Console, encontre o usuário
2. Clique nos **3 pontos** → **"Reset password"**
3. Defina uma nova senha
4. Tente fazer login com a nova senha

### 7. Verificar Projeto Firebase Correto

Execute no Console:

```javascript
import('./js/config/firebase.js').then(module => {
    console.log('Projeto Firebase:', module.app.options.projectId);
    console.log('Auth Domain:', module.app.options.authDomain);
    console.log('Ambiente:', module.currentEnvironment);
});
```

Verifique se o projeto está correto:
- **Staging**: `controlqastaging`
- **Produção**: `controlqa-b59fb`

### 8. Limpar Cache e Cookies

1. Abra o DevTools (F12)
2. Vá em **Application** → **Storage**
3. Clique em **"Clear site data"**
4. Recarregue a página
5. Tente fazer login novamente

### 9. Testar em Modo Anônimo

1. Abra uma janela anônima (Ctrl+Shift+N)
2. Acesse o projeto
3. Tente fazer login

Se funcionar em modo anônimo, pode ser um problema de cache ou cookies.

### 10. Verificar Console do Navegador

Procure por erros adicionais no Console que possam estar relacionados:

- Erros de CORS
- Erros de Content Security Policy (CSP)
- Erros de rede
- Avisos do Firebase

---

## 📋 Checklist de Diagnóstico

Execute cada item e anote os resultados:

- [ ] Habilitado modo debug (`localStorage.setItem('controlqa_debug', 'true')`)
- [ ] Executado script de diagnóstico detalhado
- [ ] Verificado se há espaços no email/senha
- [ ] Verificado formato completo do erro no console
- [ ] Verificado se usuário está habilitado no Firebase
- [ ] Resetado senha do usuário
- [ ] Verificado projeto Firebase correto
- [ ] Limpado cache e cookies
- [ ] Testado em modo anônimo
- [ ] Verificado console para erros adicionais

---

## 🆘 Se Nada Funcionar

Capture as seguintes informações:

1. **Screenshot do erro completo** no Console
2. **Resultado do script de diagnóstico** (`testarLogin`)
3. **Informações do Firebase** (projeto, ambiente, auth domain)
4. **Formato completo do erro** (execute o passo 4 acima)

Com essas informações, será possível identificar a causa raiz do problema.

---

## 💡 Dica

O código foi atualizado para:
- Normalizar email e senha (remover espaços)
- Tratar diferentes formatos de erro
- Adicionar logs de debug quando habilitado
- Validar email e senha antes de tentar login

Se o problema persistir após essas melhorias, pode ser necessário verificar:
- Configurações do Firebase Authentication
- Regras de segurança do Firestore
- Configurações de domínio autorizado
- Versão do SDK do Firebase

