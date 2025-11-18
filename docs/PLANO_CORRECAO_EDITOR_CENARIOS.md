# Plano de Correção - Editor de Cenários Sobreposto pelo Menu

## 📋 Resumo

Este documento detalha o problema identificado onde a tela de editor de cenários está sendo sobreposta pelo menu/sidebar de navegação e as correções necessárias.

---

## 🔍 Problema Identificado

### Sintoma
O editor de cenários (`view-editar-cenario`) está sendo sobreposto pelo sidebar de navegação (`sidebar-navigation`) quando visualizado em desktop.

### Causa Raiz
A seção `view-editar-cenario` não possui as classes de posicionamento necessárias para compensar o espaço ocupado pelo sidebar fixo, diferentemente das outras views do sistema.

### Comparação com Outras Views

**Views que funcionam corretamente:**
- `view-cenarios`: `pt-16 lg:pt-0 lg:pl-64`
- `view-dashboard`: `pt-16 lg:pt-0 lg:pl-64`
- `view-biblioteca-documentos`: `pt-16 lg:pt-0 lg:pl-64`
- `view-editor-documentos`: `pt-16 lg:pt-0 lg:pl-64`

**View com problema:**
- `view-editar-cenario`: Apenas `min-h-screen hidden` (sem padding para compensar sidebar)

### Estrutura do Sidebar

```html
<aside id="sidebar-navigation" class="fixed top-0 left-0 z-40 w-64 h-screen ...">
```

- **Posição**: `fixed` (fixo na tela)
- **Largura**: `w-64` (256px)
- **Z-index**: `z-40`
- **Visibilidade**: Visível em desktop (`sm:translate-x-0`)

---

## ✅ Solução

### Correção Principal

Adicionar as classes de posicionamento adequadas à seção `view-editar-cenario` para compensar o espaço do sidebar.

### Alterações Necessárias

#### 1. HTML (`index.html`)

**Localização**: Linha ~774

**ANTES:**
```html
<section id="view-editar-cenario" class="min-h-screen hidden" style="background: rgba(242, 241, 238, 0.6);">
```

**DEPOIS:**
```html
<section id="view-editar-cenario" class="pt-16 lg:pt-0 lg:pl-64 hidden min-h-screen" style="background: rgba(242, 241, 238, 0.6);">
```

**Explicação das classes:**
- `pt-16`: Padding-top de 4rem (64px) para mobile (compensa header fixo)
- `lg:pt-0`: Remove padding-top em desktop (lg breakpoint)
- `lg:pl-64`: Padding-left de 16rem (256px) em desktop para compensar sidebar fixo
- `min-h-screen`: Mantém altura mínima da tela
- `hidden`: Mantém oculto por padrão

---

## 📝 Detalhamento da Correção

### 1. Estrutura HTML Corrigida

```html
<!-- View: Editar Cenário -->
<section id="view-editar-cenario" class="pt-16 lg:pt-0 lg:pl-64 hidden min-h-screen" style="background: rgba(242, 241, 238, 0.6);">
    <!-- Header Estilo Notion -->
    <header class="bg-white border-b px-6 py-4 flex-shrink-0" style="border-color: rgba(55, 53, 47, 0.09);">
        <!-- ... conteúdo do header ... -->
    </header>
    
    <div class="max-w-4xl mx-auto px-6 py-6">
        <!-- ... conteúdo do formulário ... -->
    </div>
</section>
```

### 2. Comportamento Responsivo

#### Mobile (< 1024px)
- `pt-16`: Adiciona padding-top para compensar header fixo (se existir)
- Sem `lg:pl-64`: Sidebar está oculto/sobreposto em mobile

#### Desktop (≥ 1024px)
- `lg:pt-0`: Remove padding-top (header não é fixo ou está integrado)
- `lg:pl-64`: Adiciona padding-left de 256px para compensar sidebar fixo de 256px

### 3. Z-index e Camadas

**Hierarquia de z-index:**
- Sidebar: `z-40`
- Modais: `z-50`
- Editor de Cenários: Não precisa de z-index específico (está no fluxo normal)

O editor não precisa de z-index porque o sidebar está fixo à esquerda e o conteúdo do editor deve fluir ao lado dele, não sobre ele.

---

## 🔧 Implementação

### Passo 1: Atualizar HTML

**Arquivo**: `index.html`
**Linha**: ~774

**Ação**: Adicionar classes `pt-16 lg:pt-0 lg:pl-64` à seção `view-editar-cenario`

### Passo 2: Verificar JavaScript

**Arquivo**: `script.js`

**Verificação**: Confirmar que a função `abrirViewCenario` não interfere com o posicionamento.

**Status**: ✅ Não requer alterações - a função apenas mostra/oculta a view, não modifica classes de posicionamento.

### Passo 3: Testes

