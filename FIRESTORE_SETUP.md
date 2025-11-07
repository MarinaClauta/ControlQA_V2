# Configuração do Firestore Database

Este guia explica como configurar o Firestore Database para o projeto ControlQA.

## 📋 Pré-requisitos

1. Conta no Firebase Console
2. Projeto Firebase criado (ID: `controlqa-b59fb`)
3. Firebase CLI instalado globalmente:
   ```bash
   npm install -g firebase-tools
   ```

## 🔐 Autenticação no Firebase

1. Faça login no Firebase CLI:
   ```bash
   firebase login
   ```

2. Selecione o projeto:
   ```bash
   firebase use controlqa-b59fb
   ```

## 📁 Estrutura de Arquivos

O projeto já possui os seguintes arquivos de configuração:

- `firestore.rules` - Regras de segurança do Firestore
- `firestore.indexes.json` - Índices compostos para otimização de queries
- `firebase.json` - Configuração geral do Firebase

## 🚀 Deploy das Configurações

### 1. Deploy das Regras de Segurança

```bash
firebase deploy --only firestore:rules
```

### 2. Deploy dos Índices

```bash
firebase deploy --only firestore:indexes
```

**Nota:** Os índices podem levar alguns minutos para serem criados. Você pode acompanhar o progresso no [Firebase Console](https://console.firebase.google.com/project/controlqa-b59fb/firestore/indexes).

### 3. Deploy Completo (Regras + Índices)

```bash
firebase deploy --only firestore
```

## 📊 Estrutura das Coleções

O projeto utiliza as seguintes coleções:

### 1. `sprints`
Armazena as sprints do projeto.

**Estrutura:**
```javascript
{
  id: string,
  nome: string,
  descricao: string,
  ownerId: string,
  sharedWith: { [userId: string]: 'viewer' | 'editor' },
  sharedWithIds: string[],
  tarefas: Array<{
    id: string,
    titulo: string,
    cenarios: Array<{
      id: string, // Formato: CT-YYYYMMDD-XXX
      titulo: string,
      funcionalidade: string,
      status: 'Pendente' | 'Aprovado' | 'Falhou',
      // ... outros campos
    }>
  }>,
  criadaEm: string,
  excluida: boolean
}
```

### 2. `users`
Armazena perfis de usuários.

**Estrutura:**
```javascript
{
  id: string,
  email: string,
  nome: string,
  foto: string,
  criadoEm: string
}
```

### 3. `teams`
Armazena times/equipes.

### 4. `documents`
Armazena documentos gerais.

### 5. `tiptap-documents`
Armazena documentos do editor TipTap.

### 6. `tiptap-folders`
Armazena pastas do editor TipTap.

### 7. `bibliotecas`
Armazena bibliotecas de documentos.

### 8. `logs`
Armazena logs de ações (apenas leitura).

## 🔒 Regras de Segurança

As regras implementam um sistema de compartilhamento baseado em:

- **Owner (Proprietário)**: Criador do recurso, tem controle total
- **Editor**: Pode ler e editar o recurso
- **Viewer**: Pode apenas ler o recurso

### Permissões por Coleção

| Coleção | Leitura | Criação | Edição | Exclusão |
|---------|---------|---------|--------|----------|
| `sprints` | Owner ou Shared | Owner | Owner ou Editor | Owner |
| `users` | Autenticado | Próprio perfil | Próprio perfil | Próprio perfil |
| `teams` | Autenticado | Autenticado | Autenticado | Autenticado |
| `documents` | Owner ou Shared | Owner | Owner ou Editor | Owner |
| `tiptap-documents` | Owner ou Shared | Owner | Owner ou Editor | Owner |
| `tiptap-folders` | Owner ou Shared | Owner | Owner ou Editor | Owner |
| `bibliotecas` | Owner ou Shared | Owner | Owner ou Editor | Owner |
| `logs` | Autenticado | Autenticado | ❌ | ❌ |

## 🔍 Índices Compostos

Os seguintes índices foram configurados para otimizar queries:

1. **sprints** - Por `ownerId` e `criadaEm` (descendente)
2. **sprints** - Por `excluida` e `criadaEm` (descendente)
3. **documents** - Por `ownerId` e `criadoEm` (descendente)
4. **tiptap-documents** - Por `ownerId` e `criadoEm` (descendente)
5. **bibliotecas** - Por `ownerId` e `criadoEm` (descendente)
6. **logs** - Por `tipo` e `timestamp` (descendente)

## ⚠️ Importante

### Validação de Dados

As regras validam que:
- `sharedWith` seja um mapa (objeto)
- `sharedWithIds` seja um array
- `sharedWithIds` contenha todas as chaves de `sharedWith`

### Proteção de OwnerId

- O `ownerId` não pode ser alterado por editores
- Apenas o próprio owner pode transferir propriedade

## 🧪 Testando as Regras

Você pode testar as regras usando o Firebase Emulator:

```bash
firebase emulators:start --only firestore
```

## 📝 Atualizando as Regras

1. Edite o arquivo `firestore.rules`
2. Teste localmente (se usar emulador)
3. Faça deploy:
   ```bash
   firebase deploy --only firestore:rules
   ```

## 🔗 Links Úteis

- [Firebase Console](https://console.firebase.google.com/project/controlqa-b59fb)
- [Firestore Rules Documentation](https://firebase.google.com/docs/firestore/security/get-started)
- [Firestore Indexes Documentation](https://firebase.google.com/docs/firestore/query-data/indexing)

## 🆘 Troubleshooting

### Erro: "Missing or insufficient permissions"

Verifique:
1. Se o usuário está autenticado
2. Se o usuário é owner ou está em `sharedWith`
3. Se as regras foram deployadas corretamente

### Erro: "The query requires an index"

1. Acesse o link fornecido no erro
2. Ou faça deploy dos índices:
   ```bash
   firebase deploy --only firestore:indexes
   ```

### Índices não aparecem

Os índices podem levar alguns minutos para serem criados. Verifique no [Firebase Console](https://console.firebase.google.com/project/controlqa-b59fb/firestore/indexes).

