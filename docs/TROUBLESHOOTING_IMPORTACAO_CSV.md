# Troubleshooting - Importação de CSV

## Problema: Cenários não estão sendo importados

Se os cenários não estão sendo criados após a importação, siga estes passos:

### 1. Verificar o Console do Navegador

Abra o Console do navegador (F12 → Console) e procure por mensagens que começam com `[Importação CSV]`:

- `[Importação CSV] Iniciando leitura do arquivo` - Confirma que o arquivo foi selecionado
- `[Importação CSV] CSV parseado, encontrados X cenário(s)` - Mostra quantos cenários foram encontrados
- `[Importação CSV] Processando cenário X/Y` - Mostra o progresso da importação
- `[Importação CSV] ✅ Cenário salvo com sucesso` - Confirma que cada cenário foi salvo
- `[Importação CSV] ❌ Erro ao importar` - Mostra erros específicos

### 2. Verificar Pré-requisitos

Certifique-se de que:
- ✅ Uma **Sprint** está selecionada
- ✅ Uma **Tarefa** está selecionada
- ✅ Você tem **permissão** para criar cenários na tarefa (não é apenas visualizador)
- ✅ Está **autenticado** no sistema

### 3. Verificar Formato do Arquivo

#### Para formato Azure DevOps:
O arquivo deve conter as colunas:
- `Work Item Type` (com valor "Test Case")
- `Title`
- `Test Step`, `Step Action`, `Step Expected` (para os passos)

#### Para formato simples:
O arquivo deve conter pelo menos:
- `funcionalidade` (ou `funcionalidade/componente`, `componente`)
- `titulo` (ou `título`, `title`)

### 4. Problemas Comuns e Soluções

#### Erro: "Nenhum cenário válido encontrado"
**Causa**: Os dados não estão no formato esperado ou campos obrigatórios estão vazios.

**Solução**:
- Verifique se o arquivo tem cabeçalho (primeira linha)
- Verifique se `funcionalidade` e `titulo` estão preenchidos
- Para formato Azure DevOps, verifique se há linhas com `Work Item Type = "Test Case"`

#### Erro: "Você não tem permissão para criar cenários"
**Causa**: Você é apenas visualizador da tarefa/sprint.

**Solução**:
- Peça ao owner da tarefa/sprint para dar permissão de editor
- Ou use uma tarefa/sprint que você é owner

#### Erro: "Sprint não encontrada" ou "Tarefa não encontrada"
**Causa**: A sprint ou tarefa foi deselecionada ou não existe mais.

**Solução**:
- Selecione novamente a sprint e a tarefa
- Certifique-se de que a tarefa existe na sprint selecionada

#### Cenários aparecem como importados mas não aparecem na lista
**Causa**: Pode ser um problema de sincronização ou cache.

**Solução**:
1. Aguarde alguns segundos (a sincronização pode levar tempo)
2. Recarregue a página (F5)
3. Verifique no console se há erros de sincronização
4. Verifique se os cenários foram salvos no banco de dados

### 5. Verificar Dados no Banco

Se os cenários foram salvos mas não aparecem:

1. Abra o Console do navegador (F12)
2. Digite: `appState.getSprint('ID_DA_SPRINT')` (substitua pelo ID real)
3. Verifique se os cenários estão na tarefa

### 6. Logs Detalhados

Para ativar logs mais detalhados:

1. Abra o Console do navegador
2. Digite: `localStorage.setItem('controlqa_debug', 'true')`
3. Recarregue a página
4. Tente importar novamente
5. Os logs mostrarão mais detalhes sobre o processo

### 7. Testar com Arquivo de Exemplo

Use o arquivo `exemplo-importacao-cenarios.csv` na raiz do projeto para testar:

1. Certifique-se de ter uma sprint e tarefa selecionadas
2. Clique em "Importar CSV"
3. Selecione o arquivo `exemplo-importacao-cenarios.csv`
4. Verifique se os cenários são importados

### 8. Verificar Erros Específicos no Console

Procure por erros que não começam com `[Importação CSV]`:
- Erros de rede (falha ao salvar no banco)
- Erros de permissão
- Erros de validação
- Erros de parsing do CSV

### 9. Contatar Suporte

Se nenhuma das soluções acima funcionar:

1. Capture uma screenshot do console com os erros
2. Capture uma screenshot da mensagem de erro (se houver)
3. Envie o arquivo CSV que está tentando importar
4. Informe:
   - Quantos cenários deveriam ser importados
   - Se algum cenário foi importado com sucesso
   - Qual erro específico está aparecendo

## Checklist de Verificação

Antes de reportar um problema, verifique:

- [ ] Console do navegador está aberto (F12)
- [ ] Uma Sprint está selecionada
- [ ] Uma Tarefa está selecionada
- [ ] Você tem permissão de edição na tarefa
- [ ] O arquivo CSV tem o formato correto
- [ ] O arquivo CSV tem dados válidos (funcionalidade e título preenchidos)
- [ ] Não há erros no console do navegador
- [ ] Tentou recarregar a página após a importação

