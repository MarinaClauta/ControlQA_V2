# ControlQA

Sistema de Controle de Cenários de Teste (v2)

Sistema de gerenciamento de cenários de teste, tarefas e sprints.

## 📋 Descrição

Sistema web para controle e gerenciamento de cenários de teste, organizados em sprints. Permite criar, editar e acompanhar o status de cenários de teste, com suporte a exportação para Azure DevOps e múltiplos formatos.

## 🚀 Tecnologias

- HTML5
- JavaScript (ES6+)
- Tailwind CSS
- Firebase (Firestore, Authentication)
- TipTap Editor (Editor de texto rico)

## ✨ Funcionalidades

### Autenticação
- Login com email/senha
- Login com Google
- Criação de conta com validação de senha
- Recuperação de senha
- Sessão persistente (Lembrar-me)

### Gerenciamento
- **Sprints**: Criar e gerenciar sprints
- **Tarefas**: Organizar tarefas dentro de sprints
- **Cenários de Teste**: Criar e editar cenários com:
  - Funcionalidade/Componente
  - Título e descrição
  - Passos de execução
  - Resultado esperado
  - Formato Gherkin
  - Status (Pendente, Aprovado, Falhou)
  - Evidências (imagens/vídeos)
  - Observações

### Visualização
- Dashboard com métricas e gráficos
- Resumo de status por sprint
- Cards de tarefas clicáveis
- Painel de cenários lateral

### Exportação
- Exportar cenários para Azure DevOps
- Exportar para CSV
- Biblioteca de documentos com editor TipTap
- Exportação de documentos para PDF/DOCX/Wiki

### Interface
- Design responsivo (mobile, tablet, desktop)
- Menu hambúrguer para mobile
- Sidebars colapsáveis
- Transições suaves
- Feedback visual em tempo real

## 📁 Estrutura do Projeto

```
.
├── index.html              # Página principal
├── script.js               # Lógica da aplicação (legado, em refatoração)
├── manifest.json           # Manifesto PWA
├── service-worker.js       # Service Worker para PWA
├── firestore.rules         # Regras do Firestore
├── firebase.json           # Configuração do Firebase Hosting
├── js/
│   ├── main.js            # Ponto de entrada (inicializa serviços)
│   ├── app.js             # Configuração da aplicação
│   ├── config/            # Configurações (Firebase, constants)
│   ├── modules/           # Módulos da aplicação
│   │   ├── auth/         # Autenticação
│   │   ├── sprints/      # Sprints
│   │   ├── tasks/        # Tarefas
│   │   ├── scenarios/    # Cenários
│   │   ├── dashboard/    # Dashboard
│   │   ├── export/       # Exportação
│   │   └── ui/           # Componentes UI
│   ├── services/          # Serviços (Firestore, Auth, etc.)
│   ├── state/             # Estado global (AppState)
│   └── utils/             # Utilitários
├── tests/                  # Testes automatizados
│   ├── e2e/               # Testes end-to-end (Playwright)
│   ├── crud/              # Testes de CRUD
│   └── mocks/             # Mocks para testes
└── docs/                   # Documentação completa
```

## 🛠️ Como Usar

### Rodar Localmente

1. **Instale as dependências** (se ainda não instalou):
   ```bash
   npm install
   ```

2. **Inicie o servidor local**:
   ```bash
   npm start
   ```
   Ou para desenvolvimento sem cache:
   ```bash
   npm run dev
   ```
   
   O servidor será iniciado em `http://localhost:5500` e abrirá automaticamente no navegador.

3. **Configure as credenciais do Firebase** (já configuradas no código)
4. **Comece criando sprints e adicionando cenários de teste**

### Alternativa: Python

Se você tiver Python instalado, pode usar:
```bash
python -m http.server 5500
```

### Alternativa: VS Code

Use a extensão "Live Server" do VS Code para servir a aplicação.

## 🧪 Testes

### Testes Unitários
```bash
npm test
```

### Testes E2E
```bash
npm run test:e2e
```

## 📝 Requisitos de Senha

Ao criar uma conta, a senha deve atender aos seguintes requisitos:
- Mínimo de 8 caracteres
- Pelo menos 1 letra
- Pelo menos 1 número
- Pelo menos 1 caractere especial

