# Guia Rápido: Testar Localmente com index.html

## 🚀 Métodos para Rodar Localmente

### Método 1: Usando npm (Recomendado)

```bash
# 1. Instalar dependências (se ainda não instalou)
npm install

# 2. Build do CSS
npm run build

# 3. Iniciar servidor local
npm start
# ou para desenvolvimento sem cache:
npm run dev
```

O servidor será iniciado em `http://localhost:5500` e abrirá automaticamente no navegador.

### Método 2: Usando Python

Se você tem Python instalado:

```bash
# 1. Build do CSS primeiro
npm run build

# 2. Iniciar servidor Python
python -m http.server 5500
```

Acesse: `http://localhost:5500/index.html`

### Método 3: VS Code Live Server

1. Instale a extensão **"Live Server"** no VS Code
2. Clique com botão direito em `index.html`
3. Selecione **"Open with Live Server"**

## ✅ Verificações Antes de Testar

### 1. Verificar se o CSS foi gerado

```bash
# Verificar se o arquivo existe
ls dist/output.css
# ou no Windows:
dir dist\output.css
```

Se não existir, execute:
```bash
npm run build
```

### 2. Verificar ambiente Firebase

O projeto detecta automaticamente:
- **localhost** ou **127.0.0.1** → **STAGING** (automático)
- Outros domínios → **PRODUÇÃO**

Você verá no console do navegador:
```
🔥 Firebase: Ambiente detectado automaticamente: STAGING (localhost)
```

## 🧪 Como Testar

1. **Abra o navegador** em `http://localhost:5500`
2. **Faça login** com credenciais de staging
3. **Teste as funcionalidades**:
   - Criar/editar sprints
   - Criar/editar tarefas
   - Criar/editar cenários
   - Drag and drop de cenários
   - Alternar tema claro/escuro
   - Exportar relatórios

## 🐛 Troubleshooting

### Erro: "Cannot find module"

**Causa**: Servidor não está rodando ou CSS não foi gerado

**Solução**:
```bash
npm run build
npm start
```

### Erro: "404 Not Found" em módulos JS

**Causa**: Abrindo arquivo diretamente (file://) em vez de usar servidor HTTP

**Solução**: Use um dos métodos acima (npm, Python ou Live Server)

### CSS não está sendo aplicado

**Causa**: Arquivo `dist/output.css` não existe ou está desatualizado

**Solução**:
```bash
npm run build
```

### Firebase não conecta

**Causa**: Credenciais incorretas ou domínio não autorizado

**Solução**: 
- Verifique se está usando staging (localhost)
- Verifique credenciais em `js/config/firebase.config.staging.js`
- Verifique se `127.0.0.1` está autorizado no Firebase Console

## 📝 Scripts Disponíveis

```bash
# Build CSS para produção
npm run build

# Build CSS e iniciar servidor (com cache)
npm start

# Build CSS e iniciar servidor (sem cache - desenvolvimento)
npm run dev

# Build CSS e iniciar servidor (debug)
npm run debug
```

## 🎯 Checklist Rápido

- [ ] Dependências instaladas (`npm install`)
- [ ] CSS gerado (`npm run build`)
- [ ] Servidor rodando (`npm start` ou `npm run dev`)
- [ ] Acessando via `http://localhost:5500` (não `file://`)
- [ ] Console mostra ambiente STAGING
- [ ] Login funcionando

---

**Dica**: Use `npm run dev` para desenvolvimento, pois desabilita cache e facilita ver mudanças imediatamente.

