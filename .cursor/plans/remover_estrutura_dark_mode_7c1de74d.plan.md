---
name: Remover estrutura Dark Mode
overview: Remover completamente toda a estrutura de Dark Mode do projeto, incluindo ThemeService, variáveis CSS do dark mode, toggle nas configurações, configuração do Tailwind e documentação relacionada. Manter apenas o tema light fixo.
todos:
  - id: "1"
    content: Deletar arquivo ThemeService.js e documentação relacionada ao dark mode
    status: pending
  - id: "2"
    content: Remover bloco :root[data-theme="dark"] e simplificar variáveis CSS em src/input.css
    status: pending
  - id: "3"
    content: Remover darkMode do tailwind.config.js
    status: pending
  - id: "4"
    content: Remover import, inicialização e referências ao ThemeService em script.js
    status: pending
  - id: "5"
    content: Remover seção de toggle de tema nas configurações em index.html
    status: pending
  - id: "6"
    content: Verificar e remover referências restantes a dark mode em todo o projeto
    status: pending
    dependencies:
      - "1"
      - "2"
      - "3"
      - "4"
      - "5"
---

# Remoçã

o Completa da Estrutura de Dark Mode

## Objetivo

Remover toda a estrutura de Dark Mode do projeto, mantendo apenas o tema light fixo. Isso inclui remover o ThemeService, variáveis CSS do dark mode, toggle nas configurações, configuração do Tailwind e toda documentação relacionada.

## Componentes a Remover

### 1. Arquivos a Deletar

- `js/services/ThemeService.js` - Serviço completo de gerenciamento de tema
- `docs/GUIA_DARK_MODE_TAILWIND.md` - Documentação sobre dark mode
- `docs/EXEMPLO_COMPONENTE_DARK_MODE.md` - Exemplos de componentes dark mode
- `docs/RESUMO_DARK_MODE.md` - Resumo da implementação dark mode

### 2. Modificações em `src/input.css`

- Remover todo o bloco `:root[data-theme="dark"]`
- Manter apenas `:root[data-theme="light"]` e `:root:not([data-theme])`
- Remover referências a `data-theme` se não forem mais necessárias
- Simplificar variáveis CSS para usar apenas valores do tema light

### 3. Modificações em `tailwind.config.js`

- Remover `darkMode: 'class'`
- Manter as cores de tema (elas ainda funcionam com variáveis CSS do tema light)

### 4. Modificações em `script.js`

- Remover import do ThemeService
- Remover inicialização do ThemeService
- Remover função `updateThemeToggleUI()`
- Remover event listener do toggle de tema
- Remover referências a `window.themeService`
- Remover chamadas a `loadFromFirestore()` relacionadas ao tema

### 5. Modificações em `index.html`

- Remover seção completa de toggle de tema nas configurações
- Remover elementos relacionados ao tema (ícones, labels, toggle switch)
- Garantir que não há referências a `data-theme="dark"` ou classe `dark`

### 6. Verificações Adicionais

- Verificar se há referências a `data-theme` em outros arquivos
- Verificar se há classes `dark:` do Tailwind sendo usadas
- Garantir que todas as variáveis CSS apontam para valores do tema light

## Arquivos a Modificar

1. **`src/input.css`**

- Remover bloco `:root[data-theme="dark"]` completo
- Simplificar variáveis para usar apenas tema light

2. **`tailwind.config.js`**

- Remover linha `darkMode: 'class'`

3. **`script.js`**

- Remover import do ThemeService
- Remover inicialização e referências ao ThemeService
- Remover funções relacionadas ao toggle de tema

4. **`index.html`**

- Remover seção de configuração de tema
- Remover elementos do toggle

5. **Arquivos a deletar:**

- `js/services/ThemeService.js`
- `docs/GUIA_DARK_MODE_TAILWIND.md`
- `docs/EXEMPLO_COMPONENTE_DARK_MODE.md`