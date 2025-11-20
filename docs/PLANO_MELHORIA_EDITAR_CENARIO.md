# Plano de Melhoria: Layout da Tela de Editar Cenário de Teste

## 1. Objetivo
Melhorar a experiência do usuário na tela de edição de cenários de teste, tornando-a mais intuitiva, organizada e visualmente atraente, seguindo os princípios de design do Notion.

## 2. Problemas Identificados na Versão Atual

### 2.1 Organização Visual
- **Problema**: Todos os campos estão em seções separadas, ocupando muito espaço vertical
- **Impacto**: Usuário precisa fazer muito scroll para acessar todas as informações
- **Solução**: Agrupar campos relacionados e usar layout em colunas quando apropriado

### 2.2 Hierarquia de Informações
- **Problema**: Não há diferenciação clara entre campos obrigatórios e opcionais
- **Impacto**: Usuário pode não saber quais campos são essenciais
- **Solução**: Destacar campos obrigatórios visualmente e agrupá-los no topo

### 2.3 Gerenciamento de Evidências
- **Problema**: Área de evidências ocupa muito espaço e não é muito visual
- **Impacto**: Dificulta visualização rápida das evidências anexadas
- **Solução**: Criar uma galeria visual de evidências com preview de imagens

### 2.4 Campos de Texto Longo
- **Problema**: Textareas para Gherkin, Passos e Resultado têm altura fixa
- **Impacto**: Dificulta edição de textos longos
- **Solução**: Implementar textareas expansíveis e com contador de caracteres

### 2.5 Status e Metadados
- **Problema**: Status está misturado com observações
- **Impacto**: Não há destaque visual para o status atual
- **Solução**: Criar um card de status destacado com badge colorido

### 2.6 Responsividade
- **Problema**: Layout pode não funcionar bem em tablets
- **Impacto**: Experiência degradada em dispositivos menores
- **Solução**: Melhorar breakpoints e reorganização de elementos

## 3. Melhorias Propostas

### 3.1 Layout em Duas Colunas (Desktop)
- **Coluna Esquerda (70%)**: Campos principais do cenário
- **Coluna Direita (30%)**: Metadados, status e ações rápidas

### 3.2 Seções Colapsáveis
- Permitir que usuário colapse/expanda seções menos usadas
- Estado de colapso salvo localmente (localStorage)

### 3.3 Card de Status Destacado
- Badge grande e colorido mostrando status atual
- Mudança rápida de status via dropdown ou botões

### 3.4 Galeria de Evidências
- Grid de thumbnails para imagens
- Preview em modal ao clicar
- Drag & drop para reordenar

### 3.5 Editor Gherkin Melhorado
- Syntax highlighting básico
- Botões de template rápido (Given/When/Then)
- Validação visual de sintaxe

### 3.6 Indicadores Visuais
- Contador de caracteres em campos de texto
- Indicador de campos obrigatórios não preenchidos
- Feedback visual ao salvar

### 3.7 Barra de Ações Fixa
- Botões Salvar/Cancelar fixos no rodapé
- Indicador de mudanças não salvas
- Atalhos de teclado (Ctrl+S para salvar)

## 4. Estrutura do Novo Layout

