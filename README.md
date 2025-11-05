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
├── index.html          # Página principal
├── script.js           # Lógica da aplicação
├── firestore.rules     # Regras do Firestore
├── firebase.json       # Configuração do Firebase Hosting
├── 2.svg              # Logo do projeto
├── package.json        # Dependências e scripts
└── tests/              # Testes automatizados
    ├── e2e/           # Testes end-to-end (Playwright)
    ├── crud/          # Testes de CRUD
    └── mocks/         # Mocks para testes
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

### Firebase Hosting

O projeto está configurado para deploy no Firebase Hosting:

```bash
firebase deploy
```

### GitHub

O projeto está versionado no GitHub:
- Repositório: https://github.com/MarinaClauta/ControlQA.git
- Branch principal: `main`

## 📝 Notas

- Certifique-se de configurar adequadamente as regras do Firestore antes de fazer deploy em produção
- O sistema usa autenticação do Firebase para gerenciar usuários
- Os dados são armazenados no Firestore em tempo real
- O sistema é totalmente responsivo e funciona em dispositivos móveis

## 🔄 Versão

**v2.0.0** - Sistema completo com todas as funcionalidades de gerenciamento de cenários de teste.
