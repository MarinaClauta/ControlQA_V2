# Guia de Testes - Refatoração Modular

**Branch**: `feature/refatoracao-modular`  
**Data**: 2025-01-XX  
**Status**: Pronto para testes

---

## ✅ Módulos Integrados e Prontos para Teste

### 1. Módulo UI - `mostrarView()`
**Status**: ✅ Integrado

**O que testar:**
- [ ] Navegação entre views (App, Dashboard, Login, etc.)
- [ ] Exibição correta de header e sidebar quando autenticado
- [ ] Ocultação de elementos quando não autenticado
- [ ] Transições entre views funcionam corretamente

**Como testar:**
1. Faça login no sistema
2. Navegue entre as diferentes views usando o menu lateral
3. Verifique se todas as views aparecem/ocultam corretamente
4. Faça logout e verifique se apenas a view de login aparece

---

### 2. Módulo Sprints - CRUD Completo
**Status**: ✅ Integrado

**O que testar:**

#### 2.1 Criar Sprint
- [ ] Botão "Nova Sprint" abre o modal corretamente
- [ ] Preenchimento do nome e criação funciona
- [ ] Sprint aparece na lista após criação
- [ ] Validação de campos obrigatórios funciona

#### 2.2 Editar Sprint
- [ ] Botão de editar abre modal com dados preenchidos
- [ ] Alteração do nome salva corretamente
- [ ] Validação de permissões (apenas owner/editor pode editar)

#### 2.3 Excluir Sprint
- [ ] Botão de excluir mostra confirmação
- [ ] Sprint é marcada como excluída (soft delete)
- [ ] Sprint desaparece da lista principal
- [ ] Apenas owner pode excluir

#### 2.4 Restaurar Sprint
- [ ] Sprint excluída aparece na lixeira
- [ ] Botão restaurar funciona corretamente
- [ ] Sprint volta para lista principal após restauração

**Como testar:**
1. Crie uma nova sprint
2. Edite o nome da sprint
3. Exclua uma sprint
4. Acesse a lixeira e restaure a sprint
5. Verifique permissões (tente editar/excluir sprint de outro usuário)

---

### 3. Módulo Tarefas - CRUD Completo
**Status**: ✅ Integrado

**O que testar:**

#### 3.1 Criar Tarefa
- [ ] Botão "Nova Tarefa" abre modal corretamente
- [ ] Tarefa é criada dentro da sprint selecionada
- [ ] Tarefa aparece na lista após criação
- [ ] Validação de sprint selecionada funciona

#### 3.2 Editar Tarefa
- [ ] Edição inline do título funciona
- [ ] Alterações são salvas corretamente
- [ ] Validação de permissões funciona

#### 3.3 Excluir Tarefa
- [ ] Botão de excluir mostra confirmação
- [ ] Tarefa é removida corretamente
- [ ] Cenários da tarefa também são removidos
- [ ] Validação de permissões funciona

**Como testar:**
1. Selecione uma sprint
2. Crie uma nova tarefa
3. Edite o título da tarefa
4. Exclua uma tarefa
5. Verifique permissões (tente editar/excluir tarefa sem permissão)

---

## ⚠️ Pontos de Atenção

### 1. Console do Navegador
- Abra o DevTools (F12) e verifique a aba Console
- Procure por erros de JavaScript
- Erros comuns podem ser:
  - Imports não encontrados
  - Funções não definidas
  - Erros de dependências

### 2. Network Tab
- Verifique se os módulos estão sendo carregados corretamente
- Arquivos em `js/modules/` devem carregar sem erros 404

### 3. Funcionalidades Legadas
- Algumas funções ainda usam código legado como fallback
- Isso é esperado e não deve causar problemas
- O sistema deve funcionar normalmente

---

## 🐛 Problemas Conhecidos

### Nenhum problema crítico conhecido

Se encontrar algum problema:
1. Verifique o console do navegador
2. Verifique a aba Network para erros de carregamento
3. Tente recarregar a página (Ctrl+F5 para limpar cache)
4. Verifique se está na branch correta: `feature/refatoracao-modular`

---

## 📝 Checklist de Testes Rápidos

### Teste Básico (5 minutos)
- [ ] Login funciona
- [ ] Navegação entre views funciona
- [ ] Criar sprint funciona
- [ ] Criar tarefa funciona
- [ ] Excluir sprint funciona

### Teste Completo (15 minutos)
- [ ] Todos os itens do teste básico
- [ ] Editar sprint funciona
- [ ] Editar tarefa funciona
- [ ] Restaurar sprint funciona
- [ ] Validações de permissão funcionam
- [ ] Logout funciona

### Teste de Integração (30 minutos)
- [ ] Todos os itens do teste completo
- [ ] Teste com múltiplos usuários
- [ ] Teste de compartilhamento (se aplicável)
- [ ] Teste de performance (carregamento rápido)
- [ ] Teste em diferentes navegadores (Chrome, Firefox, Edge)

---

## 🔍 Como Reportar Problemas

Se encontrar algum problema:

1. **Descreva o problema:**
   - O que você estava fazendo?
   - O que aconteceu?
   - O que você esperava que acontecesse?

2. **Capture informações:**
   - Screenshot do erro (se houver)
   - Mensagens do console (F12 > Console)
   - Passos para reproduzir

3. **Informações do ambiente:**
   - Navegador e versão
   - Sistema operacional
   - Branch atual (`git branch`)

---

## ✅ Critérios de Sucesso

A refatoração será considerada bem-sucedida se:

- [x] Todos os módulos carregam sem erros
- [ ] Funcionalidades principais funcionam como antes
- [ ] Não há regressões visíveis
- [ ] Performance não degradou
- [ ] Console não mostra erros críticos

---

**Última atualização**: 2025-01-XX  
**Próximos passos**: Após testes bem-sucedidos, continuar integração de módulos restantes

