# Configurar Google Sign-In no Firebase Staging

Este guia explica como configurar o login com Google no projeto Firebase de staging.

## 🔍 Problema

Se você está recebendo o erro "Erro interno. Tente novamente." ao tentar fazer login com Google, é provável que:

1. O domínio não está autorizado no Firebase Console
2. O Google Sign-In não está habilitado no Firebase Authentication
3. O OAuth consent screen não está configurado

## ✅ Solução Passo a Passo

### 1. Habilitar Google Sign-In no Firebase Authentication

1. Acesse o [Firebase Console](https://console.firebase.google.com/)
2. Selecione o projeto **controlqastaging**
3. Vá em **Authentication** → **Sign-in method**
4. Clique em **Google**
5. Ative o toggle **Enable**
6. Configure:
   - **Project support email**: Seu email de suporte
   - **Project public-facing name**: Control QA Staging
7. Clique em **Save**

### 2. Autorizar Domínios

1. Ainda em **Authentication** → **Settings**
2. Role até a seção **Authorized domains**
3. Adicione os seguintes domínios (se não estiverem presentes):
   - `controlqastaging.web.app`
   - `controlqastaging.firebaseapp.com`
   - `localhost` (para desenvolvimento local)
   - `127.0.0.1` (para desenvolvimento local)

### 3. Configurar OAuth Consent Screen (Google Cloud Console)

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/)
2. Selecione o projeto **controlqastaging**
3. Vá em **APIs & Services** → **OAuth consent screen**
4. Configure:
   - **User Type**: External (ou Internal se for organização Google Workspace)
   - **App name**: Control QA Staging
   - **User support email**: Seu email
   - **Developer contact information**: Seu email
5. Clique em **Save and Continue**
6. Em **Scopes**, adicione:
   - `email`
   - `profile`
   - `openid`
7. Clique em **Save and Continue**
8. Em **Test users** (se estiver em modo de teste), adicione emails de teste
9. Clique em **Save and Continue**
10. Revise e clique em **Back to Dashboard**

### 4. Habilitar Google+ API (se necessário)

1. No [Google Cloud Console](https://console.cloud.google.com/)
2. Vá em **APIs & Services** → **Library**
3. Procure por "Google+ API" ou "Identity Toolkit API"
4. Certifique-se de que está **habilitada**

### 5. Verificar Configuração do App Web

1. No Firebase Console, vá em **Project Settings** (ícone de engrenagem)
2. Role até **Your apps**
3. Selecione o app web (ou crie um se não existir)
4. Verifique se as credenciais em `firebase.config.staging.js` estão corretas:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `appId`

## 🧪 Testar

Após configurar:

1. Acesse a aplicação em staging: https://controlqastaging.web.app
2. Tente fazer login com Google
3. Verifique o console do navegador para erros adicionais

## 🔧 Troubleshooting

### Erro: "auth/unauthorized-domain"
- **Solução**: Adicione o domínio em **Authentication** → **Settings** → **Authorized domains**

### Erro: "auth/operation-not-allowed"
- **Solução**: Habilite o Google Sign-In em **Authentication** → **Sign-in method** → **Google**

### Erro: "auth/internal-error"
- **Solução**: Verifique:
  1. Se o OAuth consent screen está configurado
  2. Se as APIs necessárias estão habilitadas
  3. Se o domínio está autorizado

### Erro: "auth/popup-blocked"
- **Solução**: Permita popups no navegador para o domínio

## 📝 Notas

- O OAuth consent screen pode levar alguns minutos para ser processado
- Se estiver em modo de teste, apenas usuários adicionados em "Test users" poderão fazer login
- Para produção, você precisará submeter o app para verificação do Google

## 🔗 Links Úteis

- [Firebase Console - controlqastaging](https://console.firebase.google.com/project/controlqastaging)
- [Google Cloud Console - controlqastaging](https://console.cloud.google.com/home/dashboard?project=controlqastaging)
- [Documentação Firebase Auth](https://firebase.google.com/docs/auth/web/google-signin)

