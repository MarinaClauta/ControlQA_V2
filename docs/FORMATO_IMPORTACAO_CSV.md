# Formato de Importação CSV para Cenários de Teste

## Visão Geral

A funcionalidade de importação CSV permite criar múltiplos cenários de teste de uma vez, importando dados de um arquivo CSV.

O sistema suporta dois formatos de CSV:
1. **Formato Simples** - Formato direto com colunas mapeadas
2. **Formato Azure DevOps** - Formato exportado do Azure DevOps (detectado automaticamente)

## Formato Simples

O arquivo CSV deve conter as seguintes colunas (nomes case-insensitive e com acentos opcionais):

### Colunas Obrigatórias

- **funcionalidade** (ou `funcionalidade/componente`, `componente`)
  - Descrição: Identifica a funcionalidade ou componente testado
  - Exemplo: "Login", "Dashboard", "Cadastro de Usuário"

- **titulo** (ou `título`, `title`)
  - Descrição: Título do cenário de teste
  - Exemplo: "Login com email e senha válidos"

### Colunas Opcionais

- **passos** (ou `passo-a-passo`, `passo a passo`, `steps`)
  - Descrição: Passos detalhados para execução do teste
  - Formato: Pode conter quebras de linha (serão preservadas)
  - Exemplo: 
    ```
    1. Acessar a URL https://sistema.com/login
    2. Preencher o campo "Email" com "teste@exemplo.com"
    3. Preencher o campo "Senha" com "senha123"
    4. Clicar no botão "Entrar"
    ```

- **resultadoEsperado** (ou `resultado esperado`, `resultadoesperado`, `expected result`)
  - Descrição: O que deve acontecer após a execução
  - Exemplo: "Usuário é autenticado e redirecionado para o dashboard"

- **gherkin** (ou `gherkin`)
  - Descrição: Documentação no formato BDD (Behavior Driven Development)
  - Exemplo:
    ```
    Feature: Autenticação de Usuário
    Scenario: Login com credenciais válidas
      Given que estou na tela de login
      When preencho email "usuario@teste.com" e senha "senha123"
      And clico no botão "Entrar"
      Then sou redirecionado para o dashboard
    ```

- **status** (ou `status`)
  - Descrição: Status do cenário
  - Valores aceitos: `Pendente`, `Em Progresso`, `Aprovado`, `Falhou`
  - Padrão: `Pendente` (se não especificado)
  - Nota: O sistema aceita variações como "pendente", "aprovado", etc.

- **observacao** (ou `observação`, `observações`, `observacoes`, `notes`, `note`)
  - Descrição: Notas e comentários adicionais
  - Exemplo: "Testado em produção", "Requer ambiente específico"

## Exemplo de Arquivo CSV

```csv
funcionalidade,titulo,passos,resultadoEsperado,status,observacao
Login,Login com credenciais válidas,"1. Acessar /login
2. Preencher email
3. Preencher senha
4. Clicar em Entrar","Usuário autenticado com sucesso",Pendente,Teste inicial
Login,Login com senha incorreta,"1. Acessar /login
2. Preencher email válido
3. Preencher senha incorreta
4. Clicar em Entrar","Mensagem de erro exibida",Pendente,
Dashboard,Visualizar gráficos,"1. Acessar dashboard
2. Verificar gráficos","Gráficos são exibidos corretamente",Aprovado,Testado em produção
```

## Formato Azure DevOps

O sistema detecta automaticamente arquivos CSV exportados do Azure DevOps. O formato esperado contém as seguintes colunas:

- **Work Item Type**: Deve conter "Test Case" para identificar um cenário
- **Title**: Título do cenário de teste
- **Test Step**: Número do passo (1, 2, 3, etc.)
- **Step Action**: Ação a ser executada no passo
- **Step Expected**: Resultado esperado do passo
- **Area Path**: Caminho da área no Azure DevOps (ex: "BMG Money\Bug Busters")
- **Assigned To**: Usuário atribuído ao Test Case (opcional)
- **State**: Status do Test Case (ex: "Design", "Ready", etc.)

### Exemplo de CSV Azure DevOps