#### Teste 1: Desktop (≥ 1024px)
- [ ] Abrir editor de cenários
- [ ] Verificar que o conteúdo não está sobreposto pelo sidebar
- [ ] Verificar que há espaço adequado à esquerda (256px)
- [ ] Verificar que o header está visível e não cortado
- [ ] Verificar que o formulário está totalmente visível

#### Teste 2: Tablet (768px - 1023px)
- [ ] Abrir editor de cenários
- [ ] Verificar que o conteúdo está visível
- [ ] Verificar que não há sobreposição (sidebar deve estar oculto ou sobreposto)

#### Teste 3: Mobile (< 768px)
- [ ] Abrir editor de cenários
- [ ] Verificar que o conteúdo está visível
- [ ] Verificar padding-top adequado (se houver header fixo)
- [ ] Verificar que não há sobreposição

---

## 🎨 Considerações de Design

### Alinhamento com Outras Views

A correção garante que o editor de cenários tenha o mesmo comportamento visual das outras views do sistema:

1. **Consistência Visual**: Todas as views principais têm o mesmo padding-left em desktop
2. **Navegação Consistente**: O sidebar sempre ocupa o mesmo espaço
3. **Responsividade Uniforme**: Comportamento consistente em diferentes tamanhos de tela

### Espaçamento Adequado

- **Desktop**: 256px de padding-left garante que o conteúdo não fique sobreposto
- **Mobile**: Padding-top garante espaço para header (se aplicável)
- **Conteúdo Centralizado**: `max-w-4xl mx-auto` mantém o conteúdo centralizado e legível

---

## 📊 Comparação Visual

### Antes (Problema)
```
┌─────────────────────────────────────┐
│ Sidebar (256px) │ Editor (sobreposto)│
│                 │                    │
│                 │ [Conteúdo cortado] │
└─────────────────────────────────────┘
```

### Depois (Corrigido)
```
┌─────────────────────────────────────┐
│ Sidebar │ Espaço │ Editor           │
│ (256px) │ (256px)│                  │
│         │        │ [Conteúdo visível]│
└─────────────────────────────────────┘
```

---

## ✅ Checklist de Implementação

### Fase 1: Correção HTML
- [ ] Localizar seção `view-editar-cenario` no `index.html`
- [ ] Adicionar classes `pt-16 lg:pt-0 lg:pl-64`
- [ ] Verificar que a ordem das classes está correta
- [ ] Salvar alterações

### Fase 2: Testes Visuais
- [ ] Testar em desktop (≥ 1024px)
- [ ] Testar em tablet (768px - 1023px)
- [ ] Testar em mobile (< 768px)
- [ ] Verificar que não há regressões em outras funcionalidades

### Fase 3: Validação Funcional
- [ ] Abrir editor de cenários a partir do painel de cenários
- [ ] Abrir editor de cenários a partir de um card de tarefa
- [ ] Verificar que todos os campos estão acessíveis
- [ ] Verificar que o scroll funciona corretamente
- [ ] Verificar que os botões estão visíveis e clicáveis

### Fase 4: Validação Cross-browser
- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari
- [ ] Opera

---

## 🐛 Possíveis Problemas e Soluções

### Problema 1: Conteúdo ainda sobreposto
**Causa**: Cache do navegador ou classes não aplicadas corretamente
**Solução**: 
- Limpar cache do navegador
- Verificar que as classes foram adicionadas corretamente
- Verificar que não há CSS customizado sobrescrevendo

### Problema 2: Espaçamento excessivo em mobile
**Causa**: `pt-16` pode ser muito em alguns dispositivos
**Solução**: 
- Verificar se há header fixo em mobile
- Ajustar `pt-16` para `pt-12` ou `pt-8` se necessário

### Problema 3: Conteúdo muito estreito em desktop
**Causa**: `max-w-4xl` pode ser limitante com o padding
**Solução**: 
- Verificar se o conteúdo está legível
- Considerar aumentar `max-w-4xl` para `max-w-5xl` se necessário

---

## 📝 Notas Técnicas

### Breakpoints Tailwind
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

### Largura do Sidebar
- **Desktop**: 256px (`w-64` = 16rem = 256px)
- **Mobile**: Oculto ou sobreposto

### Padding Classes
- `pt-16`: padding-top: 4rem (64px)
- `lg:pt-0`: padding-top: 0 (em desktop)
- `lg:pl-64`: padding-left: 16rem (256px em desktop)

---

## 🚀 Próximos Passos

1. ✅ Implementar correção HTML
2. ✅ Testar em diferentes tamanhos de tela
3. ✅ Validar funcionalidades
4. ✅ Documentar alterações
5. ✅ Verificar se há outras views com problema similar

---

## 📚 Referências

- **Outras views corrigidas**: `view-cenarios`, `view-dashboard`, `view-biblioteca-documentos`, `view-editor-documentos`
- **Sidebar**: `sidebar-navigation` (linha ~319)
- **Documentação Tailwind**: https://tailwindcss.com/docs

---

**Última atualização**: 2025-01-XX
**Versão**: 1.0.0
**Status**: Pronto para implementação

