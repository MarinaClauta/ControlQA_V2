# Configuração: Deploy Automático para ControlQAStaging

## 📋 Resumo

Este documento descreve a configuração para que o projeto Firebase **ControlQAStaging** receba deploy automático **apenas** da branch `staging`.

## 🔧 Configuração Implementada

### Workflow GitHub Actions

Foi criado o workflow `.github/workflows/deploy-staging.yml` que:

- ✅ Executa **apenas** quando há push na branch `staging`
- ✅ Ignora mudanças em arquivos de documentação, testes e configurações
- ✅ Faz build do CSS antes do deploy
- ✅ Faz deploy apenas para o projeto `controlqastaging`
- ✅ Pode ser executado manualmente via `workflow_dispatch`

## 🔐 Configuração Necessária no GitHub

### 1. Criar Secret: FIREBASE_TOKEN

Para que o workflow funcione, você precisa configurar um secret no GitHub:

1. Acesse: https://github.com/MarinaClauta/ControlQA_V2/settings/secrets/actions
2. Clique em **"New repository secret"**
3. Nome: `FIREBASE_TOKEN`
4. Valor: Token do Firebase (obtido via `firebase login:ci`)

### 2. Obter Token do Firebase

Execute no terminal local:

```bash
firebase login:ci
```

Isso gerará um token que você deve copiar e adicionar como secret no GitHub.

## 📝 Como Funciona

### Deploy Automático

1. **Push na branch `staging`** → Workflow é acionado automaticamente
2. **Build do CSS** → Executa `npm run build`
3. **Deploy para ControlQAStaging** → Faz deploy apenas do hosting
4. **Notificação** → Mostra URL e status do deploy

### Deploy Manual

Você também pode executar o workflow manualmente:

1. Acesse: https://github.com/MarinaClauta/ControlQA_V2/actions
2. Selecione **"Deploy to Firebase Staging"**
3. Clique em **"Run workflow"**
4. Selecione a branch `staging`
5. Clique em **"Run workflow"**

## ⚠️ Importante

- **Apenas a branch `staging`** fará deploy automático para ControlQAStaging
- **Branch `main`** não fará deploy automático (pode ser configurado separadamente para produção)
- O workflow ignora mudanças em:
  - Arquivos `.md` (documentação)
  - Arquivos de teste
  - Arquivos `.cursor/` (configurações do editor)
  - Arquivos `.github/` (workflows)

## 🔍 Verificar Status

Após um push na branch `staging`, você pode verificar:

1. **GitHub Actions**: https://github.com/MarinaClauta/ControlQA_V2/actions
2. **Firebase Console**: https://console.firebase.google.com/project/controlqastaging/hosting
3. **URL da Aplicação**: https://controlqastaging.web.app

## 🐛 Troubleshooting

### Workflow não executa

**Problema**: Workflow não é acionado após push na branch `staging`

**Soluções**:
1. Verifique se o arquivo `.github/workflows/deploy-staging.yml` existe
2. Verifique se o push foi feito na branch `staging` (não `main`)
3. Verifique se as mudanças não foram ignoradas pelo `paths-ignore`

### Erro de autenticação

**Problema**: `Error: Failed to authenticate`

**Soluções**:
1. Verifique se o secret `FIREBASE_TOKEN` está configurado no GitHub
2. Gere um novo token: `firebase login:ci`
3. Atualize o secret no GitHub com o novo token

### Erro de projeto não encontrado

**Problema**: `Error: Project controlqastaging not found`

**Soluções**:
1. Verifique se você tem acesso ao projeto `controlqastaging`
2. Execute localmente: `firebase projects:list`
3. Verifique se o projeto aparece na lista

## 📊 Estrutura do Workflow

```yaml
on:
  push:
    branches:
      - staging  # ← Apenas branch staging
    paths-ignore:  # ← Ignora arquivos não relevantes
      - '**.md'
      - 'docs/**'
      - 'tests/**'
      # ...

jobs:
  deploy-staging:
    steps:
      - Checkout código
      - Configurar Node.js
      - Instalar dependências
      - Build CSS
      - Autenticar Firebase
      - Deploy para ControlQAStaging
```

## ✅ Checklist de Configuração

- [x] Workflow criado (`.github/workflows/deploy-staging.yml`)
- [ ] Secret `FIREBASE_TOKEN` configurado no GitHub
- [ ] Teste de deploy automático realizado
- [ ] Verificação de que apenas `staging` faz deploy

## 🎯 Resultado Esperado

Após configurar o secret `FIREBASE_TOKEN`:

1. ✅ Push na branch `staging` → Deploy automático para ControlQAStaging
2. ✅ Push na branch `main` → **NÃO** faz deploy (pode ser configurado separadamente)
3. ✅ Deploy manual disponível via GitHub Actions UI

---

**Última atualização**: 2025-01-XX

