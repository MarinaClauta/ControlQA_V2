# Manual de Usabilidade
## ControlQA - Sistema de Controle de Cenários de Teste

**Versão:** 2.0.0  
**Data:** Janeiro 2025  
**Público-alvo:** Testadores e Analistas de QA

---

## Índice

1. [Introdução](#1-introdução)
2. [Primeiro Acesso](#2-primeiro-acesso)
3. [Interface do Sistema](#3-interface-do-sistema)
4. [Gerenciamento de Sprints](#4-gerenciamento-de-sprints)
5. [Gerenciamento de Tarefas](#5-gerenciamento-de-tarefas)
6. [Gerenciamento de Cenários de Teste](#6-gerenciamento-de-cenários-de-teste)
7. [Dashboard](#7-dashboard)
8. [Biblioteca de Documentos](#8-biblioteca-de-documentos)
9. [Exportação](#9-exportação)
10. [Configurações](#10-configurações)
11. [Dicas e Boas Práticas](#11-dicas-e-boas-práticas)
12. [Resolução de Problemas](#12-resolução-de-problemas)
13. [Anexos](#13-anexos)

---

## 1. Introdução

### 1.1 O que é o ControlQA?

O ControlQA é um sistema web desenvolvido para gerenciar cenários de teste de software de forma organizada e eficiente. O sistema permite criar e organizar sprints, tarefas e cenários de teste, além de fornecer ferramentas para acompanhamento de métricas, exportação de dados e criação de documentação.

### 1.2 Objetivo do Sistema

O ControlQA foi desenvolvido para:
- Organizar cenários de teste em sprints e tarefas
- Acompanhar o status de execução dos testes (Pendente, Aprovado, Falhou)
- Gerar métricas e relatórios sobre a qualidade dos testes
- Exportar cenários para integração com Azure DevOps
- Criar e gerenciar documentação técnica
- Facilitar o trabalho colaborativo de equipes de QA

### 1.3 Público-alvo

Este manual foi desenvolvido para:
- **Testadores de Software**: Profissionais que executam testes e registram cenários
- **Analistas de QA**: Profissionais que criam e gerenciam casos de teste
- **Coordenadores de Teste**: Profissionais que acompanham métricas e coordenam esforços de teste

### 1.4 Como Usar Este Manual

Este manual apresenta instruções passo a passo para todas as funcionalidades do sistema. Cada seção inclui:
- Descrição da funcionalidade
- Passos detalhados para execução
- Exemplos práticos
- Dicas importantes
- Notas de atenção

**Sugestão de leitura:**
- Se você é um novo usuário, comece pela seção "Primeiro Acesso"
- Se você já possui uma conta, pode consultar diretamente a seção de interesse
- Mantenha este manual aberto enquanto usa o sistema nas primeiras vezes

---

## 2. Primeiro Acesso

### 2.1 Acessar o Sistema

1. Abra seu navegador web (Chrome, Firefox, Edge ou Safari)
2. Acesse a URL do sistema: `https://controlqa-b59fb.web.app`
3. A tela de login será exibida automaticamente

### 2.2 Criar uma Nova Conta

Se você ainda não possui uma conta no sistema, siga os passos abaixo:

#### Passo 1: Acessar a Tela de Criação de Conta

1. Na tela de login, localize o botão **"Criar conta"** (canto inferior direito do formulário)
2. Clique no botão **"Criar conta"**
3. A tela de criação de conta será exibida

#### Passo 2: Preencher os Dados

1. **Email**: Digite seu endereço de email válido
   - O sistema validará automaticamente o formato do email
   - Se o email estiver em formato inválido, uma mensagem será exibida
   - Se o email já estiver cadastrado, você será orientado a fazer login

2. **Senha**: Digite uma senha que atenda aos requisitos:
   - ✅ Mínimo de 8 caracteres
   - ✅ Pelo menos 1 letra
   - ✅ Pelo menos 1 número
   - ✅ Pelo menos 1 caractere especial (ex: !@#$%^&*)

3. **Confirmar Senha**: Digite novamente a mesma senha
   - O sistema verificará se as senhas coincidem em tempo real
   - Se as senhas não coincidirem, uma mensagem será exibida

#### Passo 3: Verificar Requisitos de Senha

Enquanto você digita a senha, o sistema exibirá uma lista de requisitos indicando quais foram atendidos:
- ✅ Indica requisito atendido (texto fica verde)
- ⚪ Indica requisito não atendido (texto permanece cinza)

O botão **"Criar conta"** só ficará habilitado quando:
- O email estiver em formato válido
- Todos os requisitos de senha forem atendidos
- As senhas coincidirem

#### Passo 4: Finalizar a Criação

1. Clique no botão **"Criar conta"** (agora habilitado)
2. Aguarde o processamento (pode levar alguns segundos)
3. Uma mensagem de sucesso será exibida
4. Você será automaticamente redirecionado para a tela de login
5. Seu email já estará preenchido no campo de login

**Nota importante:** Após criar a conta, você precisará fazer login. O sistema não mantém você logado automaticamente por questões de segurança.

### 2.3 Fazer Login

#### Login com Email e Senha

1. Na tela de login, digite seu **email** no campo correspondente
2. Digite sua **senha** no campo "Senha"
3. (Opcional) Marque a opção **"Lembrar-me"** se desejar que o sistema mantenha sua sessão ativa
4. Clique no botão **"Entrar"**

**O que acontece:**
- Se as credenciais estiverem corretas, você será redirecionado para a tela principal (App)
- Se houver erro, uma mensagem será exibida:
  - "Email ou senha incorretos. Verifique suas credenciais."
  - "Usuário não encontrado."
  - "Senha incorreta."
  - Outras mensagens específicas conforme o erro

#### Login com Google

1. Na tela de login, localize o botão **"Entrar com Google"** (abaixo do formulário)
2. Clique no botão
3. Uma janela popup será aberta solicitando autenticação do Google
4. Selecione sua conta Google e autorize o acesso
5. Você será redirecionado automaticamente para o sistema

**Nota:** Se você já possui uma conta com email/senha e o mesmo email está associado ao Google, o sistema oferecerá a opção de vincular as contas.

### 2.4 Recuperar Senha

Se você esqueceu sua senha, siga os passos:

1. Na tela de login, clique no link **"Esqueci minha senha"** (ao lado do campo de senha)
2. A tela de recuperação será exibida
3. Digite o **email** cadastrado no sistema
4. Clique no botão **"Enviar link de recuperação"**
5. Uma mensagem de confirmação será exibida
6. Verifique sua caixa de entrada (e spam/lixo eletrônico)
7. Você receberá um email com um link para redefinir a senha
8. Clique no link do email (o link expira em 30 minutos)
9. Você será redirecionado para a tela de redefinição
10. Digite a **nova senha** (atendendo aos requisitos)
11. **Confirme a nova senha**
12. Clique em **"Redefinir senha"**
13. Uma mensagem de sucesso será exibida
14. Você será redirecionado para a tela de login

**Notas importantes:**
- O link de recuperação expira em 30 minutos
- Se o email não for encontrado, você receberá uma mensagem apropriada
- A nova senha deve atender aos mesmos requisitos da criação de conta

---

## 3. Interface do Sistema

### 3.1 Layout Geral

O ControlQA possui uma interface dividida em áreas principais:

#### Desktop/Tablet (Telas maiores)

1. **Header (Cabeçalho)**
   - Logo e título do sistema
   - Menu de navegação: App, Dashboard, Biblioteca, Configurações
   - Botão de Logout (Sair)

2. **Área Principal**
   - **Sidebar Esquerda**: Lista de Sprints (oculta em mobile)
   - **Painel Central**: Conteúdo principal (tarefas, cenários, etc.)
   - **Painel Direito**: Painel de Cenários (quando uma tarefa está selecionada)

#### Mobile (Telas pequenas)

1. **Header Compacto**
   - Menu hambúrguer (☰) para acessar navegação
   - Título reduzido: "Controle QA"
   - Ícone de logout

2. **Menu Mobile**
   - Acessível via menu hambúrguer
   - Opções: App, Dashboard, Biblioteca, Configurações

3. **Sidebars como Overlays**
   - As sidebars aparecem como sobreposições quando necessário
   - Podem ser fechadas tocando no overlay escuro

### 3.2 Menu Principal

O menu principal está localizado no header e oferece acesso a:

- **App**: Tela principal de gerenciamento (Sprints, Tarefas, Cenários)
- **Dashboard**: Visualização de métricas e gráficos
- **Biblioteca**: Gerenciamento de documentos
- **Configurações**: Alteração de perfil e senha
- **Sair**: Logout do sistema

**Como acessar (Desktop):**
- Clique diretamente nos botões no header

**Como acessar (Mobile):**
- Toque no ícone de menu hambúrguer (☰)
- Selecione a opção desejada no menu que aparece

### 3.3 Navegação entre Telas

Para navegar entre as diferentes áreas do sistema:

1. Use os botões do menu principal no header
2. Cada tela tem um propósito específico:
   - **App**: Trabalho diário com sprints e testes
   - **Dashboard**: Análise de métricas
   - **Biblioteca**: Documentação
   - **Configurações**: Ajustes pessoais

### 3.4 Responsividade

O sistema é totalmente responsivo e se adapta a diferentes tamanhos de tela:

- **Desktop (>1024px)**: Layout completo com todas as sidebars visíveis
- **Tablet (768px - 1024px)**: Layout adaptado, algumas sidebars podem ser colapsáveis
- **Mobile (<768px)**: Interface otimizada com menus e sidebars como overlays

**Dicas para Mobile:**
- Use o menu hambúrguer para acessar a navegação
- Toque nos cards para expandir informações
- Deslize horizontalmente para navegar entre seções quando disponível

---

## 4. Gerenciamento de Sprints

### 4.1 O que é uma Sprint?

Uma Sprint no ControlQA representa um período de trabalho ou projeto específico. Cada sprint pode conter múltiplas tarefas, e cada tarefa pode conter múltiplos cenários de teste.

**Exemplo de uso:**
- Sprint: "Sprint 23 - Feature de Login"
- Sprint: "Projeto E-commerce - Fase 2"
- Sprint: "Testes de Regressão - Janeiro 2025"

### 4.2 Criar uma Nova Sprint

#### Passo 1: Acessar a Tela de App

1. Certifique-se de estar logado no sistema
2. Se não estiver na tela App, clique em **"App"** no menu principal

#### Passo 2: Abrir o Modal de Criação

1. Na sidebar esquerda, localize o botão **"+ Nova Sprint"** (botão azul grande)
2. Clique no botão
3. Um modal (janela popup) será exibido

#### Passo 3: Preencher o Nome da Sprint

1. No campo **"Nome da Sprint"**, digite um nome descritivo
   - Exemplo: "Sprint 23 - Feature de Autenticação"
   - Exemplo: "Testes de Integração - API v2"
2. O nome é obrigatório e não pode estar vazio

#### Passo 4: Salvar a Sprint

1. Clique no botão **"Criar Sprint"**
2. O modal será fechado automaticamente
3. A nova sprint aparecerá na lista de sprints na sidebar esquerda
4. A sprint será automaticamente selecionada

#### Passo 5: Cancelar (se necessário)

Se você mudou de ideia:
1. Clique no botão **"Cancelar"** no modal
2. Ou clique fora do modal (na área escura)
3. O modal será fechado sem criar a sprint

### 4.3 Selecionar uma Sprint

Para trabalhar com uma sprint específica:

1. Na sidebar esquerda, localize a sprint desejada na lista
2. Clique na sprint
3. A sprint será destacada (fundo azul)
4. O painel central exibirá:
   - Título da sprint selecionada
   - Botões de ação (Excluir Sprint, Nova Tarefa)
   - Resumo de status (se houver cenários)
   - Lista de tarefas da sprint

**Nota:** Você pode selecionar diferentes sprints a qualquer momento para alternar entre projetos.

### 4.4 Visualizar Detalhes da Sprint

Após selecionar uma sprint, você verá:

1. **Título da Sprint**: Nome da sprint selecionada
2. **Resumo de Status**: Gráfico de barras mostrando:
   - Percentual de cenários Pendentes (cinza)
   - Percentual de cenários Aprovados (verde)
   - Percentual de cenários Falhados (vermelho)
   - Legenda com os percentuais exatos
3. **Lista de Tarefas**: Cards representando cada tarefa da sprint

### 4.5 Excluir uma Sprint

**Atenção:** A exclusão de uma sprint remove todas as tarefas e cenários associados. Esta ação não pode ser desfeita.

Para excluir uma sprint:

1. Selecione a sprint que deseja excluir
2. No painel central, localize o botão **"Excluir Sprint"** (botão vermelho)
3. Clique no botão
4. Uma confirmação será solicitada
5. Confirme a exclusão
6. A sprint e todo seu conteúdo serão removidos permanentemente

**Nota:** O botão "Excluir Sprint" só fica habilitado quando uma sprint está selecionada.

---

## 5. Gerenciamento de Tarefas

### 5.1 O que é uma Tarefa?

Uma Tarefa representa um conjunto de cenários de teste relacionados. Tarefas são organizadas dentro de sprints e ajudam a estruturar o trabalho de teste.

**Exemplo de uso:**
- Tarefa: "Tela de Login"
- Tarefa: "Cadastro de Usuário"
- Tarefa: "Validação de Formulários"

### 5.2 Criar uma Nova Tarefa

#### Pré-requisito

Uma sprint deve estar selecionada antes de criar uma tarefa.

#### Passo 1: Selecionar uma Sprint

1. Na sidebar esquerda, selecione a sprint onde deseja criar a tarefa
2. O painel central exibirá a sprint selecionada

#### Passo 2: Abrir o Modal de Criação

1. No painel central, localize o botão **"+ Nova Tarefa"** (botão verde)
2. Clique no botão
3. Um modal será exibido

#### Passo 3: Preencher o Título

1. No campo **"Título da Tarefa"**, digite um nome descritivo
   - Exemplo: "Tela de Login"
   - Exemplo: "API de Autenticação"
2. O título é obrigatório

#### Passo 4: Salvar a Tarefa

1. Clique no botão **"Criar Tarefa"**
2. O modal será fechado
3. A nova tarefa aparecerá como um card no painel central
4. A tarefa será automaticamente selecionada e o painel de cenários será aberto

### 5.3 Visualizar Tarefas

As tarefas são exibidas como **cards clicáveis** no painel central. Cada card mostra:

1. **Título da Tarefa**: Nome da tarefa
2. **ID da Tarefa**: Identificador único (ex: T-20251031-001)
3. **Badge com Total**: Número total de cenários na tarefa
4. **Estatísticas**:
   - Aprovados: Quantidade de cenários aprovados (verde)
   - Falhas: Quantidade de cenários falhados (vermelho)
   - Pendentes: Quantidade de cenários pendentes (cinza)
5. **Botões de Ação**:
   - **Azure**: Exportar cenários para Azure DevOps
   - **Exportar**: Exportar tarefa para CSV

### 5.4 Selecionar uma Tarefa

Para visualizar e gerenciar os cenários de uma tarefa:

1. **Clique em qualquer área do card da tarefa** (não apenas nos botões)
2. O painel direito será aberto exibindo:
   - Título da tarefa
   - Botão "Novo Cenário de Teste"
   - Lista de todos os cenários da tarefa
3. Em mobile, o painel aparece como overlay na tela

**Nota importante:** O botão "Ver Cenários" foi removido - agora você clica diretamente no card.

### 5.5 Excluir uma Tarefa

Para excluir uma tarefa:

1. Selecione a tarefa clicando no card
2. No painel direito de cenários, localize o ícone de lixeira (🗑️) no canto superior direito
3. Clique no ícone
4. Uma confirmação será solicitada
5. Confirme a exclusão
6. A tarefa e todos os cenários associados serão removidos

---

## 6. Gerenciamento de Cenários de Teste

### 6.1 O que é um Cenário de Teste?

Um Cenário de Teste é a unidade básica de teste no sistema. Cada cenário representa um caso de teste específico com seus passos, resultado esperado e status de execução.

### 6.2 Criar um Novo Cenário

#### Pré-requisitos

- Uma sprint deve estar selecionada
- Uma tarefa deve estar selecionada

#### Passo 1: Selecionar Sprint e Tarefa

1. Selecione uma sprint na sidebar esquerda
2. Clique em uma tarefa no painel central para abrir o painel de cenários

#### Passo 2: Abrir o Formulário de Cenário

1. No painel direito de cenários, localize o botão **"Novo Cenário de Teste"** (botão azul)
2. Clique no botão
3. Você será redirecionado para a tela de edição de cenário

#### Passo 3: Preencher Informações Básicas

**Campos Obrigatórios (marcados com *):**

1. **Funcionalidade/Componente** (*)
   - Descreva a funcionalidade ou componente testado
   - Exemplo: "Login", "Dashboard", "Cadastro de Usuário"
   - Este campo é obrigatório

2. **Título do Cenário** (*)
   - Descreva o cenário de forma clara e objetiva
   - Exemplo: "Login com email e senha válidos"
   - Exemplo: "Validação de campo obrigatório"
   - Este campo é obrigatório

**Campo Automático:**

- **ID do Cenário**: Gerado automaticamente pelo sistema (formato: CT-AAAAMMDD-XXX)
  - Você não precisa preencher este campo

#### Passo 4: Preencher Gherkin (BDD) - Opcional

O campo Gherkin permite documentar o cenário no formato Behavior Driven Development:

1. Localize a seção **"Gherkin (BDD)"**
2. Digite o cenário no formato:
   ```
   Feature: Nome da funcionalidade
   Scenario: Nome do cenário
     Given um contexto inicial
     When uma ação é realizada
     Then um resultado esperado ocorre
   ```

**Exemplo prático:**
```
Feature: Autenticação de Usuário
Scenario: Login com credenciais válidas
  Given que estou na tela de login
  When preencho email "usuario@teste.com" e senha "senha123"
  And clico no botão "Entrar"
  Then sou redirecionado para o dashboard
  And vejo a mensagem "Bem-vindo!"
```

#### Passo 5: Preencher Detalhes de Execução

1. **Passo-a-passo para Execução** (Opcional)
   - Descreva os passos detalhados para executar o teste
   - Exemplo:
     ```
     1. Acessar a URL https://sistema.com/login
     2. Preencher o campo "Email" com "teste@exemplo.com"
     3. Preencher o campo "Senha" com "senha123"
     4. Clicar no botão "Entrar"
     ```

2. **Resultado Esperado** (Opcional)
   - Descreva o que deve acontecer após a execução
   - Exemplo: "Usuário é autenticado e redirecionado para o dashboard"

#### Passo 6: Definir Status

1. Localize o campo **"Status"**
2. Selecione uma das opções:
   - **Pendente**: Cenário ainda não foi executado
   - **Aprovado**: Cenário foi executado e passou
   - **Falhou**: Cenário foi executado e falhou

**Nota:** O status padrão é "Pendente" para novos cenários.

#### Passo 7: Adicionar Observações - Opcional

1. No campo **"Observações"**, você pode adicionar:
   - Notas sobre a execução
   - Problemas encontrados
   - Comentários para outros membros da equipe
   - Informações adicionais relevantes

#### Passo 8: Adicionar Evidência - Opcional

Evidências são imagens ou vídeos que comprovam a execução do teste:

1. Localize a seção **"Evidência"**
2. Clique na área de upload ou arraste um arquivo
3. Formatos aceitos:
   - Imagens: PNG, JPG, JPEG
   - Vídeos: MP4
   - Tamanho máximo: 10MB
4. Uma pré-visualização será exibida
5. Se necessário, clique em **"Remover Evidência"** para trocar

**Dicas:**
- Use evidências especialmente para cenários que falharam
- Screenshots são úteis para documentar bugs
- Vídeos são ideais para demonstrar fluxos complexos

#### Passo 9: Salvar o Cenário

1. Role até o final da página
2. Clique no botão **"Salvar Cenário"** (botão azul)
3. O sistema validará os campos obrigatórios
4. Se tudo estiver correto, o cenário será salvo
5. Você será redirecionado para a lista de cenários

#### Passo 10: Cancelar (se necessário)

Se você quiser descartar as alterações:

1. Clique no botão **"Cancelar"** (canto inferior esquerdo)
2. Ou clique no botão **"Voltar para Cenários"** (no topo)
3. Uma confirmação será exibida se houver alterações não salvas
4. Confirme se deseja descartar

### 6.3 Editar um Cenário Existente

Para editar um cenário:

1. Selecione a sprint e tarefa que contém o cenário
2. No painel direito de cenários, localize o cenário desejado
3. Clique no botão **"Detalhes/Editar →"** no card do cenário
4. O formulário será aberto com os dados preenchidos
5. Faça as alterações necessárias
6. Clique em **"Salvar Cenário"**

**Nota:** O ID do cenário não pode ser alterado após a criação.

### 6.4 Campos do Formulário de Cenário

#### Campos Obrigatórios

- **Funcionalidade/Componente**: Identifica a funcionalidade testada
- **Título**: Descrição clara do cenário

#### Campos Opcionais

- **ID do Cenário**: Gerado automaticamente
- **Gherkin**: Formato BDD para documentação
- **Passo-a-passo**: Instruções detalhadas de execução
- **Resultado Esperado**: O que deve acontecer
- **Status**: Estado atual do cenário
- **Observações**: Notas e comentários
- **Evidência**: Imagem ou vídeo de comprovação

### 6.5 Alterar Status de um Cenário

O status pode ser alterado de duas formas:

**Método 1: Durante a Edição**
1. Edite o cenário (conforme seção 6.3)
2. Altere o campo "Status"
3. Salve o cenário

**Método 2: Via Badge de Status**
- O status atual é exibido como um badge colorido no card do cenário:
  - 🟡 **Pendente**: Amarelo/Cinza
  - 🟢 **Aprovado**: Verde
  - 🔴 **Falhou**: Vermelho

### 6.6 Listar Cenários

Para visualizar todos os cenários de uma tarefa:

1. Selecione a sprint
2. Clique no card da tarefa
3. O painel direito exibirá a lista de cenários
4. Cada cenário aparece como um card mostrando:
   - ID do cenário
   - Título
   - Funcionalidade
   - Status (badge colorido)
   - Botão "Detalhes/Editar"

**Em mobile:** O painel aparece como overlay ocupando toda a tela.

### 6.7 Excluir um Cenário

Para excluir um cenário:

**Método 1: Durante a Edição**
1. Edite o cenário
2. No topo da página, localize o botão **"Excluir Cenário"** (botão vermelho)
3. Clique no botão
4. Confirme a exclusão
5. O cenário será removido permanentemente

**Método 2: Na Lista de Cenários**
1. Na lista de cenários, localize o cenário desejado
2. No card do cenário, localize o ícone de lixeira (🗑️) no canto superior direito
3. Clique no ícone
4. Confirme a exclusão

**Atenção:** A exclusão é permanente e não pode ser desfeita.

---

## 7. Dashboard

### 7.1 O que é o Dashboard?

O Dashboard é uma tela de visualização que apresenta métricas e estatísticas sobre todas as sprints, tarefas e cenários do sistema. É útil para acompanhar o progresso geral dos testes.

### 7.2 Acessar o Dashboard

1. No menu principal, clique em **"Dashboard"**
2. A tela do dashboard será exibida

### 7.3 Métricas Principais

O dashboard exibe quatro cards com métricas principais:

1. **Sprints**: Total de sprints ativas no sistema
2. **Tarefas**: Total de tarefas em todas as sprints
3. **Cenários**: Total de cenários de teste
4. **Taxa de Aprovação**: Percentual de cenários aprovados sobre o total

### 7.4 Gráficos

O dashboard apresenta dois gráficos:

#### Gráfico de Distribuição de Status

- Tipo: Gráfico de pizza
- Mostra a distribuição de cenários por status:
  - Aprovados (verde)
  - Falhados (vermelho)
  - Pendentes (cinza)

#### Gráfico de Cenários por Sprint

- Tipo: Gráfico de barras
- Mostra a quantidade de cenários em cada sprint
- Útil para identificar sprints com mais atividade de teste

### 7.5 Resumo por Sprint

A seção "Resumo por Sprint" lista todas as sprints ativas com:

- Nome da sprint
- Estatísticas:
  - Total de cenários
  - Aprovados
  - Falhados
  - Pendentes
- Botão para exportar cenários para Azure DevOps (se houver cenários)

### 7.6 Atualizar Dados

O dashboard atualiza automaticamente em tempo real. Se você fizer alterações em outras telas, os dados do dashboard serão atualizados automaticamente.

---

## 8. Biblioteca de Documentos

### 8.1 O que é a Biblioteca?

A Biblioteca é um sistema de gerenciamento de documentos que permite criar, editar e organizar documentação técnica relacionada aos testes. Você pode criar manuais de sprint, documentos independentes e organizá-los em pastas.

### 8.2 Acessar a Biblioteca

1. No menu principal, clique em **"Biblioteca"**
2. A tela da biblioteca será exibida

### 8.3 Estrutura da Biblioteca

A biblioteca possui três abas principais:

1. **Manual de Sprint**: Documentos vinculados a sprints específicas
2. **Documentos Independentes**: Documentos gerais não vinculados a sprints
3. **Bibliotecas**: Organização de documentos em bibliotecas temáticas

### 8.4 Criar Manual de Sprint

Um manual de sprint é um documento específico para documentar uma sprint:

1. Na aba **"Manual de Sprint"**, selecione a sprint no dropdown
2. Clique em **"Criar Manual"** ou **"Editar Manual"**
3. O editor TipTap será aberto
4. Use a barra de ferramentas para formatar o texto:
   - Negrito, Itálico, Sublinhado
   - Títulos (H1, H2, H3)
   - Listas (ordenadas e não ordenadas)
   - Citações
   - Código
   - Links
   - E mais
5. Digite e formate o conteúdo
6. Clique em **"Salvar"** para salvar o documento
7. O documento será vinculado à sprint selecionada

### 8.5 Criar Documento Independente

Documentos independentes não estão vinculados a sprints:

1. Na aba **"Documentos Independentes"**, clique em **"+ Novo Documento"**
2. Preencha o título do documento
3. O editor TipTap será aberto
4. Crie e formate o conteúdo
5. Clique em **"Salvar"**
6. O documento será adicionado à lista

### 8.6 Organizar em Pastas

Você pode organizar documentos em pastas:

1. Ao criar ou editar um documento, selecione a pasta no dropdown "Pasta"
2. Ou crie uma nova pasta clicando em **"Nova Pasta"**
3. Digite o nome da nova pasta
4. A pasta será criada e você poderá selecioná-la

### 8.7 Editor TipTap

O editor TipTap é um editor de texto rico (WYSIWYG) com as seguintes funcionalidades:

**Formatação de Texto:**
- Negrito (Ctrl+B)
- Itálico (Ctrl+I)
- Sublinhado (Ctrl+U)
- Tachado

**Cabeçalhos:**
- H1, H2, H3, H4, H5, H6

**Listas:**
- Lista ordenada (números)
- Lista não ordenada (marcadores)

**Outros:**
- Citações (blockquote)
- Código inline
- Bloco de código
- Links
- Imagens
- Linha horizontal

### 8.8 Exportar Documentos

Você pode exportar documentos em diferentes formatos:

1. Abra o documento que deseja exportar
2. Na barra de ferramentas, localize os botões de exportação:
   - **PDF**: Exporta como PDF
   - **DOCX**: Exporta como documento Word
   - **Wiki**: Exporta em formato Wiki (Markdown)

3. Clique no formato desejado
4. O arquivo será baixado automaticamente

---

## 9. Exportação

### 9.1 Exportar para Azure DevOps

O sistema permite exportar cenários de teste diretamente para o Azure DevOps.

#### Exportar Cenários de uma Tarefa

1. Selecione a sprint e tarefa
2. No card da tarefa, localize o botão **"Azure"** (botão azul com ícone)
3. Clique no botão
4. Uma janela será aberta solicitando informações do Azure DevOps
5. Preencha:
   - URL da organização
   - Token de autenticação
   - ID do projeto
   - Área de trabalho (Work Item Type)
6. Confirme a exportação
7. Os cenários serão criados como Work Items no Azure DevOps

#### Exportar Todos os Cenários de uma Sprint

1. Acesse o **Dashboard**
2. Na seção "Resumo por Sprint", localize a sprint desejada
3. Clique no botão **"Exportar para Azure DevOps"**
4. Siga os mesmos passos acima

### 9.2 Exportar Tarefa para CSV

Para exportar uma tarefa completa com todos os cenários:

1. Selecione a sprint e tarefa
2. No card da tarefa, localize o botão **"Exportar"** (botão verde com ícone de download)
3. Clique no botão
4. Um arquivo CSV será baixado automaticamente
5. O arquivo contém:
   - ID do cenário
   - Funcionalidade
   - Título
   - Passos
   - Resultado esperado
   - Status
   - Observações

**Formato do CSV:**
- Separador: vírgula (,)
- Encoding: UTF-8
- Pode ser aberto no Excel, Google Sheets, etc.

### 9.3 Exportar Manual de Sprint

1. Acesse a **Biblioteca**
2. Na aba **"Manual de Sprint"**, selecione a sprint
3. Abra o manual
4. Use os botões de exportação (PDF, DOCX, Wiki)

---

## 10. Configurações

### 10.1 Acessar Configurações

1. No menu principal, clique em **"Configurações"**
2. A tela de configurações será exibida

### 10.2 Alterar Email

Para alterar o email da sua conta:

1. Na seção **"Alterar Email"**, preencha:
   - **Novo Email**: Digite o novo endereço de email
   - **Confirmar Email**: Digite novamente o novo email
   - **Senha Atual**: Digite sua senha atual para confirmar

2. Clique em **"Alterar Email"**
3. O sistema validará:
   - Se os emails coincidem
   - Se o formato do email é válido
   - Se a senha está correta

4. Se tudo estiver correto, o email será alterado
5. Você receberá uma mensagem de confirmação

**Nota:** Após alterar o email, você precisará usar o novo email para fazer login.

### 10.3 Alterar Senha

Para alterar sua senha:

1. Na seção **"Alterar Senha"**, preencha:
   - **Nova Senha**: Digite a nova senha (deve atender aos requisitos)
   - **Confirmar Nova Senha**: Digite novamente a nova senha
   - **Senha Atual**: Digite sua senha atual para confirmar

2. O sistema validará em tempo real se a nova senha atende aos requisitos
3. Clique em **"Alterar Senha"**
4. O sistema validará:
   - Se as senhas coincidem
   - Se a senha atual está correta
   - Se a nova senha atende aos requisitos

5. Se tudo estiver correto, a senha será alterada
6. Você receberá uma mensagem de confirmação

**Requisitos de Senha:**
- Mínimo de 8 caracteres
- Pelo menos 1 letra
- Pelo menos 1 número
- Pelo menos 1 caractere especial

### 10.4 Ver Informações do Perfil

Na tela de configurações, você pode visualizar:
- Email atual da conta
- Informações básicas do perfil

---

## 11. Dicas e Boas Práticas

### 11.1 Organização de Sprints

**Sugestões de nomenclatura:**
- Use nomes descritivos: "Sprint 23 - Feature Login" é melhor que "Sprint 23"
- Inclua informações relevantes: "Projeto E-commerce - Fase 2"
- Mantenha consistência: "Sprint 23", "Sprint 24", etc.

**Organização temporal:**
- Crie sprints para períodos específicos
- Feche sprints antigas quando não forem mais necessárias
- Use sprints para separar projetos diferentes

### 11.2 Nomenclatura de Cenários

**Títulos claros:**
- ✅ "Login com email e senha válidos"
- ❌ "Teste 1"
- ✅ "Validação de campo obrigatório em formulário de cadastro"
- ❌ "Teste de validação"

**Funcionalidade/Componente:**
- Use nomes consistentes: "Login", "Dashboard", "Cadastro"
- Evite variações: "Login" e "Autenticação" para a mesma funcionalidade
- Seja específico: "Login" é melhor que "Sistema"

### 11.3 Uso de Evidências

**Quando usar:**
- Cenários que falharam (para documentar bugs)
- Fluxos complexos (vídeos são úteis)
- Validações visuais (screenshots)
- Casos de borda ou erros específicos

**Boas práticas:**
- Mantenha arquivos pequenos (< 10MB)
- Use formatos padrão (PNG para imagens, MP4 para vídeos)
- Adicione evidências logo após a execução
- Remova evidências antigas se não forem mais relevantes

### 11.4 Trabalho em Equipe

**Compartilhamento:**
- Todos os membros da equipe podem ver as sprints e cenários
- Use observações para comunicar com a equipe
- Mantenha os status atualizados para que outros vejam o progresso

**Colaboração:**
- Use o campo "Observações" para deixar notas
- Atualize status regularmente
- Revise cenários de outros membros da equipe

### 11.5 Gerenciamento de Status

**Fluxo sugerido:**
1. **Pendente**: Estado inicial ao criar o cenário
2. **Aprovado**: Após execução bem-sucedida
3. **Falhou**: Se encontrar problemas durante a execução

**Boas práticas:**
- Atualize o status imediatamente após executar
- Use "Falhou" apenas quando houver problemas reais
- Mantenha cenários pendentes organizados para facilitar o planejamento

### 11.6 Uso do Dashboard

**Acompanhamento:**
- Acesse o dashboard regularmente para ver métricas
- Use os gráficos para identificar tendências
- Compare sprints diferentes

**Tomada de decisão:**
- Taxa de aprovação baixa pode indicar problemas
- Muitos cenários pendentes podem indicar necessidade de mais recursos
- Distribuição de status ajuda a planejar próximos passos

---

## 12. Resolução de Problemas

### 12.1 Problemas Comuns

#### Não consigo fazer login

**Possíveis causas e soluções:**
1. **Email ou senha incorretos**
   - Verifique se não há espaços antes/depois do email
   - Verifique se a tecla Caps Lock está ativada
   - Use a opção "Mostrar" para verificar a senha digitada

2. **Conta não existe**
   - Certifique-se de ter criado a conta
   - Verifique se está usando o email correto
   - Tente criar uma nova conta

3. **Problemas com "Lembrar-me"**
   - Limpe os cookies do navegador
   - Tente fazer login novamente sem marcar "Lembrar-me"

#### Não recebi o email de recuperação de senha

**Soluções:**
1. Verifique a caixa de spam/lixo eletrônico
2. Aguarde alguns minutos (pode levar até 5 minutos)
3. Verifique se o email está correto
4. Tente novamente após alguns minutos
5. Verifique se o email está cadastrado no sistema

#### Não consigo criar uma conta

**Possíveis causas:**
1. **Email já cadastrado**
   - O sistema informará se o email já existe
   - Use a opção "Esqueci minha senha" se necessário
   - Ou tente fazer login

2. **Senha não atende aos requisitos**
   - Verifique todos os requisitos na lista
   - Certifique-se de que todos os itens estão marcados em verde
   - O botão "Criar conta" só fica habilitado quando tudo está correto

3. **Senhas não coincidem**
   - Verifique se digitou a mesma senha nos dois campos
   - O sistema mostra uma mensagem se as senhas não coincidirem

#### Não consigo criar uma tarefa

**Soluções:**
1. Certifique-se de que uma sprint está selecionada
2. Verifique se o campo de título não está vazio
3. Tente atualizar a página (F5)
4. Verifique sua conexão com a internet

#### Não consigo criar um cenário

**Soluções:**
1. Certifique-se de que uma sprint está selecionada
2. Certifique-se de que uma tarefa está selecionada
3. Verifique se os campos obrigatórios estão preenchidos:
   - Funcionalidade/Componente
   - Título
4. Tente fechar e abrir novamente o formulário

#### Cards de tarefas não abrem o painel de cenários

**Soluções:**
1. Certifique-se de clicar na área do card (não apenas nos botões)
2. Em mobile, o painel pode aparecer como overlay
3. Verifique se há uma tarefa selecionada
4. Tente atualizar a página

#### Gráfico de resumo está vazio

**Explicação:**
- O gráfico só aparece quando há cenários na sprint
- Se não houver cenários, o gráfico não será exibido
- Adicione cenários às tarefas para ver o gráfico

### 12.2 Mensagens de Erro Comuns

#### "Email ou senha incorretos"

- Verifique as credenciais
- Tente fazer login novamente
- Use "Esqueci minha senha" se necessário

#### "E-mail não encontrado" (Recuperação de senha)

- Verifique se o email está correto
- Certifique-se de que a conta foi criada
- Tente criar uma nova conta se necessário

#### "Os campos Funcionalidade/Componente e Título são obrigatórios"

- Preencha ambos os campos antes de salvar
- Verifique se os campos não estão apenas com espaços

#### "Falha ao criar conta"

- Verifique sua conexão com a internet
- Tente novamente após alguns segundos
- Verifique se o email não está já cadastrado

#### "Erro: Nenhuma Sprint ou Tarefa selecionada"

- Selecione uma sprint antes de criar uma tarefa
- Selecione uma tarefa antes de criar um cenário

### 12.3 Problemas Técnicos

#### A página não carrega

**Soluções:**
1. Verifique sua conexão com a internet
2. Atualize a página (F5 ou Ctrl+R)
3. Limpe o cache do navegador
4. Tente usar outro navegador
5. Verifique se o JavaScript está habilitado

#### Funcionalidades não respondem

**Soluções:**
1. Atualize a página (F5)
2. Verifique o console do navegador (F12) para erros
3. Limpe o cache do navegador
4. Tente fazer logout e login novamente

#### Dados não aparecem

**Soluções:**
1. Verifique sua conexão com a internet
2. Aguarde alguns segundos (pode haver latência)
3. Atualize a página
4. Verifique se está logado corretamente

### 12.4 Como Contatar Suporte

Se você encontrar problemas que não foram resolvidos neste manual:

1. **Documente o problema:**
   - O que você estava tentando fazer?
   - Qual mensagem de erro apareceu?
   - Em qual tela você estava?
   - Que navegador está usando?

2. **Capture evidências:**
   - Tire screenshots das mensagens de erro
   - Anote os passos que levaram ao problema

3. **Contate a equipe de suporte:**
   - Entre em contato com o administrador do sistema
   - Ou abra uma issue no repositório do projeto (se aplicável)

---

## 13. Anexos

### 13.1 Glossário de Termos

- **Sprint**: Período de trabalho ou projeto específico contendo tarefas e cenários
- **Tarefa**: Conjunto de cenários de teste relacionados, organizados dentro de uma sprint
- **Cenário de Teste**: Caso de teste individual com passos, resultado esperado e status
- **Status**: Estado atual do cenário (Pendente, Aprovado, Falhou)
- **Evidência**: Imagem ou vídeo que comprova a execução do teste
- **Gherkin**: Formato de documentação de cenários usando Given/When/Then (BDD)
- **Dashboard**: Tela de visualização com métricas e estatísticas
- **Biblioteca**: Sistema de gerenciamento de documentos
- **Azure DevOps**: Plataforma da Microsoft para gerenciamento de projetos
- **CSV**: Formato de arquivo de planilha (valores separados por vírgula)

### 13.2 Requisitos de Senha

A senha deve atender aos seguintes requisitos:
- ✅ Mínimo de 8 caracteres
- ✅ Pelo menos 1 letra (a-z, A-Z)
- ✅ Pelo menos 1 número (0-9)
- ✅ Pelo menos 1 caractere especial (!@#$%^&*()_+-=[]{}|;:,.<>?)

**Exemplos de senhas válidas:**
- `Senha123!`
- `Teste2024@`
- `Minha#Senha1`

**Exemplos de senhas inválidas:**
- `senha` (falta número e especial)
- `12345678` (falta letra e especial)
- `senha123` (falta caractere especial)

### 13.3 Formatos de Arquivo Suportados

**Evidências:**
- Imagens: PNG, JPG, JPEG
- Vídeos: MP4
- Tamanho máximo: 10MB

**Exportação:**
- CSV: Para tarefas e cenários
- PDF: Para documentos
- DOCX: Para documentos Word
- Wiki: Formato Markdown

### 13.4 Navegadores Suportados

O sistema é compatível com:
- Google Chrome (recomendado)
- Mozilla Firefox
- Microsoft Edge
- Safari

**Versões mínimas recomendadas:**
- Chrome 90+
- Firefox 88+
- Edge 90+
- Safari 14+

### 13.5 Atalhos de Teclado

Atualmente, o sistema não possui atalhos de teclado específicos. Todas as ações são realizadas via mouse/toque.

### 13.6 Referências

- **Firebase**: https://firebase.google.com/
- **Azure DevOps**: https://azure.microsoft.com/services/devops/
- **Gherkin/BDD**: https://cucumber.io/docs/gherkin/

---

## Fim do Manual

Este manual cobre todas as funcionalidades principais do ControlQA. Se você tiver dúvidas ou sugestões de melhoria, entre em contato com a equipe de desenvolvimento.

**Versão do Manual:** 1.0  
**Última atualização:** Janeiro 2025  
**Versão do Sistema:** 2.0.0

---

*ControlQA - Sistema de Controle de Cenários de Teste*  
*Desenvolvido para facilitar o gerenciamento de testes de software*

