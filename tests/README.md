# Testes Unitários - ControlQA

## Estrutura de Testes

```
tests/
├── setup.js              # Configuração global dos testes
├── mocks/
│   └── firebase.js       # Mocks do Firebase (Firestore e Auth)
├── utils.test.js         # Testes de funções utilitárias
├── helpers/
│   └── getters.test.js   # Testes de funções getter
├── logic/
│   └── status.test.js    # Testes de lógica de status
├── crud/
│   ├── sprints.test.js   # Testes CRUD de Sprints
│   ├── tarefas.test.js   # Testes CRUD de Tarefas
│   ├── cenarios.test.js  # Testes CRUD de Cenários
│   ├── documentos.test.js # Testes CRUD de Documentos
│   └── bibliotecas.test.js # Testes CRUD de Bibliotecas
└── integration/
    └── exportacao.test.js # Testes de exportação
```

## Como Executar

### Instalar dependências
```bash
npm install
```

### Executar todos os testes
```bash
npm test
```

### Executar testes em modo watch
```bash
npm test
# ou
npm run test:ui
```

### Executar testes com cobertura
```bash
npm run test:coverage
```

### Executar testes uma vez (CI/CD)
```bash
npm run test:run
```

## Cobertura de Testes

Os testes cobrem:

1. **Funções Utilitárias**
   - `gerarId()` - Geração de IDs únicos
   - `escapeHtml()` - Sanitização HTML
   - `sanitizeFileName()` - Sanitização de nomes de arquivo

2. **Funções Helper**
   - `getSprint()` - Buscar sprint por ID
   - `getTarefa()` - Buscar tarefa por ID
   - `getCenario()` - Buscar cenário por ID

3. **Lógica de Negócio**
   - `getStatusBadge()` - Obter badge de status
   - `calcularResumoStatus()` - Calcular resumo de status de cenários

4. **Operações CRUD**
   - Sprints: criar, excluir (soft delete)
   - Tarefas: criar, excluir
   - Cenários: criar, atualizar, excluir
   - Documentos: criar, atualizar, excluir
   - Bibliotecas: criar, gerenciar documentos, excluir

5. **Funcionalidades de Exportação**
   - Exportação Markdown
   - Exportação PDF

## Notas Importantes

- Os testes usam mocks do Firebase para evitar chamadas reais ao banco de dados
- Alguns testes podem precisar de ajustes quando o código for refatorado
- Testes de integração com Firebase real podem ser adicionados posteriormente usando Firebase Emulator
- Para testar funções que dependem do DOM, usamos jsdom como ambiente

