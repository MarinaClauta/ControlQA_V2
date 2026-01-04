# Exemplo de Componente com Dark Mode

Este documento mostra exemplos práticos de como criar componentes que funcionam bem em ambos os temas usando Tailwind CSS e variáveis CSS.

## 🎨 Exemplo 1: Card Simples

```html
<!-- Card que se adapta automaticamente ao tema -->
<div 
  class="rounded-lg p-6 shadow-sm transition-all hover:shadow-md"
  style="
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    color: var(--color-text);
  "
>
  <h3 style="color: var(--color-text-heading);" class="text-xl font-semibold mb-2">
    Título do Card
  </h3>
  <p style="color: var(--color-text-secondary);" class="text-sm">
    Descrição do card que se adapta ao tema automaticamente.
  </p>
</div>
```

## 🎨 Exemplo 2: Card com Tailwind Classes

```html
<!-- Usando classes customizadas do Tailwind -->
<div class="bg-theme border-theme text-theme rounded-lg p-6 shadow-sm">
  <h3 class="text-theme-text-heading text-xl font-semibold mb-2">
    Título do Card
  </h3>
  <p class="text-theme-text-secondary text-sm">
    Descrição usando classes Tailwind customizadas.
  </p>
</div>
```

## 🎨 Exemplo 3: Botão com Estados

```html
<!-- Botão que funciona em ambos os temas -->
<button
  type="button"
  class="px-4 py-2 rounded-lg font-medium transition-all hover:scale-105"
  style="
    background: var(--color-action-primary);
    color: white;
  "
  onmouseover="this.style.opacity='0.9'"
  onmouseout="this.style.opacity='1'"
>
  Clique Aqui
</button>

<!-- Botão secundário -->
<button
  type="button"
  class="px-4 py-2 rounded-lg font-medium transition-all"
  style="
    background: var(--color-bg-hover);
    color: var(--color-text);
  "
  onmouseover="this.style.background='var(--color-bg-hover)'; this.style.opacity='0.8'"
  onmouseout="this.style.background='var(--color-bg-hover)'; this.style.opacity='1'"
>
  Botão Secundário
</button>
```

## 🎨 Exemplo 4: Input com Focus

```html
<!-- Input que se adapta ao tema -->
<div class="mb-4">
  <label 
    class="block text-sm font-medium mb-1"
    style="color: var(--color-text);"
  >
    Email
  </label>
  <input
    type="email"
    class="w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all"
    style="
      border-color: var(--color-border);
      color: var(--color-text);
      background: var(--color-bg);
    "
    onfocus="
      this.style.borderColor='var(--color-action-primary)';
      this.style.boxShadow='0 0 0 3px rgba(46, 170, 220, 0.1)';
    "
    onblur="
      this.style.borderColor='var(--color-border-hover)';
      this.style.boxShadow='none';
    "
    placeholder="seu@email.com"
  />
</div>
```

## 🎨 Exemplo 5: Badge de Status

```html
<!-- Badge que usa cores de status do tema -->
<span 
  class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium"
  style="
    background: var(--color-status-aprovado);
    color: var(--color-text);
    opacity: 0.2;
  "
>
  Aprovado
</span>

<span 
  class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium"
  style="
    background: var(--color-status-pendente);
    color: var(--color-text);
    opacity: 0.2;
  "
>
  Pendente
</span>
```

## 🎨 Exemplo 6: Modal

```html
<!-- Modal backdrop -->
<div 
  class="fixed inset-0 z-50 flex items-center justify-center p-4"
  style="background: var(--color-modal-backdrop);"
>
  <!-- Modal content -->
  <div 
    class="rounded-lg shadow-xl max-w-md w-full"
    style="
      background: var(--color-bg);
      border: 1px solid var(--color-border);
    "
  >
    <!-- Modal header -->
    <div 
      class="px-6 py-4 border-b flex items-center justify-between"
      style="border-color: var(--color-border);"
    >
      <h2 style="color: var(--color-text-heading);" class="text-lg font-semibold">
        Título do Modal
      </h2>
      <button
        class="p-1 rounded transition-colors"
        style="color: var(--color-text-secondary);"
        onmouseover="this.style.backgroundColor='var(--color-bg-hover)'; this.style.color='var(--color-text)'"
        onmouseout="this.style.backgroundColor='transparent'; this.style.color='var(--color-text-secondary)'"
      >
        ✕
      </button>
    </div>
    
    <!-- Modal body -->
    <div class="px-6 py-4">
      <p style="color: var(--color-text);">
        Conteúdo do modal que se adapta ao tema.
      </p>
    </div>
    
    <!-- Modal footer -->
    <div 
      class="px-6 py-4 border-t flex justify-end gap-2"
      style="border-color: var(--color-border);"
    >
      <button
        class="px-4 py-2 rounded-lg text-sm transition-colors"
        style="color: var(--color-text); background: transparent;"
        onmouseover="this.style.backgroundColor='var(--color-bg-hover)'"
        onmouseout="this.style.backgroundColor='transparent'"
      >
        Cancelar
      </button>
      <button
        class="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all"
        style="background: var(--color-action-primary);"
        onmouseover="this.style.opacity='0.9'"
        onmouseout="this.style.opacity='1'"
      >
        Confirmar
      </button>
    </div>
  </div>
</div>
```