## 🚀 Deploy

### Deploy Automático (CI/CD)

O projeto possui pipelines de CI/CD configurados com GitHub Actions:

- **CI Pipeline**: Executa testes, linting e build automaticamente
- **CD Pipeline**: Deploy automático para Firebase Hosting quando há push para `main`
- **E2E Tests**: Testes E2E automatizados em múltiplos navegadores
- **Security Scan**: Verificação de segurança semanal
- **Dependabot**: Atualização automática de dependências

**Configuração Necessária**:
1. Adicione os secrets no GitHub (Settings > Secrets):
   - `FIREBASE_SERVICE_ACCOUNT` - Service account do Firebase
   - `FIREBASE_PROJECT_ID` - ID do projeto Firebase

2. Os workflows serão executados automaticamente em:
   - Push para `main` ou `develop`
   - Pull requests
   - Agendamento (E2E diário, Security semanal)

### Deploy Manual

#### Firebase Hosting

```bash
# Build
npm run build

# Deploy
firebase deploy --only hosting
```

#### Firestore Rules

```bash
firebase deploy --only firestore:rules
```

### GitHub

O projeto está versionado no GitHub:
- Repositório: https://github.com/MarinaClauta/ControlQA.git
- Branch principal: `main`

## 📚 Documentação

### Documentação Completa

- **[Documentação de API](./docs/API_DOCUMENTATION.md)** - API completa de serviços, módulos e utilitários
- **[Guia de Uso Completo](./docs/GUIA_USO_COMPLETO.md)** - Guia detalhado de uso com exemplos
- **[Documentação Arquitetural](./docs/ARQUITETURA_DOCUMENTACAO.md)** - Arquitetura e decisões de design
- **[Guia de Acessibilidade](./docs/GUIA_ACESSIBILIDADE.md)** - Guia de acessibilidade
- **[Guia de Utilitários](./docs/GUIA_UTILITARIOS.md)** - Guia de todos os utilitários
- **[Melhorias Implementadas](./docs/MELHORIAS_IMPLEMENTADAS.md)** - Lista completa de melhorias

### Documentação por Categoria

- **[Arquitetura Finalizada](./docs/ARQUITETURA_FINALIZADA.md)** - Melhorias de arquitetura
- **[Performance Finalizada](./docs/PERFORMANCE_FINALIZADA.md)** - Melhorias de performance
- **[Segurança Finalizada](./docs/SEGURANCA_FINALIZADA.md)** - Melhorias de segurança
- **[UX/UI Finalizada](./docs/UX_UI_FINALIZADA.md)** - Melhorias de UX/UI
- **[Verificação de Melhorias](./docs/VERIFICACAO_MELHORIAS_IMPLEMENTADAS.md)** - Status completo

## 🏗️ Arquitetura

O projeto utiliza uma arquitetura modular moderna:

- **Serviços**: Encapsulam lógica de negócio (AuthService, SprintService, FirestoreService)
- **Módulos**: Organizados por funcionalidade (auth, sprints, tasks, scenarios, etc.)
- **Estado**: Centralizado em AppState
- **Utilitários**: Funções reutilizáveis (performance, security, loading, etc.)
- **Code Splitting**: Módulos carregados sob demanda

Para mais detalhes, consulte a [Documentação Arquitetural](./docs/ARQUITETURA_DOCUMENTACAO.md).

## 📝 Notas

- Certifique-se de configurar adequadamente as regras do Firestore antes de fazer deploy em produção
- O sistema usa autenticação do Firebase para gerenciar usuários
- Os dados são armazenados no Firestore em tempo real
- O sistema é totalmente responsivo e funciona em dispositivos móveis
- PWA (Progressive Web App) - Pode ser instalado como app
- Suporte a touch gestures em dispositivos móveis

## 🔄 Versão

**v2.0.0** - Sistema completo com todas as funcionalidades de gerenciamento de cenários de teste.

### Melhorias Implementadas

- ✅ Arquitetura modular
- ✅ Code splitting e lazy loading
- ✅ Otimizações de performance
- ✅ Segurança aprimorada
- ✅ UX/UI melhorada
- ✅ PWA completo
- ✅ Touch gestures
- ✅ Responsividade completa
