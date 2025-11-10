# Configuração do Firebase Realtime Database

O Firebase Realtime Database foi configurado e está pronto para uso no projeto Control QA.

## ✅ Configuração Completa

O Realtime Database foi adicionado às configurações de ambos os ambientes:
- **Produção**: `js/config/firebase.config.prod.js`
- **Staging**: `js/config/firebase.config.staging.js`

A URL do Realtime Database configurada é:
```
https://controlqa-b59fb-default-rtdb.firebaseio.com
```

## 📦 Importação

O Realtime Database está disponível através do módulo `firebase.js`:

```javascript
import { realtimeDb, databaseRef, set, update, remove, push, onValue, get } from './js/config/firebase.js';
```

## 🔧 Funções Disponíveis

Todas as funções principais do Realtime Database estão exportadas:

- **`realtimeDb`**: Instância do Realtime Database
- **`databaseRef`**: Cria referência a um caminho no banco
- **`set`**: Escreve dados em um caminho
- **`update`**: Atualiza dados em um caminho
- **`remove`**: Remove dados de um caminho
- **`push`**: Adiciona dados a uma lista (gera ID automático)
- **`onValue`**: Escuta mudanças em um caminho
- **`onChildAdded`**: Escuta quando um filho é adicionado
- **`onChildChanged`**: Escuta quando um filho é modificado
- **`onChildRemoved`**: Escuta quando um filho é removido
- **`off`**: Remove listeners
- **`get`**: Lê dados uma vez (sem listener)
- **`query`**: Cria queries com filtros
- **`orderByChild`**, **`orderByKey`**, **`orderByValue`**: Ordenação
- **`limitToFirst`**, **`limitToLast`**: Limites
- **`startAt`**, **`endAt`**, **`equalTo`**: Filtros de range
- **`serverTimestamp`**: Timestamp do servidor
- **`increment`**: Incrementa valores numéricos
- **`runTransaction`**: Executa transações

## 📝 Exemplos de Uso

### Escrever dados

```javascript
import { databaseRef, set, realtimeDb } from './js/config/firebase.js';

// Escrever dados em um caminho
const userRef = databaseRef(realtimeDb, 'users/user123');
await set(userRef, {
    name: 'João Silva',
    email: 'joao@example.com',
    createdAt: Date.now()
});
```

### Ler dados uma vez

```javascript
import { databaseRef, get, realtimeDb } from './js/config/firebase.js';

const userRef = databaseRef(realtimeDb, 'users/user123');
const snapshot = await get(userRef);
if (snapshot.exists()) {
    const userData = snapshot.val();
    console.log('Usuário:', userData);
}
```

### Escutar mudanças em tempo real

```javascript
import { databaseRef, onValue, realtimeDb } from './js/config/firebase.js';

const userRef = databaseRef(realtimeDb, 'users/user123');
const unsubscribe = onValue(userRef, (snapshot) => {
    if (snapshot.exists()) {
        const userData = snapshot.val();
        console.log('Dados atualizados:', userData);
    } else {
        console.log('Usuário não existe');
    }
});

// Para parar de escutar
// unsubscribe();
```

### Adicionar a uma lista (com ID automático)

```javascript
import { databaseRef, push, set, realtimeDb } from './js/config/firebase.js';

const messagesRef = databaseRef(realtimeDb, 'messages');
const newMessageRef = push(messagesRef);
await set(newMessageRef, {
    text: 'Olá!',
    author: 'user123',
    timestamp: Date.now()
});
```

### Atualizar dados

```javascript
import { databaseRef, update, realtimeDb } from './js/config/firebase.js';

const userRef = databaseRef(realtimeDb, 'users/user123');
await update(userRef, {
    name: 'João Silva Atualizado',
    lastUpdated: Date.now()
});
```

### Remover dados

```javascript
import { databaseRef, remove, realtimeDb } from './js/config/firebase.js';

const userRef = databaseRef(realtimeDb, 'users/user123');
await remove(userRef);
```

### Query com filtros

```javascript
import { databaseRef, query, orderByChild, limitToLast, get, realtimeDb } from './js/config/firebase.js';

// Buscar últimas 10 mensagens ordenadas por timestamp
const messagesRef = databaseRef(realtimeDb, 'messages');
const messagesQuery = query(messagesRef, orderByChild('timestamp'), limitToLast(10));
const snapshot = await get(messagesQuery);

snapshot.forEach((childSnapshot) => {
    const message = childSnapshot.val();
    console.log('Mensagem:', message);
});
```

### Escutar novos filhos adicionados

```javascript
import { databaseRef, onChildAdded, realtimeDb } from './js/config/firebase.js';

const messagesRef = databaseRef(realtimeDb, 'messages');
onChildAdded(messagesRef, (snapshot) => {
    const newMessage = snapshot.val();
    console.log('Nova mensagem recebida:', newMessage);
});
```

### Usar timestamp do servidor

```javascript
import { databaseRef, set, serverTimestamp, realtimeDb } from './js/config/firebase.js';

const messageRef = databaseRef(realtimeDb, 'messages/msg123');
await set(messageRef, {
    text: 'Mensagem com timestamp do servidor',
    createdAt: serverTimestamp()
});
```

### Incrementar valores

```javascript
import { databaseRef, update, increment, realtimeDb } from './js/config/firebase.js';

const counterRef = databaseRef(realtimeDb, 'counters/views');
await update(counterRef, {
    total: increment(1)
});
```

## 🔒 Regras de Segurança

⚠️ **IMPORTANTE**: Configure as regras de segurança do Realtime Database no [Firebase Console](https://console.firebase.google.com/project/controlqa-b59fb/database/controlqa-b59fb-default-rtdb/rules).

Exemplo de regras básicas:

```json
{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null"
  }
}
```

## 📚 Documentação Oficial

Para mais informações, consulte a [documentação oficial do Firebase Realtime Database](https://firebase.google.com/docs/database/web/start).

