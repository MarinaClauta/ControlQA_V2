# Guia Rápido: Rodar Projeto em Ambiente de Staging

**Data**: 2025-01-XX  
**Status**: ✅ Guia Atualizado

---

## 🚀 Como Rodar em Staging

O projeto detecta automaticamente o ambiente de staging quando rodado em `localhost` ou `127.0.0.1`.

### Método 1: Rodar Localmente (Automático)

O projeto já está configurado para usar staging automaticamente quando rodado localmente:

```bash
# Instalar dependências (se ainda não instalou)
npm install

# Rodar em modo desenvolvimento (staging automático)
npm run dev
```

O projeto será aberto em `http://localhost:5500` e usará automaticamente o ambiente de **STAGING**.

---

### Método 2: Forçar Staging via localStorage

Se você quiser forçar staging mesmo em outro domínio:

1. Abra o Console do Navegador (F12)
2. Execute:
```javascript
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

3. O projeto recarregará usando o ambiente de staging

**Para voltar à detecção automática:**
```javascript
localStorage.removeItem('firebase_env');
location.reload();
```

---

## ✅ Verificar se Está em Staging

### No Console do Navegador

Você verá uma mensagem indicando o ambiente:

```
🔥 Firebase: Ambiente detectado automaticamente: STAGING (localhost)
```

ou

```
🔥 Firebase: Usando ambiente STAGING (override manual)
```

### Via Código

No Console do Navegador:

```javascript
// Verificar ambiente atual
import { currentEnvironment } from './js/config/firebase.js';
console.log('Ambiente atual:', currentEnvironment); // 'staging' ou 'prod'
```

---

## 📋 Checklist de Configuração

### 1. Verificar Configuração de Staging

Edite o arquivo `js/config/firebase.config.staging.js` e verifique se as credenciais estão corretas:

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

### 2. Obter Credenciais do Firebase Staging

1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Selecione o projeto de **STAGING**
3. Vá em **Configurações do Projeto** (ícone de engrenagem)
4. Role até **"Seus apps"** e selecione o app web
5. Copie as credenciais do objeto `firebaseConfig`

### 3. Rodar o Projeto

```bash
# Desenvolvimento (com hot reload)
npm run dev

# Ou produção local
npm start
```

---

## 🔍 Troubleshooting

### Problema: Projeto não detecta staging

**Solução 1**: Verifique se está rodando em localhost:
- ✅ `http://localhost:5500`
- ✅ `http://127.0.0.1:5500`
- ❌ `http://192.168.1.100:5500` (não detecta como staging)

**Solução 2**: Force via localStorage:
```javascript
localStorage.setItem('firebase_env', 'staging');
location.reload();
```

### Problema: Erro de configuração não encontrada

**Erro**: `Configuração de Firebase de staging não encontrada`

**Solução**: Verifique se o arquivo `js/config/firebase.config.staging.js` existe e tem as credenciais corretas.

### Problema: Firebase não conecta

**Solução**: 
1. Verifique se as credenciais estão corretas
2. Verifique se o projeto Firebase de staging existe
3. Verifique se o domínio está autorizado no Firebase Console
4. Verifique o console do navegador para erros específicos

---

## 📝 Scripts Disponíveis

```bash
# Desenvolvimento (staging automático)
npm run dev          # Hot reload, sem cache

# Produção local (staging automático)
npm start            # Build + servidor

# Build apenas
npm run build        # Build CSS para produção
```

---

## 🎯 Resumo

1. ✅ O projeto detecta staging automaticamente em `localhost`
2. ✅ Use `npm run dev` para rodar em desenvolvimento
3. ✅ Verifique o console para confirmar ambiente
4. ✅ Configure `firebase.config.staging.js` com suas credenciais

---

**Última atualização**: 2025-01-XX

