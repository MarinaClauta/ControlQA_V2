# Solução para Erro 404 em Módulos ES6

## Problema Identificado

Ao tentar fazer login, aparecem erros 404 relacionados a `index.esm.js:1`.

## Possíveis Causas

### 1. Servidor Local não suporta módulos ES6
Se você está usando um servidor simples (como `file://`), os módulos ES6 não funcionarão.

**Solução**: Use um servidor HTTP local:
```bash
# Python 3
python -m http.server 8000

# Node.js (http-server)
npx http-server -p 8000

# VS Code Live Server
# Instale a extensão "Live Server" e clique em "Go Live"
```

### 2. Caminhos de Imports Incorretos
Os imports estão usando caminhos relativos que podem não estar corretos dependendo de como o servidor está servindo os arquivos.

**Verificação**: 
- Abra o DevTools (F12)
- Vá na aba Network
- Recarregue a página
- Procure por arquivos com status 404
- Verifique o caminho completo do arquivo que está falhando

### 3. Cache do Navegador
O navegador pode estar usando versões antigas em cache.

**Solução**:
- Limpe o cache (Ctrl+Shift+Delete)
- Ou use modo anônimo (Ctrl+Shift+N)
- Ou force reload (Ctrl+F5)

## Correções Aplicadas

1. ✅ Corrigido import de `setupAuthListeners` para `setupLoginListeners`
2. ✅ Verificados todos os exports dos módulos
3. ✅ Verificados caminhos dos imports

## Próximos Passos

1. **Teste com servidor HTTP local** (não use `file://`)
2. **Verifique o console** para erros específicos
3. **Verifique a aba Network** para ver quais arquivos estão falhando

## Se o Problema Persistir

1. Capture o erro completo do console
2. Capture a aba Network mostrando os arquivos com 404
3. Verifique se todos os arquivos de módulo existem:
   - `js/modules/ui/index.js`
   - `js/modules/auth/index.js`
   - `js/modules/sprints/index.js`
   - `js/modules/tasks/index.js`
   - `js/modules/scenarios/index.js`
   - `js/modules/dashboard/index.js`

