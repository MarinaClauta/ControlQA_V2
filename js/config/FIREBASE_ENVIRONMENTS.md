# Configuração de Ambientes Firebase

Este projeto suporta dois ambientes separados do Firebase: **Staging (Teste)** e **Produção**.

## 📁 Estrutura de Arquivos

```
js/config/
├── firebase.js                    # Arquivo principal (detecta ambiente automaticamente)
├── firebase.config.staging.js     # Configuração de STAGING
└── firebase.config.prod.js        # Configuração de PRODUÇÃO
```

## 🔄 Detecção Automática de Ambiente

O arquivo `firebase.js` detecta automaticamente o ambiente baseado no hostname:

- **localhost** ou **127.0.0.1** → **STAGING**
- Qualquer outro domínio → **PRODUÇÃO**

### Exemplos:

- `http://localhost:8080` → STAGING
- `http://127.0.0.1:5500` → STAGING
- `https://meusite.com` → PRODUÇÃO
- `https://app.meusite.com` → PRODUÇÃO

## 🔧 Configuração Inicial

### 1. Configurar Ambiente de Staging

Edite o arquivo `js/config/firebase.config.staging.js` e substitua as credenciais:

```javascript
export const firebaseConfig = {
    apiKey: "SUA_API_KEY_STAGING",
    authDomain: "seu-projeto-staging.firebaseapp.com",
    projectId: "seu-projeto-staging",
    storageBucket: "seu-projeto-staging.firebasestorage.app",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:abcdef1234567890",
    measurementId: "G-XXXXXXXXXX"
};
```

### 2. Configurar Ambiente de Produção

Edite o arquivo `js/config/firebase.config.prod.js` e substitua as credenciais:

```javascript
export const firebaseConfig = {
    apiKey: "SUA_API_KEY_PROD",
    authDomain: "seu-projeto-prod.firebaseapp.com",
    projectId: "seu-projeto-prod",
    storageBucket: "seu-projeto-prod.firebasestorage.app",
    messagingSenderId: "987654321098",
    appId: "1:987654321098:web:fedcba0987654321",
    measurementId: "G-YYYYYYYYYY"
};
```

### 3. Obter Credenciais do Firebase

1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Selecione ou crie um projeto
3. Vá em **Configurações do Projeto** (ícone de engrenagem)
4. Role até **"Seus apps"** e selecione o app web
5. Copie as credenciais do objeto `firebaseConfig`

## 🎯 Alternar Ambiente Manualmente

### Método 1: Via Console do Navegador (Temporário)

Abra o Console do Navegador (F12) e execute:

**Para usar STAGING:**
```javascript
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

**Para usar PRODUÇÃO:**
```javascript
localStorage.setItem('firebase_env', 'prod');
location.reload();
```

**Para remover override e voltar à detecção automática:**
```javascript
localStorage.removeItem('firebase_env');
location.reload();
```

### Método 2: Via URL (Permanente)

Você pode modificar o código em `firebase.js` para aceitar parâmetros de URL:

```javascript
// Exemplo: http://localhost:8080?env=prod
const urlParams = new URLSearchParams(window.location.search);
const envParam = urlParams.get('env');
if (envParam === 'staging' || envParam === 'prod') {
    localStorage.setItem('firebase_env', envParam);
}
```

## 📦 Exportações

O arquivo `firebase.js` exporta:

- `app` - Instância do Firebase App
- `db` - Instância do Firestore
- `auth` - Instância do Firebase Auth
- `storage` - Instância do Firebase Storage
- `currentEnvironment` - Ambiente atual ('staging' ou 'prod')

## 🔍 Verificar Ambiente Atual

No Console do Navegador, você verá uma mensagem indicando qual ambiente está sendo usado:

```
🔥 Firebase: Ambiente detectado automaticamente: STAGING (localhost)
```

ou

```
🔥 Firebase: Usando ambiente PROD (override manual)
```

## ⚠️ Importante

1. **Nunca commite credenciais reais** em repositórios públicos
2. Use variáveis de ambiente ou sistemas de gerenciamento de secrets em produção
3. Considere adicionar `firebase.config.prod.js` ao `.gitignore` se contiver credenciais sensíveis
4. O ambiente de staging é usado automaticamente em localhost para desenvolvimento seguro

## 🐛 Troubleshooting

### Erro: "Configuração de PRODUÇÃO não foi preenchida"

**Causa:** O arquivo `firebase.config.prod.js` ainda contém valores placeholder.

**Solução:** Edite `firebase.config.prod.js` e substitua as credenciais pelas reais do seu projeto de produção.

### Ambiente não está alternando

**Causa:** Cache do navegador ou localStorage com valor antigo.

**Solução:**
1. Limpe o localStorage: `localStorage.removeItem('firebase_env')`
2. Limpe o cache do navegador (Ctrl+Shift+Delete)
3. Recarregue a página (Ctrl+F5)

### Erro de domínio não autorizado

**Causa:** O domínio atual não está configurado no Firebase Console.

**Solução:**
1. Acesse Firebase Console
2. Vá em Authentication → Settings → Authorized domains
3. Adicione o domínio atual (localhost, 127.0.0.1, ou seu domínio de produção)

