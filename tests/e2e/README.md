# Testes E2E com Playwright

## Estrutura de Testes

```
tests/e2e/
├── auth.spec.js          # Testes de autenticação (login, logout)
├── sprints.spec.js       # Testes CRUD de Sprints
├── tarefas.spec.js       # Testes CRUD de Tarefas
├── cenarios.spec.js      # Testes CRUD de Cenários
├── documentos.spec.js    # Testes de funcionalidades de Documentos
├── exportacao.spec.js    # Testes de exportação de documentos
├── fixtures.js           # Fixtures reutilizáveis para testes
└── README.md             # Este arquivo
```

## Como Executar

### Instalar dependências do Playwright
```bash
npm install
npx playwright install
```

### Executar todos os testes E2E
```bash
npm run test:e2e
```

### Executar testes em modo UI interativo
```bash
npm run test:e2e:ui
```

### Executar testes em modo headed (com navegador visível)
```bash
npm run test:e2e:headed
```

### Executar testes em modo debug
```bash
npm run test:e2e:debug
```

### Executar testes em navegador específico
```bash
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit
```

### Executar um arquivo de teste específico
```bash
npx playwright test tests/e2e/sprints.spec.js
```

## Configuração

Os testes estão configurados no arquivo `playwright.config.js`:
- **Base URL**: `http://localhost:5500` (ajuste se necessário)
- **Timeout**: 30 segundos por teste
- **Navegadores**: Chromium, Firefox, WebKit
- **Screenshots**: Apenas em falhas
- **Vídeos**: Apenas em falhas

## Ajustes Necessários

Antes de executar os testes, você pode precisar ajustar:

1. **Base URL** em `playwright.config.js`:
   - Se usar servidor diferente do Live Server na porta 5500
   - Ou configurar `webServer` para iniciar servidor automaticamente

2. **Seletores CSS** nos arquivos de teste:
   - Os testes usam seletores flexíveis (`button:has-text("...")`)
   - Se seus elementos tiverem IDs específicos, ajuste os seletores

3. **Credenciais de teste** em `fixtures.js`:
   - Para testes de autenticação, configure credenciais válidas
   - Ou use mocks/autenticação programática

4. **Timeouts**:
   - Ajuste `waitForTimeout` se sua aplicação carregar mais devagar
   - Ajuste `timeout` em `playwright.config.js` se necessário

## Estrutura dos Testes

### Testes de Autenticação (`auth.spec.js`)
- Login e validações
- Criação de conta
- Logout
- Autenticação com Google

### Testes de Sprints (`sprints.spec.js`)
- Listagem de sprints
- Criação de sprint
- Validações de formulário
- Exclusão de sprint
- Seleção de sprint

### Testes de Tarefas (`tarefas.spec.js`)
- Listagem de tarefas
- Criação de tarefa
- Validações
- Exclusão de tarefa
- Seleção de tarefa

### Testes de Cenários (`cenarios.spec.js`)
- Listagem de cenários
- Criação de cenário (tela de edição)
- Validações de campos obrigatórios
- Salvamento e navegação
- Confirmação de mudanças não salvas
- Exclusão de cenário

### Testes de Documentos (`documentos.spec.js`)
- Abas (Sprint Manual, Independente, Biblioteca)
- Manual de Sprint: seletor, editor, salvamento
- Documentos Independentes: CRUD
- Bibliotecas: criação e gerenciamento
- Exportação de documentos

### Testes de Exportação (`exportacao.spec.js`)
- Exportação Markdown
- Exportação PDF
- Exportação de manual de sprint

## Fixtures

O arquivo `fixtures.js` fornece fixtures reutilizáveis:
- `authenticatedPage`: Página com login realizado
- `sprintSelectedPage`: Página com sprint selecionada
- `tarefaSelectedPage`: Página com tarefa selecionada

Exemplo de uso:
```javascript
import { test, expect } from './fixtures';

test('meu teste', async ({ tarefaSelectedPage }) => {
  // Já tem tarefa selecionada
  // ...
});
```

## Relatórios

Após executar os testes, você pode ver o relatório HTML:
```bash
npx playwright show-report
```

## Troubleshooting

### Testes falhando por timeout
- Aumente o `timeout` em `playwright.config.js`
- Verifique se a aplicação está rodando na URL correta

### Seletores não encontrados
- Use `npm run test:e2e:ui` para ver o que está acontecendo
- Verifique os seletores no navegador usando DevTools
- Ajuste os seletores nos arquivos de teste

### Download não detectado
- Verifique se o download está configurado no navegador
- Pode precisar configurar `downloadsPath` em `playwright.config.js`

## Próximos Passos

- Adicionar mais cenários de teste
- Criar testes de regressão visual (screenshots)
- Configurar CI/CD para executar testes automaticamente
- Adicionar testes de performance
- Adicionar testes de acessibilidade

