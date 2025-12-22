# Guia: Como Testar a Alteração de Idioma - Control QA V2

**Data**: 2025-01-XX  
**Status**: ✅ Guia Completo

---

## 🌐 Sistema de Internacionalização (i18n)

O projeto possui um sistema de internacionalização básico que suporta:
- ✅ **Português (pt-BR)** - Idioma padrão
- ✅ **Inglês (en-US)** - Idioma alternativo

---

## 🧪 Métodos para Testar a Alteração de Idioma

### Método 1: Via Console do Navegador (Mais Rápido)

1. Abra o Console do Navegador (F12)
2. Execute:

```javascript
// Importar i18n
import('./js/utils/i18n.js').then(module => {
    const { i18n } = module;
    
    // Verificar idioma atual
    console.log('Idioma atual:', i18n.getLocale());
    
    // Mudar para Inglês
    i18n.setLocale('en-US');
    console.log('Idioma alterado para:', i18n.getLocale());
    
    // Testar tradução
    console.log('Tradução de "Salvar":', i18n.t('common.save'));
    console.log('Tradução de "Cancelar":', i18n.t('common.cancel'));
    
    // Mudar para Português
    i18n.setLocale('pt-BR');
    console.log('Idioma alterado para:', i18n.getLocale());
    console.log('Tradução de "Salvar":', i18n.t('common.save'));
});
```

### Método 2: Via Função Global (Se Disponível)

Se o i18n estiver disponível globalmente:

```javascript
// Verificar se está disponível
if (window.i18n) {
    // Mudar idioma
    window.i18n.setLocale('en-US');
    
    // Verificar traduções
    console.log(window.i18n.t('common.save'));
}
```

### Método 3: Via localStorage (Direto)

```javascript
// Mudar idioma diretamente
localStorage.setItem('controlqa_locale', 'en-US');
location.reload();

// Ou para Português
localStorage.setItem('controlqa_locale', 'pt-BR');
location.reload();
```

---

## 📋 Checklist de Testes

### Teste 1: Verificar Idioma Padrão

1. Abra o projeto no navegador
2. No Console, execute:
   ```javascript
   import('./js/utils/i18n.js').then(m => console.log('Idioma:', m.i18n.getLocale()));
   ```
3. ✅ **Esperado**: Deve retornar `'pt-BR'` (padrão)

### Teste 2: Mudar para Inglês

1. No Console, execute:
   ```javascript
   import('./js/utils/i18n.js').then(m => {
       m.i18n.setLocale('en-US');
       console.log('Idioma alterado para:', m.i18n.getLocale());
   });
   ```
2. ✅ **Esperado**: Deve retornar `'en-US'`
3. ✅ **Esperado**: localStorage deve conter `controlqa_locale: 'en-US'`

### Teste 3: Testar Traduções

1. No Console, execute:
   ```javascript
   import('./js/utils/i18n.js').then(m => {
       const { i18n } = m;
       
       // Português
       i18n.setLocale('pt-BR');
       console.log('PT-BR:', {
           save: i18n.t('common.save'),
           cancel: i18n.t('common.cancel'),
           delete: i18n.t('common.delete')
       });
       
       // Inglês
       i18n.setLocale('en-US');
       console.log('EN-US:', {
           save: i18n.t('common.save'),
           cancel: i18n.t('common.cancel'),
           delete: i18n.t('common.delete')
       });
   });
   ```
2. ✅ **Esperado**: 
   - PT-BR: `{ save: 'Salvar', cancel: 'Cancelar', delete: 'Excluir' }`
   - EN-US: `{ save: 'Save', cancel: 'Cancel', delete: 'Delete' }`

### Teste 4: Persistência do Idioma

1. Mude o idioma para Inglês:
   ```javascript
   import('./js/utils/i18n.js').then(m => m.i18n.setLocale('en-US'));
   ```
