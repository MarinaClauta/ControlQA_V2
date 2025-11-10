# Migração do Firestore para Realtime Database

## ✅ Migração Concluída

A aplicação Control QA foi migrada do Firebase Firestore para o Firebase Realtime Database.

## 📋 O que foi migrado

### 1. **Novo Serviço: RealtimeDatabaseService**
- Criado `js/services/RealtimeDatabaseService.js`
- Mantém interface compatível com `FirestoreService` para facilitar migração
- Todas as operações CRUD foram adaptadas para Realtime Database

### 2. **Serviços Atualizados**
- ✅ `js/main.js` - Agora inicializa `RealtimeDatabaseService` ao invés de `FirestoreService`
- ✅ `js/services/AuthService.js` - Migrado para usar Realtime Database
- ✅ `js/services/SprintService.js` - Já usa `firestoreService` (agora aponta para Realtime Database)
- ✅ `js/services/SharingService.js` - Já usa `firestoreService` (agora aponta para Realtime Database)
- ✅ `js/app.js` - Atualizado para usar Realtime Database
- ✅ `script.js` - Removidos imports diretos do Firestore

### 3. **Configuração**
- ✅ `js/config/firebase.config.prod.js` - Adicionado `databaseURL`
- ✅ `js/config/firebase.config.staging.js` - Adicionado `databaseURL`
- ✅ `js/config/firebase.js` - Inicializado Realtime Database e exportado como `realtimeDb`

## 🔄 Compatibilidade

Para manter compatibilidade com código legado:
- `firestoreService` ainda existe e aponta para `realtimeDatabaseService`
- `window.firebaseConfig.db` agora aponta para `realtimeDb` ao invés de `db` (Firestore)
- Todos os serviços continuam funcionando com a mesma interface

## 📝 Estrutura de Dados

A estrutura de dados no Realtime Database é similar ao Firestore:
- Coleções são representadas como nós no Realtime Database
- Documentos são objetos dentro dos nós
- IDs de documentos são as chaves dos objetos

### Exemplo de estrutura:

**Firestore:**
```
sprints/
  └── sprintId1/
      ├── nome: "Sprint 1"
      ├── tarefas: [...]
      └── ...
```

**Realtime Database:**
```
sprints/
  └── sprintId1/
      ├── nome: "Sprint 1"
      ├── tarefas: {...}
      └── ...
```

## ⚠️ Diferenças Importantes

### 1. **Queries**
- Realtime Database suporta apenas um filtro `where` por query (ao contrário do Firestore que suporta múltiplos)
- Ordenação e limites funcionam de forma similar

### 2. **Arrays vs Objetos**
- Firestore armazena arrays nativamente
- Realtime Database armazena objetos (chave-valor)
- O serviço converte automaticamente entre arrays e objetos quando necessário

### 3. **Timestamps**
- Firestore usa `Timestamp` objects
- Realtime Database usa `serverTimestamp()` ou ISO strings
- O serviço converte automaticamente

### 4. **Subscriptions**
- Firestore: `onSnapshot()` retorna documentos
- Realtime Database: `onValue()` retorna snapshots
- O serviço normaliza os dados para manter compatibilidade

## 🔒 Regras de Segurança

⚠️ **IMPORTANTE**: Configure as regras de segurança do Realtime Database no [Firebase Console](https://console.firebase.google.com/project/controlqa-b59fb/database/controlqa-b59fb-default-rtdb/rules).

Exemplo de regras básicas:

```json
{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null",
    "users": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid"
      }
    },
    "sprints": {
      ".read": "auth != null",
      ".write": "auth != null"
    }
  }
}
```

## 🧪 Testes

Após a migração, é importante testar:
1. ✅ Login e autenticação
2. ✅ Criação de sprints
3. ✅ Criação de tarefas e cenários
4. ✅ Compartilhamento de sprints
5. ✅ Atualizações em tempo real
6. ✅ Exclusão de recursos

## 📚 Arquivos Modificados

- `js/services/RealtimeDatabaseService.js` (novo)
- `js/main.js`
- `js/services/AuthService.js`
- `js/app.js`
- `script.js`
- `js/config/firebase.config.prod.js`
- `js/config/firebase.config.staging.js`
- `js/config/firebase.js`

## 🔄 Próximos Passos

1. Configurar regras de segurança no Firebase Console
2. Testar todas as funcionalidades
3. Migrar dados existentes do Firestore para Realtime Database (se necessário)
4. Considerar remover código legado do Firestore após validação completa

## 📖 Documentação

Consulte `js/config/REALTIME_DATABASE_SETUP.md` para exemplos de uso do Realtime Database.