## 🎨 Exemplo 7: Sidebar Navigation

```html
<!-- Item de navegação -->
<button
  type="button"
  class="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded transition-colors nav-menu-item"
  style="color: var(--color-text);"
  onmouseover="if(!this.classList.contains('active')) { this.style.backgroundColor='var(--color-bg-hover)'; }"
  onmouseout="if(!this.classList.contains('active')) { this.style.backgroundColor='transparent'; }"
  data-view="dashboard"
>
  <svg 
    class="w-4 h-4 flex-shrink-0" 
    style="color: var(--color-text-secondary);"
    fill="none" 
    stroke="currentColor" 
    viewBox="0 0 24 24"
  >
    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
  </svg>
  <span class="truncate">Dashboard</span>
</button>
```

## 🎨 Exemplo 8: Usando Classes `dark:` do Tailwind (Quando Necessário)

```html
<!-- Quando você precisa de um comportamento específico no dark mode -->
<div class="bg-white dark:bg-gray-800 p-4 rounded-lg">
  <p class="text-gray-900 dark:text-gray-100">
    Este texto muda de cor no dark mode usando classes Tailwind.
  </p>
</div>

<!-- Esconder/mostrar elementos baseado no tema -->
<div class="block dark:hidden">
  Visível apenas no tema claro
</div>

<div class="hidden dark:block">
  Visível apenas no tema escuro
</div>
```

## 🎨 Exemplo 9: Tabela

```html
<table class="w-full">
  <thead style="background: var(--color-bg-hover);">
    <tr>
      <th 
        class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider"
        style="color: var(--color-text);"
      >
        Nome
      </th>
      <th 
        class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider"
        style="color: var(--color-text);"
      >
        Status
      </th>
    </tr>
  </thead>
  <tbody class="divide-y" style="border-color: var(--color-border);">
    <tr class="hover:bg-opacity-50" style="background: var(--color-bg);">
      <td class="px-4 py-3 text-sm" style="color: var(--color-text);">
        Item 1
      </td>
      <td class="px-4 py-3 text-sm" style="color: var(--color-text-secondary);">
        Ativo
      </td>
    </tr>
  </tbody>
</table>
```

## 🎨 Exemplo 10: Dropdown Menu

```html
<div class="relative">
  <button
    class="px-4 py-2 rounded-lg flex items-center gap-2"
    style="
      background: var(--color-bg-hover);
      color: var(--color-text);
      border: 1px solid var(--color-border);
    "
  >
    Menu
    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
    </svg>
  </button>
  
  <div 
    class="absolute mt-2 w-48 rounded-lg shadow-lg z-10 hidden"
    style="
      background: var(--color-bg);
      border: 1px solid var(--color-border);
    "
  >
    <a 
      href="#"
      class="block px-4 py-2 text-sm transition-colors"
      style="color: var(--color-text);"
      onmouseover="this.style.backgroundColor='var(--color-bg-hover)'"
      onmouseout="this.style.backgroundColor='transparent'"
    >
      Opção 1
    </a>
    <a 
      href="#"
      class="block px-4 py-2 text-sm transition-colors"
      style="color: var(--color-text);"
      onmouseover="this.style.backgroundColor='var(--color-bg-hover)'"
      onmouseout="this.style.backgroundColor='transparent'"
    >
      Opção 2
    </a>
  </div>
</div>
```

## 💡 Dicas

1. **Sempre use variáveis CSS** para cores principais
2. **Use classes Tailwind** para layout, espaçamento e utilitários
3. **Teste em ambos os temas** antes de finalizar
4. **Mantenha consistência** - use o mesmo padrão em todo o projeto
5. **Evite cores hardcoded** - sempre prefira variáveis CSS

## 🔗 Referências

- [Guia de Dark Mode](./GUIA_DARK_MODE_TAILWIND.md)
- [ThemeService.js](../js/services/ThemeService.js)

