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