```
┌─────────────────────────────────────────────────────────────┐
│ Header (Breadcrumb + Título + Botão Excluir)                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌──────────────────────────┐  ┌─────────────────────────┐ │
│ │ COLUNA PRINCIPAL (70%)   │  │ SIDEBAR (30%)            │ │
│ │                          │  │                          │ │
│ │ 1. Informações Básicas   │  │ • Status (Card Grande)   │ │
│ │    - ID (readonly)       │  │ • ID do Cenário          │ │
│ │    - Funcionalidade *    │  │ • Criado em / Atualizado│ │
│ │    - Título *            │  │ • Ações Rápidas          │ │
│ │                          │  │   - Duplicar Cenário    │ │
│ │ 2. Gherkin (BDD)         │  │   - Exportar            │ │
│ │    - Editor expandível   │  │                          │ │
│ │    - Botões template     │  │                          │ │
│ │                          │  │                          │ │
│ │ 3. Detalhes Execução     │  │                          │ │
│ │    - Passo-a-passo       │  │                          │ │
│ │    - Resultado Esperado  │  │                          │ │
│ │                          │  │                          │ │
│ │ 4. Observações           │  │                          │ │
│ │    - Campo de texto      │  │                          │ │
│ │                          │  │                          │ │
│ │ 5. Evidências            │  │                          │ │
│ │    - Galeria de imagens  │  │                          │ │
│ │    - Upload drag & drop  │  │                          │ │
│ │    - Links de evidência  │  │                          │ │
│ │                          │  │                          │ │
│ └──────────────────────────┘  └─────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Barra de Ações Fixa (Salvar / Cancelar)                │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 5. Detalhamento das Melhorias

### 5.1 Header Melhorado
- **Breadcrumb interativo**: Links clicáveis para Sprint e Tarefa
- **Título editável inline**: Possibilidade de editar título diretamente no header
- **Menu de ações**: Dropdown com opções (Duplicar, Exportar, Histórico)

### 5.2 Card de Status
- **Visual grande e colorido**: Badge de 80x80px com cor do status
- **Mudança rápida**: Dropdown ou botões de ação rápida
- **Histórico de mudanças**: Mostrar quando e quem mudou o status

### 5.3 Editor Gherkin
- **Syntax highlighting**: Destaque para palavras-chave (Given, When, Then)
- **Botões de template**: 
  - "Adicionar Given"
  - "Adicionar When"
  - "Adicionar Then"
- **Validação**: Indicador visual se sintaxe está correta

### 5.4 Galeria de Evidências
- **Grid responsivo**: 2-3 colunas em desktop, 1 em mobile
- **Thumbnails**: Preview de imagens (100x100px)
- **Modal de preview**: Visualização em tela cheia ao clicar
- **Reordenação**: Drag & drop para alterar ordem
- **Ações por item**: Remover, baixar, abrir em nova aba

### 5.5 Campos de Texto Melhorados
- **Auto-expansão**: Textareas crescem conforme conteúdo
- **Contador de caracteres**: Mostrar quantos caracteres foram digitados
- **Placeholder inteligente**: Exemplos contextuais baseados no campo

### 5.6 Validação Visual
- **Indicadores em tempo real**: 
  - ✓ Verde para campos válidos
  - ⚠ Amarelo para campos com aviso
  - ✗ Vermelho para campos inválidos
- **Mensagens de erro contextuais**: Aparecem abaixo do campo

### 5.7 Barra de Ações Fixa
- **Sticky footer**: Sempre visível ao fazer scroll
- **Indicador de mudanças**: Badge mostrando "X mudanças não salvas"
- **Atalhos**: 
  - Ctrl+S: Salvar
  - Esc: Cancelar
  - Ctrl+Z: Desfazer (se implementado)

## 6. Melhorias de UX

### 6.1 Feedback Imediato
- **Salvamento automático**: Salvar rascunho a cada 30 segundos
- **Notificações**: Toast notifications para ações (salvo, erro, etc.)
- **Loading states**: Indicadores de carregamento durante operações

### 6.2 Navegação
- **Atalhos de teclado**: Navegação entre campos com Tab
- **Foco inteligente**: Auto-focus no primeiro campo vazio ao criar novo cenário
- **Scroll suave**: Scroll automático para campos com erro

### 6.3 Acessibilidade
- **Labels descritivos**: Todos os campos com labels claros
- **ARIA labels**: Atributos para leitores de tela
- **Contraste**: Garantir contraste adequado em todos os elementos
- **Foco visível**: Indicadores claros de foco em elementos interativos

## 7. Implementação Técnica

### 7.1 Estrutura HTML
- Usar CSS Grid para layout de duas colunas
- Componentes modulares e reutilizáveis
- IDs e classes semânticas

### 7.2 Estilos
- Manter paleta de cores do Notion
- Usar Tailwind CSS para utilitários
- CSS customizado para componentes específicos

### 7.3 JavaScript
- Event listeners para seções colapsáveis
- Validação em tempo real
- Auto-save com debounce
- Drag & drop para evidências

### 7.4 Responsividade
- Breakpoints:
  - Mobile: < 768px (layout single column)
  - Tablet: 768px - 1024px (layout adaptativo)
  - Desktop: > 1024px (layout duas colunas)

## 8. Checklist de Implementação

### Fase 1: Estrutura Base
- [ ] Criar layout de duas colunas
- [ ] Implementar header melhorado
- [ ] Criar card de status destacado
- [ ] Reorganizar campos principais

### Fase 2: Componentes Interativos
- [ ] Implementar seções colapsáveis
- [ ] Criar galeria de evidências
- [ ] Melhorar editor Gherkin
- [ ] Adicionar contadores de caracteres

### Fase 3: Funcionalidades Avançadas
- [ ] Auto-save de rascunhos
- [ ] Validação em tempo real
- [ ] Atalhos de teclado
- [ ] Drag & drop de evidências

### Fase 4: Polimento
- [ ] Melhorar responsividade
- [ ] Adicionar animações sutis
- [ ] Testar acessibilidade
- [ ] Otimizar performance

## 9. Métricas de Sucesso

### 9.1 Métricas Quantitativas
- **Tempo de preenchimento**: Reduzir em 20%
- **Taxa de conclusão**: Aumentar em 15%
- **Erros de validação**: Reduzir em 30%
- **Tempo de scroll**: Reduzir em 40%

### 9.2 Métricas Qualitativas
- **Satisfação do usuário**: Pesquisa após implementação
- **Facilidade de uso**: Testes de usabilidade
- **Feedback visual**: Avaliação de clareza

## 10. Próximos Passos

1. **Revisar plano com stakeholders**
2. **Criar mockup/protótipo HTML**
3. **Validar com usuários**
4. **Implementar em fases**
5. **Testar e iterar**
6. **Documentar mudanças**

## 11. Referências

- Design System do Notion
- Material Design Guidelines
- WCAG 2.1 Accessibility Guidelines
- Best Practices de Formulários Web

