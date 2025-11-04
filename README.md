# ControlQA

Sistema de Controle de Cenários de Teste (v2)

Sistema de gerenciamento de cenários de teste, tarefas e sprints.

## 📋 Descrição

Sistema web para controle e gerenciamento de cenários de teste, organizados em sprints.

## 🚀 Tecnologias

- HTML5
- JavaScript
- Tailwind CSS
- Firebase (Firestore)

## 📁 Estrutura do Projeto

```
.
├── index.html          # Página principal
├── script.js           # Lógica da aplicação
├── firestore.rules     # Regras do Firestore
└── 2.svg              # Logo do projeto
```

## 🛠️ Como Usar

### Rodar Localmente

1. **Instale as dependências** (se ainda não instalou):
   ```bash
   npm install
   ```

2. **Inicie o servidor local**:
   ```bash
   npm start
   ```
   Ou para desenvolvimento sem cache:
   ```bash
   npm run dev
   ```
   
   O servidor será iniciado em `http://localhost:5500` e abrirá automaticamente no navegador.

3. **Configure as credenciais do Firebase** (já configuradas no código)
4. **Comece criando sprints e adicionando cenários de teste**

### Alternativa: Python

Se você tiver Python instalado, pode usar:
```bash
python -m http.server 5500
```

### Alternativa: VS Code

Use a extensão "Live Server" do VS Code para servir a aplicação.

## 📝 Notas

Certifique-se de configurar adequadamente as regras do Firestore antes de fazer deploy em produção.
