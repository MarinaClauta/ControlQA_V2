---
name: Correção de Arquivo Muito Pesado no Firestore
overview: Implementar solução usando Firebase Storage (já configurado) para armazenar evidências de imagem fora do Firestore, armazenando apenas URLs no documento, resolvendo o erro de limite de 1MB do Firestore.
todos:
  - id: criar-storage-service
    content: Criar js/services/StorageService.js com funções de upload para Firebase Storage
    status: pending
  - id: modificar-preparar-evidencia
    content: Modificar prepararEvidenciaArquivo para fazer upload para Firebase Storage em vez de armazenar base64
    status: pending
    dependencies:
      - criar-storage-service
  - id: modificar-salvamento
    content: Modificar salvamento de evidências para armazenar apenas URL no Firestore
    status: pending
    dependencies:
      - modificar-preparar-evidencia
  - id: adicionar-migracao
    content: Adicionar função de migração para evidências existentes (base64 -> Firebase Storage)
    status: pending
    dependencies:
      - criar-storage-service
  - id: adicionar-fallback
    content: Adicionar tratamento de erros e fallback para evidências antigas
    status: pending
    dependencies:
      - modificar-salvamento
  - id: configurar-storage-rules
    content: Configurar regras de segurança do Firebase Storage
    status: pending
    dependencies:
      - criar-storage-service
---

# Correção de Arquivo Muito Pesado no Firestore

## Problema Identificado

O documento do Firestore está excedendo o limite de 1MB (1,048,576 bytes) porque as evidências de imagem são armazenadas como Data URLs (base64) diretamente no documento. O documento atual tem 2,223,482 bytes, mais que o dobro do limite.

## Solução Proposta: Firebase Storage

Usar **Firebase Storage** (já configurado no projeto) para armazenar as imagens, mantendo apenas URLs no Firestore.

### Vantagens

- ✅ Já está configurado no projeto (sem setup adicional)
- ✅ Gratuito até 5GB (plano Spark)
- ✅ Seguro e confiável (Google Cloud)
- ✅ Integração nativa com Firebase
- ✅ CDN global para acesso rápido
- ✅ Regras de segurança configuráveis

## Arquitetura da Solução

```javascript
┌─────────────┐
│   Cliente   │
│  (Browser)  │
└──────┬──────┘
       │
       ├─► Upload imagem ──► Firebase Storage
       │                      └─► Retorna URL pública
       │
       └─► Salva no Firestore
              └─► Apenas URL (não a imagem)
```



## Implementação

### 1. Serviço de Upload para Firebase Storage

Criar `js/services/StorageService.js`:

- Função para fazer upload de imagens para Firebase Storage
- Retorna URL pública da imagem (getDownloadURL)
- Tratamento de erros
- Suporte a múltiplas imagens
- Organização por sprint/tarefa/cenário

### 2. Modificação do Código de Evidências

**Arquivos a modificar:**

- `script.js`: Modificar `prepararEvidenciaArquivo` para fazer upload para Firebase Storage
- `script.js`: Modificar salvamento para armazenar apenas URL no Firestore
- Adicionar migração para evidências existentes (manter compatibilidade)

### 4. Estrutura de Dados

**Antes (atual):**

```javascript
{
  tipo: 'arquivo',
  dados: 'data:image/jpeg;base64,/9j/4AAQ...', // Muito grande!
  nome: 'evidencia.jpg'
}
```

**Depois (novo):**

```javascript
{
  tipo: 'arquivo',
  url: 'https://firebasestorage.googleapis.com/v0/b/controlqastaging.appspot.com/o/evidencias%2Fsprint-123%2Ftarefa-456%2Fcenario-789%2Fevidencia.jpg?alt=media&token=...', // Apenas URL (~200 bytes)
  nome: 'evidencia.jpg',
  storage: 'firebase' // Identifica onde está armazenado
}
```



### 4. Compatibilidade com Evidências Existentes

- Detectar evidências antigas (com `dados` base64)
- Migrar automaticamente ao carregar (upload para Firebase Storage + atualizar no Firestore)
- Manter fallback para exibir evidências antigas enquanto não migram
- Função de migração em lote para documentos existentes

## Arquivos a Criar/Modificar

1. **`js/services/StorageService.js`** (novo): Serviço de upload para Firebase Storage
2. **`script.js`**: Modificar funções de evidências
3. **`storage.rules`** (modificar): Regras de segurança do Firebase Storage
4. **`js/services/EvidenceMigrationService.js`** (novo): Serviço de migração de evidências antigas

## Passos de Implementação

1. Criar serviço `StorageService.js` com funções de upload para Firebase Storage
2. Modificar `prepararEvidenciaArquivo` para usar Firebase Storage
3. Modificar salvamento para armazenar apenas URL no Firestore
4. Adicionar função de migração para evidências existentes
5. Configurar regras de segurança do Firebase Storage
6. Adicionar tratamento de erros e fallbacks
7. Testar upload e download de imagens

## Configuração Necessária

### Firebase Storage já está configurado

O projeto já tem Firebase Storage configurado em `js/config/firebase.js`:

- `getStorage` já importado
- `ref`, `uploadBytes`, `getDownloadURL` já disponíveis
- Storage buckets configurados para staging e produção

### Estrutura de Pastas no Storage

```javascript
evidencias/
  ├── sprint-{sprintId}/
  │   ├── tarefa-{tarefaId}/
  │   │   ├── cenario-{cenarioId}/
  │   │   │   ├── {timestamp}-{nomeArquivo}.jpg
  │   │   │   └── ...
```



### Regras de Segurança (storage.rules)

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Evidências: apenas usuários autenticados podem ler/escrever
    match /evidencias/{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```



## Benefícios

- ✅ Resolve problema de limite de 1MB do Firestore
- ✅ Solução gratuita (5GB no plano Spark)
- ✅ Já está configurado (sem setup adicional)
- ✅ Seguro e confiável (Google Cloud)
- ✅ CDN global para acesso rápido
- ✅ Mantém compatibilidade com dados existentes
- ✅ Melhora performance (documentos menores no Firestore)
- ✅ Escalável (pode aumentar limite pagando se necessário)

## Notas Importantes

- Firebase Storage já está configurado no projeto
- Plano gratuito: 5GB de armazenamento + 1GB/dia de download
- Regras de segurança devem ser configuradas no Firebase Console
- Evidências antigas (base64) serão migradas automaticamente ao serem acessadas