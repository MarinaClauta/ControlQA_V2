---
name: Corrigir Tela Controle de Horas
overview: Corrigir todos os problemas identificados na tela de Controle de Horas para torná-la totalmente funcional, incluindo correções de sintaxe, lógica de dados, formatação e inicialização.
todos:
  - id: fix-date-format
    content: Criar função formatarDataSimples e usar na renderização da tabela de registros
    status: pending
  - id: fix-modal-display
    content: Remover style inline do modal e corrigir controle de visibilidade via classes CSS
    status: pending
  - id: fix-graphs-data
    content: Corrigir atualizarGraficoEvolucaoHoras para usar parâmetro registros em vez de window.registrosHorasGlobal
    status: pending
  - id: fix-totals-calculation
    content: Ajustar calcularTotaisHoras para calcular métricas usando todos os registros, mantendo filtros apenas para tabela
    status: pending
  - id: improve-initialization
    content: Garantir inicialização correta de gráficos e verificações de DOM quando view é aberta
    status: pending
  - id: add-error-handling
    content: Adicionar verificações de null/undefined e melhorar tratamento de erros nas funções principais
    status: pending
---

#Correção da Tela Controle de Horas

## Problemas Identificados

1. **Formatação de Data**: A função `formatarData` inclui hora/minuto, mas para datas de registros precisamos apenas da data
2. **Modal Display**: Conflito entre `style="display: none;"` inline e JavaScript
3. **Gráficos usando dados errados**: `atualizarGraficoEvolucaoHoras` usa `window.registrosHorasGlobal` em vez do parâmetro
4. **Cálculo de totais**: Lógica de cálculo pode estar usando dados filtrados quando deveria usar todos os registros para métricas
5. **Inicialização**: Garantir que gráficos sejam atualizados quando a view é aberta

## Arquivos a Modificar

- [script.js](script.js): Correções nas funções de controle de horas
- [index.html](index.html): Correção do modal

## Implementação

### 1. Corrigir formatação de data em `renderizarRegistrosHoras`

- Criar função auxiliar `formatarDataSimples` para formatar apenas data (sem hora)
- Usar essa função na renderização da tabela

### 2. Corrigir modal display

- Remover `style="display: none;"` inline do HTML
- Usar apenas classes CSS para controle de visibilidade

### 3. Corrigir gráficos

- Modificar `atualizarGraficoEvolucaoHoras` para usar o parâmetro `registros` em vez de `window.registrosHorasGlobal`
- Garantir que gráficos sejam atualizados com dados corretos

### 4. Corrigir cálculo de totais

- Ajustar `calcularTotaisHoras` para calcular métricas (hoje, semana, mês) usando todos os registros
- Manter filtros apenas para a tabela de exibição

### 5. Melhorar inicialização

- Garantir que gráficos sejam inicializados quando a view é aberta
- Adicionar verificação de elementos DOM antes de usar