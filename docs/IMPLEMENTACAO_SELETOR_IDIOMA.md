# Implementação do Seletor de Idioma - Control QA V2

**Data**: 2025-01-XX  
**Status**: ✅ Implementado  
**Última atualização**: 2025-01-XX - Movido para menu lateral

---

## 🎯 Objetivo

Adicionar uma interface visual para permitir que o usuário altere o idioma do sistema de forma fácil e intuitiva. O seletor de idioma está localizado no menu lateral (sidebar), abaixo de "Configurações".

---

## ✅ Implementação Realizada

### 1. HTML - Item de Menu no Sidebar

**Localização**: `index.html` (Sidebar - Menu Lateral)

Adicionado um novo item de menu "Idioma" no sidebar, abaixo de "Configurações":

```html
<!-- Item de Menu: Idioma -->
<button id="btn-open-idioma" type="button" class="nav-menu-item w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded transition-colors" style="color: rgb(55, 53, 47);" onmouseover="if(!this.classList.contains('active')) { this.style.backgroundColor='rgba(55, 53, 47, 0.08)'; }" onmouseout="if(!this.classList.contains('active')) { this.style.backgroundColor='transparent'; }">
    <svg class="w-4 h-4 flex-shrink-0" style="color: rgba(55, 53, 47, 0.65);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"></path>
    </svg>
    <span class="truncate">Idioma</span>
</button>
```

### 2. HTML - Modal de Seleção de Idioma

**Localização**: `index.html` (Modal de Idioma)

Criado um modal dedicado para seleção de idioma:

```html
<!-- Modal: Seleção de Idioma -->
<div id="modal-idioma" class="fixed inset-0 z-50 flex items-center justify-center hidden p-4" style="background: rgba(55, 53, 47, 0.4);">
    <div class="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 overflow-hidden flex flex-col">
        <!-- Header -->
        <div class="px-6 py-4 border-b flex items-center justify-between">
            <h3 class="text-xl font-semibold">Idioma do Sistema</h3>
            <button id="btn-fechar-modal-idioma">...</button>
        </div>
        
        <!-- Body -->
        <div class="px-6 py-4">
            <select id="select-idioma">
                <option value="pt-BR">Português (Brasil)</option>
                <option value="en-US">English (United States)</option>
            </select>
        </div>
        
        <!-- Footer -->
        <div class="px-6 py-4 border-t flex justify-end">
            <button id="btn-fechar-idioma">Fechar</button>
        </div>
    </div>
</div>
```

**Características**:
- ✅ Select com opções para Português e Inglês
- ✅ Label descritivo
- ✅ Texto de ajuda informando que a mudança é imediata
- ✅ Estilo consistente com o restante do modal

---

### 3. JavaScript - Lógica de Funcionamento

**Localização**: `script.js` (Event Listeners)

#### 3.1. Abrir Modal de Idioma

Quando o botão "Idioma" no sidebar é clicado, o modal é aberto e o select é preenchido com o idioma atual:

```javascript
// Botão Abrir Idioma (Sidebar)
const btnOpenIdioma = document.getElementById('btn-open-idioma');
if (btnOpenIdioma) {
    btnOpenIdioma.addEventListener('click', async () => {
        const modal = document.getElementById('modal-idioma');
        if (modal) {
            // Preenche select com idioma atual
            const selectIdioma = document.getElementById('select-idioma');
            if (selectIdioma) {
                const { i18n } = await import('./js/utils/i18n.js');
                const localeAtual = i18n.getLocale();
                selectIdioma.value = localeAtual || 'pt-BR';
            }
            modal.classList.remove('hidden');
        }
    });
}
```

#### 3.2. Listener de Mudança de Idioma

Quando o usuário seleciona um novo idioma, o sistema:

1. **Altera o idioma** usando `i18n.setLocale()`
2. **Mostra mensagem de sucesso** no modal
3. **Dispara evento** `localeChanged` para atualizar a interface
4. **Salva no localStorage** automaticamente (via i18n)

```javascript
const selectIdioma = document.getElementById('select-idioma');
if (selectIdioma) {
    selectIdioma.addEventListener('change', async (e) => {
        const novoLocale = e.target.value;
        try {
            const { i18n } = await import('./js/utils/i18n.js');
            i18n.setLocale(novoLocale);
            
            // Mostra mensagem de sucesso
            const idiomaMessage = document.getElementById('idioma-message');
            if (idiomaMessage) {
                const idiomaNome = novoLocale === 'pt-BR' ? 'Português' : 'English';
                idiomaMessage.textContent = `Idioma alterado para ${idiomaNome}. A mudança será aplicada imediatamente.`;
                // ... estilização da mensagem
            }
            
            // Dispara evento para atualizar interface
            window.dispatchEvent(new CustomEvent('localeChanged', { detail: { locale: novoLocale } }));
        } catch (error) {
            // ... tratamento de erro
        }
    });
}
```

**Características**:
- ✅ Mudança imediata (não precisa salvar)
- ✅ Mensagem de feedback visual
- ✅ Tratamento de erros
- ✅ Prevenção de múltiplos listeners

---

## 🎨 Interface Visual

### Localização no Sidebar

O item "Idioma" aparece no menu lateral, abaixo de "Configurações":