2. Recarregue a página (F5)
3. Verifique o idioma:
   ```javascript
   import('./js/utils/i18n.js').then(m => console.log('Idioma:', m.i18n.getLocale()));
   ```
4. ✅ **Esperado**: Deve retornar `'en-US'` (persistido)

### Teste 5: Evento de Mudança

1. No Console, execute:
   ```javascript
   // Ouvir evento de mudança de idioma
   window.addEventListener('localeChanged', (e) => {
       console.log('Idioma mudou para:', e.detail.locale);
   });
   
   // Mudar idioma
   import('./js/utils/i18n.js').then(m => m.i18n.setLocale('en-US'));
   ```
2. ✅ **Esperado**: Deve aparecer no console: `"Idioma mudou para: en-US"`

### Teste 6: Formatação Localizada

1. No Console, execute:
   ```javascript
   import('./js/utils/i18n.js').then(m => {
       const { i18n, formatNumberByLocale, formatDateByLocale } = m;
       
       // Português
       i18n.setLocale('pt-BR');
       console.log('PT-BR:', {
           numero: formatNumberByLocale(1234.56),
           data: formatDateByLocale(new Date())
       });
       
       // Inglês
       i18n.setLocale('en-US');
       console.log('EN-US:', {
           numero: formatNumberByLocale(1234.56),
           data: formatDateByLocale(new Date())
       });
   });
   ```
2. ✅ **Esperado**: Formatação deve ser diferente entre pt-BR e en-US

---

## 🔍 Verificações Adicionais

### Verificar Traduções Disponíveis

```javascript
import('./js/utils/i18n.js').then(m => {
    const { i18n } = m;
    
    // Ver todas as traduções do idioma atual
    console.log('Traduções disponíveis:', i18n.getAllTranslations());
    
    // Verificar se uma tradução existe
    console.log('Existe "common.save"?', i18n.hasTranslation('common.save'));
    console.log('Existe "common.inexistente"?', i18n.hasTranslation('common.inexistente'));
});
```

### Adicionar Tradução Customizada

```javascript
import('./js/utils/i18n.js').then(m => {
    const { i18n } = m;
    
    // Adicionar tradução customizada
    i18n.addTranslations('pt-BR', {
        'custom.hello': 'Olá, {name}!'
    });
    
    // Usar tradução com parâmetros
    console.log(i18n.t('custom.hello', { name: 'Mundo' }));
    // Resultado: "Olá, Mundo!"
});
```

---

## 🎯 Traduções Disponíveis

### Comum
- `common.save` - Salvar / Save
- `common.cancel` - Cancelar / Cancel
- `common.delete` - Excluir / Delete
- `common.edit` - Editar / Edit
- `common.close` - Fechar / Close
- `common.loading` - Carregando... / Loading...
- `common.error` - Erro / Error
- `common.success` - Sucesso / Success
- `common.warning` - Aviso / Warning
- `common.info` - Informação / Information

### Sprints
- `sprint.create` - Criar Sprint / Create Sprint
- `sprint.edit` - Editar Sprint / Edit Sprint
- `sprint.delete` - Excluir Sprint / Delete Sprint
- `sprint.title` - Título da Sprint / Sprint Title
- `sprint.created` - Sprint criada com sucesso / Sprint created successfully

### Tarefas
- `task.create` - Criar Tarefa / Create Task
- `task.edit` - Editar Tarefa / Edit Task
- `task.delete` - Excluir Tarefa / Delete Task
- `task.title` - Título da Tarefa / Task Title

### Cenários
- `scenario.create` - Criar Cenário / Create Scenario
- `scenario.edit` - Editar Cenário / Edit Scenario
- `scenario.delete` - Excluir Cenário / Delete Scenario

### Erros
- `error.network` - Erro de conexão / Connection error
- `error.permission` - Sem permissão / No permission
- `error.notFound` - Não encontrado / Not found
- `error.validation` - Dados inválidos / Invalid data

---