```csv
ID,Work Item Type,Title,Test Step,Step Action,Step Expected,Area Path,Assigned To,State
"52788","Test Case","[Decline] Cannot decline due to expired",,,,"BMG Money\Bug Busters","Marina Oliveira <marina.oliveira@moneyprestador.com.br>","Design"
,,,"1","Log in to the Webportal",,,
,,,"2","Navigate to Application Queue",,,
,,,"3","Open an application",,"Application opens",,
```

**Características:**
- Cada Test Case tem uma linha com "Work Item Type" = "Test Case" e "Title"
- Os passos estão em linhas subsequentes com Test Step, Step Action e Step Expected
- A funcionalidade é extraída automaticamente do título (se estiver entre colchetes [Funcionalidade])
- Os passos são combinados automaticamente em um formato legível

## Características do Parser

1. **Detecção Automática**: O sistema detecta automaticamente se o CSV é formato Azure DevOps ou formato simples
2. **Separadores**: Aceita vírgula (`,`) ou ponto e vírgula (`;`) como separador
3. **Aspas**: Campos com vírgulas, quebras de linha ou aspas devem ser envolvidos em aspas duplas
4. **Encoding**: Recomenda-se usar UTF-8 com BOM para compatibilidade com Excel
5. **Linhas Vazias**: Linhas completamente vazias são ignoradas
6. **Case-Insensitive**: Os nomes das colunas não são sensíveis a maiúsculas/minúsculas
7. **Acentos**: Variações com e sem acentos são aceitas (ex: "observação" e "observacao")

## Validação

O sistema valida cada linha do CSV antes de importar:

- ✅ Campos obrigatórios (`funcionalidade` e `titulo`) devem estar preenchidos
- ✅ Status deve ser um dos valores válidos (ou será definido como "Pendente")
- ❌ Linhas com erros são ignoradas e reportadas ao usuário

## Processo de Importação

1. Selecione uma **Sprint** e uma **Tarefa**
2. Clique no botão **"Importar CSV"** no painel de cenários
3. Selecione o arquivo CSV
4. O sistema valida e mostra quantos cenários serão importados
5. Confirme a importação
6. Os cenários são criados automaticamente com IDs únicos
7. Um resumo é exibido mostrando:
   - Quantos cenários foram importados com sucesso
   - Quantos falharam (se houver)
   - Quantas linhas foram ignoradas (dados inválidos)

## Dicas

- **Prepare o CSV**: Use Excel, Google Sheets ou um editor de texto para criar o arquivo
- **Teste com poucos dados**: Comece com 2-3 cenários para testar o formato
- **Verifique os dados**: Certifique-se de que os campos obrigatórios estão preenchidos
- **Use aspas para campos longos**: Campos com quebras de linha ou vírgulas devem estar entre aspas
- **Backup**: Faça backup dos seus dados antes de importar grandes volumes

## Limitações

- Evidências (imagens/vídeos) não podem ser importadas via CSV
- IDs são gerados automaticamente (não podem ser especificados no CSV)
- Campos de data (criadoEm, atualizadoEm) são definidos automaticamente

## Exemplo Completo

Arquivo `cenarios-exemplo.csv`:

```csv
funcionalidade,titulo,passos,resultadoEsperado,gherkin,status,observacao
Login,Login com email válido,"1. Acessar /login
2. Preencher email: teste@exemplo.com
3. Preencher senha: senha123
4. Clicar em 'Entrar'","Usuário é autenticado e redirecionado","Feature: Login
Scenario: Login válido
  Given estou na tela de login
  When preencho credenciais válidas
  Then sou autenticado",Pendente,Teste inicial
Login,Login com senha incorreta,"1. Acessar /login
2. Preencher email válido
3. Preencher senha incorreta
4. Clicar em 'Entrar'","Mensagem de erro é exibida","Feature: Login
Scenario: Login inválido
  Given estou na tela de login
  When preencho senha incorreta
  Then vejo mensagem de erro",Pendente,
Dashboard,Visualizar métricas,"1. Acessar dashboard
2. Verificar seção de métricas","Métricas são exibidas corretamente",,Aprovado,Testado em produção
```

