---
name: Corrigir visibilidade tema escuro
overview: Corrigir todos os problemas de visibilidade no tema escuro, especialmente títulos que estão cinza e apagados, substituindo cores hardcoded por variáveis CSS e garantindo contraste adequado em todos os elementos.
todos: []
---

# Corre

ção de Visibilidade no Tema Escuro

## Problema Identificado

Os títulos e vários elementos estão usando classes `text-gray-*` hardcoded do Tailwind, que não se adaptam ao tema escuro, deixando o texto apagado e difícil de ler.

## Estratégia de Correção

1. **Adicionar variável CSS para títulos** - Criar `--color-text-heading` para garantir contraste adequado
2. **Substituir classes text-gray em títulos** - Trocar todas as ocorrências de `text-gray-*` em h1, h2, h3 por variáveis CSS
3. **Corrigir elementos secundários** - Ajustar labels, textos secundários e outros elementos com baixo contraste
4. **Adicionar regras CSS globais** - Garantir que todos os títulos usem as variáveis corretas

## Arquivos a Modificar

### 1. `src/input.css`

- Adicionar variável `--color-text-heading` para tema claro e escuro
- Adicionar regras CSS globais para h1, h2, h3, h4, h5, h6
- Garantir que títulos tenham contraste adequado no tema escuro

### 2. `index.html`

- Substituir `text-gray-900` em h1 de login por variável CSS
- Substituir `text-gray-800` em h2 de signup/forgot/reset por variável CSS
- Substituir `text-gray-700` em labels por variável CSS
- Substituir `text-gray-500` e `text-gray-600` em textos secundários por variáveis CSS
- Corrigir tela de login, signup, forgot password, reset password
- Corrigir gerador de usuários

### 3. `script.js`

- Substituir `text-gray-800`, `text-gray-700`, `text-gray-500`, `text-gray-400` por variáveis CSS
- Corrigir elementos gerados dinamicamente:
- Cards de sprint
- Cards de cenário
- Cards de tarefa
- Biblioteca de documentos
- Evidências
- Modais
- Formulários

### 4. `tailwind.config.js`

- Adicionar cor `theme-text-heading` para uso com classes Tailwind

## Detalhamento das Correções

### Variáveis CSS (src/input.css)

```css
:root[data-theme="light"] {
    --color-text-heading: rgb(55, 53, 47); /* Mantém escuro no tema claro */
}

:root[data-theme="dark"] {
    --color-text-heading: rgba(255, 255, 255, 0.95); /* Branco quase puro no tema escuro */
}
```



### Regras Globais (src/input.css)

```css
/* Títulos - sempre com bom contraste */
h1, h2, h3, h4, h5, h6 {
    color: var(--color-text-heading) !important;
}

/* Headers dentro de cards e containers */
.card h1, .card h2, .card h3,
.sprint-card h1, .sprint-card h2, .sprint-card h3,
.cenario-card h1, .cenario-card h2, .cenario-card h3 {
    color: var(--color-text-heading) !important;
}
```



### Substituições em index.html

- `text-gray-900` → `style="color: var(--color-text-heading);"`
- `text-gray-800` → `style="color: var(--color-text-heading);"` (títulos) ou `style="color: var(--color-text);"` (texto normal)
- `text-gray-700` → `style="color: var(--color-text);"`
- `text-gray-600` → `style="color: var(--color-text-secondary);"`
- `text-gray-500` → `style="color: var(--color-text-secondary);"`
- `text-gray-400` → `style="color: var(--color-text-tertiary);"`

### Substituições em script.js

Padrões a substituir:

- `text-gray-800` em títulos → `style="color: var(--color-text-heading);"`
- `text-gray-700` → `style="color: var(--color-text);"`
- `text-gray-500` → `style="color: var(--color-text-secondary);"`
- `text-gray-400` → `style="color: var(--color-text-tertiary);"`

## Checklist de Verificação

- [ ] Variável `--color-text-heading` adicionada em ambos os temas
- [ ] Regras CSS globais para títulos adicionadas
- [ ] Tela de login corrigida
- [ ] Tela de signup corrigida
- [ ] Tela de forgot password corrigida
- [ ] Tela de reset password corrigida
- [ ] Gerador de usuários corrigido
- [ ] Cards de sprint corrigidos
- [ ] Cards de cenário corrigidos
- [ ] Cards de tarefa corrigidos
- [ ] Biblioteca de documentos corrigida
- [ ] Modais corrigidos
- [ ] Formulários corrigidos