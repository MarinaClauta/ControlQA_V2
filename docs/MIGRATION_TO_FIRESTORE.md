# Migração: Realtime Database → Firestore Database

## 📋 Visão Geral

Este documento descreve o processo de migração dos dados do Firebase Realtime Database para o Firestore Database, devido ao limite de armazenamento ter sido ultrapassado no Realtime Database.

## ⚠️ IMPORTANTE

- **Esta migração é IRREVERSÍVEL** - Faça backup completo antes de iniciar
- Execute primeiro em ambiente de **staging/teste**
- Verifique todos os dados após a migração
- Teste todas as funcionalidades antes de fazer em produção

## 📦 Pré-requisitos

1. ✅ Firestore Database já configurado no Firebase Console
2. ✅ Regras de segurança do Firestore configuradas
3. ✅ Backup completo dos dados do Realtime Database
4. ✅ Ambiente de teste configurado

## 🚀 Passo a Passo da Migração

### 1. Preparação

1. **Faça backup do Realtime Database:**
   ```bash
   # No Firebase Console, vá em Realtime Database > Export
   # Ou use o script de backup (se disponível)
   ```

2. **Verifique as regras do Firestore:**
   - Acesse: [Firebase Console > Firestore > Rules](https://console.firebase.google.com/project/controlqa-b59fb/firestore/rules)
   - Certifique-se de que as regras permitem leitura/escrita para usuários autenticados

3. **Verifique índices necessários:**
   - O Firestore pode precisar de índices compostos para queries complexas
   - Eles serão criados automaticamente quando necessário (com link no erro)

### 2. Executar Script de Migração

#### Opção A: Via Console do Navegador (Recomendado)

1. Abra a aplicação no navegador (ambiente de staging)
2. Faça login como administrador
3. Abra o Console do Desenvolvedor (F12)
4. Execute:

```javascript
// Importa o script de migração
import('./scripts/migrate-to-firestore.js').then(module => {
    module.migrateToFirestore().then(results => {
        console.log('Migração concluída:', results);
    }).catch(error => {
        console.error('Erro na migração:', error);
    });
});
```

#### Opção B: Adicionar ao HTML temporariamente

Adicione temporariamente ao `index.html` (antes do fechamento do `</body>`):

```html
<script type="module">
    import { migrateToFirestore } from './scripts/migrate-to-firestore.js';
    
    // Descomente para executar a migração
    // migrateToFirestore().then(results => {
    //     console.log('Migração concluída:', results);
    // }).catch(error => {
    //     console.error('Erro:', error);
    // });
</script>
```

### 3. Verificar Dados Migrados

1. Acesse o [Firestore Console](https://console.firebase.google.com/project/controlqa-b59fb/firestore/data)
2. Verifique as coleções:
   - `sprints` - Deve conter todas as sprints
   - `users` - Deve conter todos os usuários
   - `logs` - Deve conter todos os logs (se existirem)
3. Verifique alguns documentos aleatórios para garantir que os dados estão corretos

### 4. Atualizar Código da Aplicação

O código já foi atualizado para usar Firestore:

- ✅ `js/main.js` - Agora usa `FirestoreService` ao invés de `RealtimeDatabaseService`
- ✅ `js/services/FirestoreService.js` - Serviço já existe e está funcional
- ✅ Interface compatível mantida para facilitar migração

### 5. Testar Funcionalidades

Teste todas as funcionalidades principais:

- [ ] Login e autenticação
- [ ] Criar/editar/excluir sprints
- [ ] Criar/editar/excluir tarefas
- [ ] Criar/editar/excluir cenários
- [ ] Compartilhamento de sprints
- [ ] Atualizações em tempo real
- [ ] Dashboard e relatórios
- [ ] Exportação de dados

### 6. Deploy em Produção

**APENAS após validar tudo em staging:**

1. Execute a migração em produção (mesmo processo)
2. Verifique os dados migrados
3. Faça deploy do código atualizado
4. Monitore por alguns dias para garantir que tudo está funcionando

## 📊 Estrutura de Dados

### Realtime Database (Antigo)

```
sprints/
  └── sprintId/
      ├── nome: "Sprint 1"
      ├── tarefas: {
      │     tarefaId1: {...},
      │     tarefaId2: {...}
      │   }
      └── ...
```

### Firestore (Novo)

```
sprints/
  └── sprintId/
      ├── nome: "Sprint 1"
      ├── tarefas: [
      │     {...tarefaId1},
      │     {...tarefaId2}
      │   ]
      └── ...
```

**Nota:** O script de migração converte automaticamente objetos em arrays quando necessário (para `tarefas` e `cenarios`).

## 🔄 Rollback (Se Necessário)

Se algo der errado, você pode:

1. **Reverter o código:**
   ```bash
   git revert <commit-hash>
   ```

2. **Os dados no Realtime Database ainda estarão lá** (a migração não apaga nada)

3. **Reverter para Realtime Database:**
   - Atualize `js/main.js` para usar `RealtimeDatabaseService` novamente
   - Faça deploy

## ⚙️ Configurações Necessárias

### Firestore Rules

Certifique-se de que as regras do Firestore estão configuradas corretamente:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Sprints
    match /sprints/{sprintId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
                      (request.resource.data.ownerId == request.auth.uid ||
                       request.resource.data.sharedWith[request.auth.uid] == 'editor');
    }
    
    // Users
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && userId == request.auth.uid;
    }
    
    // Logs
    match /logs/{logId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Índices

O Firestore pode criar índices automaticamente quando necessário. Se aparecer um erro pedindo índice:

1. Clique no link do erro
2. Será redirecionado para criar o índice
3. Aguarde alguns minutos para o índice ser criado

## 📝 Checklist de Migração

- [ ] Backup completo do Realtime Database feito
- [ ] Script de migração testado em staging
- [ ] Dados verificados no Firestore Console
- [ ] Todas as funcionalidades testadas
- [ ] Código atualizado para usar Firestore
- [ ] Regras do Firestore configuradas
- [ ] Migração executada em produção
- [ ] Aplicação funcionando corretamente
- [ ] Monitoramento ativo por alguns dias

## 🆘 Troubleshooting

### Erro: "Permission denied"

- Verifique as regras do Firestore
- Certifique-se de que o usuário está autenticado

### Erro: "Index required"

- Clique no link do erro para criar o índice
- Aguarde alguns minutos

### Dados não aparecem

- Verifique se a migração foi executada completamente
- Verifique o console do navegador para erros
- Verifique as regras do Firestore

### Performance lenta

- Verifique se os índices necessários foram criados
- Considere usar paginação para grandes coleções

## 📚 Referências

- [Firestore Documentation](https://firebase.google.com/docs/firestore)
- [Migrating from Realtime Database](https://firebase.google.com/docs/database/rtdb-vs-firestore)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)

## ✅ Status da Migração

- [x] Script de migração criado
- [x] Código atualizado para usar Firestore
- [ ] Migração executada em staging
- [ ] Dados verificados
- [ ] Testes realizados
- [ ] Migração executada em produção
- [ ] Monitoramento concluído

---

**Última atualização:** 2024

