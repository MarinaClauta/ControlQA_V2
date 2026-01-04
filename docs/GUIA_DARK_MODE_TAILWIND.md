# Guia de Dark Mode com Tailwind CSS

Este guia explica como usar o modo escuro no projeto, integrando Tailwind CSS com variáveis CSS customizadas.

## 📋 Visão Geral

O projeto usa uma abordagem híbrida:
- **Variáveis CSS** para cores customizadas que se adaptam ao tema
- **Classes Tailwind** (`dark:`) para estilos utilitários quando necessário
- **Sistema de tema** gerenciado pelo `ThemeService`

## 🎨 Configuração

### Tailwind Config (`tailwind.config.js`)

```javascript
export default {
  darkMode: 'class', // Usa classe para dark mode
  theme: {
    extend: {
      colors: {
        // Cores de tema usando variáveis CSS
        'theme-bg': 'var(--color-bg)',
        'theme-text': 'var(--color-text)',
        // ... outras cores
      },
    },
  },
}
```

### Variáveis CSS (`src/input.css`)

As variáveis CSS são definidas para ambos os temas:

```css
:root[data-theme="light"] {
    --color-bg: #ffffff;
    --color-text: rgb(55, 53, 47);
    /* ... */
}

:root[data-theme="dark"] {
    --color-bg: #1a1a1a;
    --color-text: rgba(255, 255, 255, 0.9);
    /* ... */
}
```

## 🚀 Como Usar

### 1. Usando Variáveis CSS (Recomendado)

Para a maioria dos casos, use variáveis CSS com `style` inline ou classes utilitárias:

```html
<!-- Background -->
<div style="background: var(--color-bg);">
  Conteúdo
</div>

<!-- Texto -->
<p style="color: var(--color-text);">Texto normal</p>
<h1 style="color: var(--color-text-heading);">Título</h1>

<!-- Border -->
<div style="border: 1px solid var(--color-border);">
  Card
</div>
```

### 2. Usando Classes Tailwind com Variáveis

Você pode usar as classes customizadas do Tailwind:

```html
<div class="bg-theme text-theme border-theme">
  Conteúdo com tema
</div>

<h1 class="text-theme-text-heading">
  Título com cor de heading
</h1>
```

### 3. Usando Classes `dark:` do Tailwind

Para casos específicos onde você precisa de estilos diferentes no dark mode:

```html
<!-- Exemplo: Mudar cor de fundo no dark mode -->
<div class="bg-white dark:bg-gray-800">
  Conteúdo
</div>

<!-- Exemplo: Mudar cor de texto -->
<p class="text-gray-900 dark:text-gray-100">
  Texto adaptativo
</p>

<!-- Exemplo: Esconder/mostrar elementos -->
<div class="hidden dark:block">
  Visível apenas no dark mode
</div>
```

### 4. Combinando Abordagens

Você pode combinar variáveis CSS com classes Tailwind:

```html
<div 
  class="p-4 rounded-lg dark:shadow-lg"
  style="background: var(--color-bg); color: var(--color-text);"
>
  Card com tema customizado e sombra no dark mode
</div>
```

## 📝 Exemplos Práticos

### Card com Tema

```html
<div 
  class="rounded-lg p-6 shadow-sm transition-all"
  style="
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    color: var(--color-text);
  "
>
  <h2 style="color: var(--color-text-heading);">Título do Card</h2>
  <p style="color: var(--color-text-secondary);">Descrição</p>
</div>
```

### Botão com Hover

```html
<button
  class="px-4 py-2 rounded-lg transition-colors"
  style="
    background: var(--color-bg-hover);
    color: var(--color-text);
  "
  onmouseover="this.style.background='var(--color-bg-hover)'; this.style.opacity='0.8'"
  onmouseout="this.style.background='var(--color-bg-hover)'; this.style.opacity='1'"
>
  Clique aqui
</button>
```

### Input com Focus

```html
<input
  type="text"
  class="w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2"
  style="
    border-color: var(--color-border);
    color: var(--color-text);
    background: var(--color-bg);
  "
  onfocus="this.style.borderColor='var(--color-action-primary)'"
  onblur="this.style.borderColor='var(--color-border-hover)'"
/>
```

## 🎯 Boas Práticas

### ✅ Faça

1. **Use variáveis CSS** para cores principais (background, text, border)
2. **Use classes Tailwind** para espaçamento, layout e utilitários
3. **Combine ambos** quando necessário
4. **Teste em ambos os temas** (light e dark)

### ❌ Evite

1. **Não use cores hardcoded** como `rgb(55, 53, 47)` ou `#ffffff`
2. **Não misture** `data-theme` com `dark:` sem necessidade
3. **Não esqueça** de testar a transição entre temas

## 🔄 Alternando o Tema

O tema é gerenciado pelo `ThemeService`:

```javascript
// Alternar tema
await window.themeService.toggleTheme();

// Definir tema específico
await window.themeService.setTheme('dark');
await window.themeService.setTheme('light');

// Obter tema atual
const currentTheme = window.themeService.getTheme();
```

## 🎨 Cores Disponíveis

### Backgrounds
- `--color-bg`: Background principal
- `--color-bg-secondary`: Background secundário
- `--color-bg-hover`: Background para hover

### Textos
- `--color-text`: Texto principal
- `--color-text-secondary`: Texto secundário
- `--color-text-tertiary`: Texto terciário
- `--color-text-heading`: Texto de títulos (h1-h6)

### Bordas
- `--color-border`: Borda padrão
- `--color-border-hover`: Borda no hover

### Ações
- `--color-action-primary`: Cor primária (botões principais)
- `--color-action-danger`: Cor de perigo
- `--color-action-success`: Cor de sucesso

### Status
- `--color-status-pendente`: Status pendente
- `--color-status-aprovado`: Status aprovado
- `--color-status-falhou`: Status falhou

## 📚 Referências

- [Tailwind CSS Dark Mode](https://tailwindcss.com/docs/dark-mode)
- [CSS Custom Properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties)
- [ThemeService.js](../js/services/ThemeService.js)

## 🔍 Troubleshooting

### Tema não está aplicando?

1. Verifique se `ThemeService` está inicializado
2. Confirme que a classe `dark` está no `<html>`
3. Verifique se `data-theme="dark"` está presente

### Cores não mudam?

1. Verifique se está usando variáveis CSS (`var(--color-*)`)
2. Confirme que as variáveis estão definidas em `src/input.css`
3. Teste se as classes Tailwind `dark:` estão funcionando

### Transição não é suave?

As transições são aplicadas globalmente via CSS:
```css
* {
    transition: background-color 200ms ease, color 200ms ease, border-color 200ms ease;
}
```