## 🐛 Troubleshooting

### Problema: i18n não está disponível

**Solução**:
1. Verifique se o módulo foi carregado:
   ```javascript
   import('./js/utils/i18n.js').then(m => console.log('i18n:', m));
   ```
2. Verifique se há erros no console
3. Recarregue a página (Ctrl+F5)

### Problema: Tradução não funciona

**Solução**:
1. Verifique se a chave existe:
   ```javascript
   import('./js/utils/i18n.js').then(m => {
       console.log('Existe?', m.i18n.hasTranslation('common.save'));
   });
   ```
2. Verifique o idioma atual:
   ```javascript
   import('./js/utils/i18n.js').then(m => {
       console.log('Idioma:', m.i18n.getLocale());
   });
   ```

### Problema: Idioma não persiste após recarregar

**Solução**:
1. Verifique o localStorage:
   ```javascript
   console.log('Locale salvo:', localStorage.getItem('controlqa_locale'));
   ```
2. Verifique se o i18n está sendo inicializado corretamente
3. Limpe o localStorage e tente novamente:
   ```javascript
   localStorage.removeItem('controlqa_locale');
   location.reload();
   ```

---

## 📝 Exemplo Completo de Teste

```javascript
// Teste completo de i18n
(async () => {
    const { i18n, t, formatNumberByLocale, formatDateByLocale } = await import('./js/utils/i18n.js');
    
    console.log('=== TESTE DE i18n ===\n');
    
    // 1. Verificar idioma padrão
    console.log('1. Idioma padrão:', i18n.getLocale());
    
    // 2. Testar traduções em Português
    console.log('\n2. Traduções em Português:');
    i18n.setLocale('pt-BR');
    console.log('  - Salvar:', t('common.save'));
    console.log('  - Cancelar:', t('common.cancel'));
    console.log('  - Criar Sprint:', t('sprint.create'));
    
    // 3. Mudar para Inglês
    console.log('\n3. Mudando para Inglês...');
    i18n.setLocale('en-US');
    console.log('  - Idioma atual:', i18n.getLocale());
    
    // 4. Testar traduções em Inglês
    console.log('\n4. Traduções em Inglês:');
    console.log('  - Save:', t('common.save'));
    console.log('  - Cancel:', t('common.cancel'));
    console.log('  - Create Sprint:', t('sprint.create'));
    
    // 5. Testar formatação
    console.log('\n5. Formatação localizada:');
    console.log('  - Número (pt-BR):', formatNumberByLocale(1234.56, { style: 'currency', currency: 'BRL' }));
    i18n.setLocale('en-US');
    console.log('  - Número (en-US):', formatNumberByLocale(1234.56, { style: 'currency', currency: 'USD' }));
    
    // 6. Verificar persistência
    console.log('\n6. Persistência:');
    console.log('  - localStorage:', localStorage.getItem('controlqa_locale'));
    
    console.log('\n=== TESTE CONCLUÍDO ===');
})();
```

---

## ✅ Resumo

### Como Mudar o Idioma

**Método Rápido (Console)**:
```javascript
import('./js/utils/i18n.js').then(m => m.i18n.setLocale('en-US'));
```

**Método via localStorage**:
```javascript
localStorage.setItem('controlqa_locale', 'en-US');
location.reload();
```

### Idiomas Disponíveis

- `'pt-BR'` - Português (Brasil) - Padrão
- `'en-US'` - Inglês (Estados Unidos)

### Funções Principais

- `i18n.setLocale(locale)` - Define o idioma
- `i18n.getLocale()` - Obtém o idioma atual
- `i18n.t(key, params)` - Traduz uma chave
- `i18n.hasTranslation(key)` - Verifica se tradução existe
- `formatNumberByLocale(number, options)` - Formata número
- `formatDateByLocale(date, options)` - Formata data

---

**Última atualização**: 2025-01-XX  
**Status**: ✅ Guia completo - Pronto para uso

