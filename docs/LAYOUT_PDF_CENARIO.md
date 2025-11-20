# Layout PDF - Cenário de Teste

Este documento descreve o layout melhorado para exportação de PDF dos cenários de teste.

## Arquivo de Exemplo

O arquivo `exemplo-exportacao-pdf-cenario.html` contém um exemplo visual completo do layout proposto para o PDF.

## Características do Layout

### 1. Header (Cabeçalho)
- **Cor de fundo**: Gradiente azul (indigo-600 para indigo-500)
- **Título principal**: "Cenário de Teste" em branco, fonte grande e negrito
- **Subtítulo**: Informações da Sprint e Tarefa
- **Badge**: ID do cenário em destaque

### 2. Seções do Documento

#### Informações Básicas
- Grid de 2 colunas com informações principais:
  - ID do Cenário
  - Status (com badge colorido)
  - Funcionalidade
  - Data de criação

#### Título do Cenário
- Caixa destacada com fundo cinza claro
- Borda esquerda colorida (azul)
- Texto formatado e legível

#### Especificação Gherkin
- Fundo escuro (preto/cinza escuro)
- Fonte monoespaçada (Courier New)
- Palavras-chave (Given, When, Then) destacadas em azul
- Texto em cor clara para contraste

#### Passos de Execução
- Cada passo em um card separado
- Número do passo em círculo colorido
- Label "Ação" ou "Resultado Esperado"
- Texto formatado e espaçado

#### Resultado Esperado
- Mesmo estilo da seção "Título"
- Texto em parágrafos formatados

#### Observações
- Mesmo estilo das seções de texto
- Suporta múltiplos parágrafos

#### Evidências
- Grid responsivo de cards
- Ícone diferenciado por tipo (arquivo/link)
- Nome do arquivo/link truncado se necessário
- Tipo de evidência em label pequeno

### 3. Footer (Rodapé)
- Fundo cinza claro
- Informações do sistema à esquerda
- Numeração de páginas e data de geração à direita

## Cores do Tema

```css
Primary (Azul): #4f46e5 (indigo-600)
Success (Verde): #22c55e (green-500) - Status Aprovado
Danger (Vermelho): #ef4444 (red-500) - Status Falhou
Warning (Amarelo): #eab308 (yellow-500) - Status Pendente
Gray: #6b7280 (gray-500)
Dark: #1f2937 (gray-800)
Light Gray: #f9fafb (gray-50)
```

## Status Badges

- **Aprovado**: Fundo verde claro (#d1fae5), texto verde escuro (#065f46)
- **Falhou**: Fundo vermelho claro (#fee2e2), texto vermelho escuro (#991b1b)
- **Pendente**: Fundo amarelo claro (#fef3c7), texto amarelo escuro (#92400e)

## Estrutura de Páginas

1. **Página 1**: Header + Informações Básicas + Título + Gherkin
2. **Páginas seguintes**: Passos + Resultado Esperado + Observações + Evidências
3. **Footer**: Presente em todas as páginas

## Responsividade

O layout é responsivo e se adapta a diferentes tamanhos de tela:
- Grid de informações: 2 colunas em desktop, 1 coluna em mobile
- Evidências: Grid adaptativo (mínimo 200px por item)

## Como Usar como Referência

1. Abra o arquivo `exemplo-exportacao-pdf-cenario.html` no navegador
2. Use o layout como referência visual para implementar no jsPDF
3. Mantenha as cores, espaçamentos e tipografia consistentes
4. Adapte os elementos HTML para os métodos do jsPDF

## Próximos Passos

1. Atualizar a função `exportarCenarioPDF()` em `script.js`
2. Implementar o header com gradiente (usando retângulos sobrepostos)
3. Criar seções com títulos destacados
4. Formatar o Gherkin com fundo escuro e fonte monoespaçada
5. Criar cards para os passos de execução
6. Implementar grid de evidências
7. Adicionar footer em todas as páginas

## Notas Técnicas

- O jsPDF não suporta gradientes nativamente, mas pode simular usando retângulos sobrepostos
- Fonte monoespaçada pode ser definida usando `doc.setFont('courier', 'normal')`
- Cores devem ser convertidas de hex para RGB para uso no jsPDF
- Espaçamentos devem ser calculados em pontos (pt) para manter proporção A4

