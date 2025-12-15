# Estrutura de Módulos - Control QA V2

## 📋 Visão Geral

Este diretório contém os módulos refatorados do projeto, extraídos do arquivo monolítico `script.js` (15.015 linhas) para melhor organização, manutenibilidade e performance.

## 🗂️ Estrutura de Diretórios

```
js/modules/
├── auth/           # Autenticação (login, signup, password-reset)
├── sprints/        # Gerenciamento de sprints (list, crud, sharing)
├── tasks/          # Gerenciamento de tarefas (list, crud, kanban)
├── scenarios/      # Gerenciamento de cenários (list, crud, editor, export)
├── dashboard/      # Dashboard (render, metrics, charts)
├── documents/      # Biblioteca de documentos (library, editor, export)
├── ui/             # Componentes de UI (modals, notifications, views, sidebar)
├── export/         # Exportação (cenários, documentos)
├── sync/           # Sincronização com Firestore (sprints, etc.)
└── utils/          # Utilitários de renderização e formatação
```

## 📦 Módulos Criados

### ✅ UI Module (`ui/`)
- **views.js**: Gerenciamento de views da aplicação
- **index.js**: Exportações do módulo

### ✅ Módulos Completos
- ✅ UI Module (`ui/`)
- ✅ Auth Module (`auth/`)
- ✅ Sprints Module (`sprints/`)
- ✅ Tasks Module (`tasks/`)
- ✅ Scenarios Module (`scenarios/`)
- ✅ Dashboard Module (`dashboard/`)
- ✅ Export Module (`export/`)
- ✅ Sync Module (`sync/`)

### 🚧 Em Desenvolvimento
- Documents Module (`documents/`)

## 🔄 Estratégia de Refatoração

### Fase 1: Extração de Módulos (Atual)
1. Criar estrutura de diretórios
2. Extrair funções relacionadas em módulos
3. Manter compatibilidade com código existente via `window.*`
4. Criar arquivos `index.js` para exportações

### Fase 2: Integração
1. Atualizar `script.js` para importar módulos
2. Remover código duplicado
3. Manter funcionalidade 100% compatível

### Fase 3: Otimização
1. Code splitting
2. Lazy loading
3. Tree shaking
4. Minificação

## 📝 Convenções

### Nomenclatura
- Arquivos: `kebab-case.js` (ex: `sprint-list.js`)
- Funções: `camelCase` (ex: `renderizarSprints`)
- Classes: `PascalCase` (ex: `SprintManager`)

### Exportações
- Usar `export` nomeado
- Criar `index.js` em cada módulo para exportações centralizadas
- Manter compatibilidade com código legado via `window.*` temporariamente

### Dependências
- Módulos podem depender de serviços (`services/`)
- Módulos podem depender de estado (`state/AppState.js`)
- Módulos podem depender de utilitários (`utils/`)
- Evitar dependências circulares

## 🧪 Testes

Cada módulo deve ter testes correspondentes em `tests/modules/`:

```
tests/modules/
├── auth/
├── sprints/
├── tasks/
├── scenarios/
├── dashboard/
├── documents/
├── ui/
└── utils/
```

## 📚 Documentação

Cada módulo deve incluir:
- JSDoc para todas as funções públicas
- Exemplos de uso
- Descrição de dependências
- Notas de migração (se aplicável)

## ⚠️ Notas Importantes

1. **Compatibilidade**: Durante a refatoração, manteremos compatibilidade com o código existente usando `window.*` para variáveis globais
2. **Incremental**: A refatoração será feita incrementalmente, testando cada módulo antes de prosseguir
3. **Sem Breaking Changes**: Todas as funcionalidades devem continuar funcionando durante a refatoração
4. **Revisão**: Cada módulo será revisado antes de ser integrado ao `script.js`

## 🚀 Próximos Passos

1. ✅ Criar estrutura de diretórios
2. ✅ Extrair módulo UI (views)
3. ⏳ Extrair módulo de autenticação
4. ⏳ Extrair módulo de sprints
5. ⏳ Extrair módulo de tarefas
6. ⏳ Extrair módulo de cenários
7. ⏳ Extrair módulo de dashboard
8. ⏳ Extrair módulo de documentos
9. ⏳ Integrar módulos no script.js
10. ⏳ Testes e validação

---

**Última atualização**: 2025-01-XX  
**Status**: Em desenvolvimento - Branch `feature/refatoracao-modular`

