# Deploy das Regras do Firestore

## ⚠️ IMPORTANTE

As regras do Firestore foram atualizadas para permitir queries de listagem. **Você PRECISA fazer o deploy dessas regras** para que a aplicação funcione.

## 🚀 Como Fazer o Deploy

### Opção 1: Via Firebase CLI (Recomendado)

1. **Instale o Firebase CLI** (se ainda não tiver):
   ```bash
   npm install -g firebase-tools
   ```

2. **Faça login no Firebase**:
   ```bash
   firebase login
   ```

3. **Selecione o projeto**:
   ```bash
   firebase use controlqa-b59fb
   ```

4. **Faça o deploy das regras**:
   ```bash
   firebase deploy --only firestore:rules
   ```

### Opção 2: Via Firebase Console (Web)

1. Acesse: [Firebase Console > Firestore > Rules](https://console.firebase.google.com/project/controlqa-b59fb/firestore/rules)

2. Copie o conteúdo do arquivo `firestore.rules`

3. Cole no editor de regras do Firebase Console

4. Clique em **"Publicar"**

## ✅ Verificação

Após o deploy, verifique se as regras foram aplicadas:

1. Acesse o [Firestore Console](https://console.firebase.google.com/project/controlqa-b59fb/firestore/rules)
2. Verifique se as regras estão corretas
3. Teste a aplicação - os erros de permissão devem desaparecer

## 📝 O que foi alterado

As regras agora permitem:
- ✅ **Listar coleções** (queries) - qualquer usuário autenticado pode listar
- ✅ **Ler documentos específicos** - apenas se for owner ou estiver em sharedWith
- ✅ **Criar/Editar/Excluir** - mantém as mesmas regras de segurança

A filtragem por owner/shared é feita no código da aplicação, não nas regras do Firestore.