```
┌─────────────────────┐
│  Sidebar            │
├─────────────────────┤
│  Dashboard          │
│  App                │
│  Biblioteca         │
│  Documentos         │
├─────────────────────┤
│  Configurações      │
│  Idioma          ← NOVO ITEM
├─────────────────────┤
│  [Usuário]          │
└─────────────────────┘
```

### Modal de Seleção

Quando o usuário clica em "Idioma", um modal é aberto:

```
┌─────────────────────────────┐
│  Idioma do Sistema      [X] │
├─────────────────────────────┤
│  Selecione o idioma         │
│  [Português (Brasil) ▼]     │
│  O idioma será aplicado...  │
│  [Mensagem de sucesso]      │
├─────────────────────────────┤
│              [Fechar]        │
└─────────────────────────────┘
```

### Estilo

- ✅ Consistente com o design do modal
- ✅ Select com foco visual (borda azul)
- ✅ Mensagem de sucesso com cor azul
- ✅ Mensagem de erro com cor vermelha

---

## 🔄 Fluxo de Funcionamento

### 1. Abrir Modal de Idioma

```
Usuário clica em "Idioma" no sidebar
    ↓
Modal de idioma abre
    ↓
Sistema carrega i18n
    ↓
Select é preenchido com idioma atual
```

### 2. Alterar Idioma

```
Usuário seleciona novo idioma no select
    ↓
Evento 'change' é disparado
    ↓
i18n.setLocale() é chamado
    ↓
Idioma é salvo no localStorage
    ↓
Evento 'localeChanged' é disparado
    ↓
Mensagem de sucesso é exibida
    ↓
Mensagem desaparece após 3 segundos
```

---

## 🧪 Como Testar

### Teste 1: Verificar Item no Sidebar

1. Faça login no sistema
2. Olhe o menu lateral (sidebar)
3. ✅ **Esperado**: Deve aparecer o item "Idioma" abaixo de "Configurações"
4. Clique em "Idioma"
5. ✅ **Esperado**: Deve abrir um modal com o select de idioma
6. ✅ **Esperado**: O select deve mostrar o idioma atual (pt-BR ou en-US)

### Teste 2: Mudar Idioma

1. Clique em "Idioma" no sidebar
2. Selecione "English (United States)" no select
3. ✅ **Esperado**: Deve aparecer mensagem: "Idioma alterado para English. A mudança será aplicada imediatamente."
4. ✅ **Esperado**: Mensagem deve desaparecer após 3 segundos
5. Recarregue a página (F5)
6. ✅ **Esperado**: O idioma deve estar em inglês (persistido)

### Teste 3: Verificar Persistência

1. Mude o idioma para Inglês
2. Feche o modal
3. Abra o modal novamente (clique em "Idioma")
4. ✅ **Esperado**: O select deve mostrar "English (United States)"
5. Recarregue a página
6. ✅ **Esperado**: O idioma deve continuar em inglês

### Teste 4: Verificar localStorage

No Console do Navegador:

```javascript
// Verificar idioma salvo
localStorage.getItem('controlqa_locale')
// Deve retornar 'pt-BR' ou 'en-US'
```

---

## 📝 Arquivos Modificados

1. ✅ `index.html`:
   - Adicionado item "Idioma" no menu lateral (sidebar)
   - Criado modal dedicado para seleção de idioma
   - Removida seção "Idioma" do modal de configurações

2. ✅ `script.js`:
   - Adicionado listener para botão "Idioma" no sidebar
   - Adicionado código para abrir modal e preencher select
   - Adicionado listener para mudança de idioma
   - Adicionados listeners para fechar modal (X, botão Fechar, backdrop, ESC)
   - Adicionada mensagem de feedback

---

## 🎯 Benefícios

1. **Interface Amigável**: Usuário pode mudar idioma sem usar console
2. **Feedback Visual**: Mensagem de confirmação quando idioma muda
3. **Mudança Imediata**: Não precisa salvar, a mudança é instantânea
4. **Persistência**: Idioma é salvo automaticamente
5. **Consistência**: Design alinhado com o restante do modal

---

## 🔮 Melhorias Futuras

1. **Atualização Automática da Interface**: 
   - Fazer com que textos da interface sejam atualizados automaticamente quando o idioma mudar
   - Usar traduções do i18n em todos os textos do sistema

2. **Mais Idiomas**:
   - Adicionar suporte para espanhol, francês, etc.
   - Carregar traduções dinamicamente

3. **Preview**:
   - Mostrar preview de como ficará a interface antes de confirmar

4. **Sincronização Multi-tab**:
   - Sincronizar mudança de idioma entre abas abertas

---

## ✅ Checklist de Implementação

- [x] HTML do seletor adicionado
- [x] Preenchimento automático do idioma atual
- [x] Listener de mudança configurado
- [x] Mensagem de feedback implementada
- [x] Tratamento de erros
- [x] Prevenção de múltiplos listeners
- [x] Persistência no localStorage
- [x] Evento localeChanged disparado
- [x] Estilo consistente com o modal
- [x] Documentação criada

---

**Última atualização**: 2025-01-XX  
**Status**: ✅ Implementação completa - Seletor de idioma funcional

