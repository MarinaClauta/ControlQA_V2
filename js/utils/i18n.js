// =================================================================
// INTERNACIONALIZAÇÃO BÁSICA (i18n)
// =================================================================

/**
 * Traduções disponíveis
 */
const translations = {
    'pt-BR': {
        // Comum
        'common.save': 'Salvar',
        'common.cancel': 'Cancelar',
        'common.delete': 'Excluir',
        'common.edit': 'Editar',
        'common.close': 'Fechar',
        'common.loading': 'Carregando...',
        'common.error': 'Erro',
        'common.success': 'Sucesso',
        'common.warning': 'Aviso',
        'common.info': 'Informação',
        
        // Sprints
        'sprint.create': 'Criar Sprint',
        'sprint.edit': 'Editar Sprint',
        'sprint.delete': 'Excluir Sprint',
        'sprint.title': 'Título da Sprint',
        'sprint.title.required': 'Título é obrigatório',
        'sprint.title.min': 'Título deve ter no mínimo 3 caracteres',
        'sprint.title.max': 'Título deve ter no máximo 200 caracteres',
        'sprint.created': 'Sprint criada com sucesso',
        'sprint.updated': 'Sprint atualizada com sucesso',
        'sprint.deleted': 'Sprint excluída com sucesso',
        
        // Tarefas
        'task.create': 'Criar Tarefa',
        'task.edit': 'Editar Tarefa',
        'task.delete': 'Excluir Tarefa',
        'task.title': 'Título da Tarefa',
        'task.created': 'Tarefa criada com sucesso',
        'task.updated': 'Tarefa atualizada com sucesso',
        'task.deleted': 'Tarefa excluída com sucesso',
        
        // Cenários
        'scenario.create': 'Criar Cenário',
        'scenario.edit': 'Editar Cenário',
        'scenario.delete': 'Excluir Cenário',
        'scenario.title': 'Título do Cenário',
        'scenario.created': 'Cenário criado com sucesso',
        'scenario.updated': 'Cenário atualizado com sucesso',
        'scenario.deleted': 'Cenário excluído com sucesso',
        
        // Erros
        'error.network': 'Erro de conexão. Verifique sua internet.',
        'error.permission': 'Você não tem permissão para realizar esta ação.',
        'error.notFound': 'Recurso não encontrado.',
        'error.validation': 'Dados inválidos. Verifique os campos.',
        'error.unknown': 'Ocorreu um erro inesperado. Tente novamente.',
        
        // Validação
        'validation.required': 'Este campo é obrigatório',
        'validation.email': 'Email inválido',
        'validation.minLength': 'Mínimo de {min} caracteres',
        'validation.maxLength': 'Máximo de {max} caracteres',
        
        // Status
        'status.pending': 'Pendente',
        'status.inProgress': 'Em Progresso',
        'status.approved': 'Aprovado',
        'status.failed': 'Falhou'
    },
    
    'en-US': {
        // Common
        'common.save': 'Save',
        'common.cancel': 'Cancel',
        'common.delete': 'Delete',
        'common.edit': 'Edit',
        'common.close': 'Close',
        'common.loading': 'Loading...',
        'common.error': 'Error',
        'common.success': 'Success',
        'common.warning': 'Warning',
        'common.info': 'Information',
        
        // Sprints
        'sprint.create': 'Create Sprint',
        'sprint.edit': 'Edit Sprint',
        'sprint.delete': 'Delete Sprint',
        'sprint.title': 'Sprint Title',
        'sprint.title.required': 'Title is required',
        'sprint.title.min': 'Title must have at least 3 characters',
        'sprint.title.max': 'Title must have at most 200 characters',
        'sprint.created': 'Sprint created successfully',
        'sprint.updated': 'Sprint updated successfully',
        'sprint.deleted': 'Sprint deleted successfully',
        
        // Tasks
        'task.create': 'Create Task',
        'task.edit': 'Edit Task',
        'task.delete': 'Delete Task',
        'task.title': 'Task Title',
        'task.created': 'Task created successfully',
        'task.updated': 'Task updated successfully',
        'task.deleted': 'Task deleted successfully',
        
        // Scenarios
        'scenario.create': 'Create Scenario',
        'scenario.edit': 'Edit Scenario',
        'scenario.delete': 'Delete Scenario',
        'scenario.title': 'Scenario Title',
        'scenario.created': 'Scenario created successfully',
        'scenario.updated': 'Scenario updated successfully',
        'scenario.deleted': 'Scenario deleted successfully',
        
        // Errors
        'error.network': 'Connection error. Check your internet.',
        'error.permission': 'You do not have permission to perform this action.',
        'error.notFound': 'Resource not found.',
        'error.validation': 'Invalid data. Check the fields.',
        'error.unknown': 'An unexpected error occurred. Try again.',
        
        // Validation
        'validation.required': 'This field is required',
        'validation.email': 'Invalid email',
        'validation.minLength': 'Minimum of {min} characters',
        'validation.maxLength': 'Maximum of {max} characters',
        
        // Status
        'status.pending': 'Pending',
        'status.inProgress': 'In Progress',
        'status.approved': 'Approved',
        'status.failed': 'Failed'
    }
};

/**
 * Gerenciador de i18n
 */
class I18n {
    constructor() {
        this.currentLocale = localStorage.getItem('controlqa_locale') || 'pt-BR';
        this.translations = translations;
    }
    
    /**
     * Define locale atual
     * @param {string} locale - Locale (ex: 'pt-BR', 'en-US')
     */
    setLocale(locale) {
        if (this.translations[locale]) {
            this.currentLocale = locale;
            localStorage.setItem('controlqa_locale', locale);
            
            // Dispara evento de mudança de locale
            window.dispatchEvent(new CustomEvent('localeChanged', { detail: { locale } }));
        }
    }
    
    /**
     * Obtém locale atual
     * @returns {string} Locale
     */
    getLocale() {
        return this.currentLocale;
    }
    
    /**
     * Traduz uma chave
     * @param {string} key - Chave de tradução
     * @param {Object} params - Parâmetros para substituição
     * @returns {string} Texto traduzido
     */
    t(key, params = {}) {
        const localeTranslations = this.translations[this.currentLocale] || this.translations['pt-BR'];
        let text = localeTranslations[key] || key;
        
        // Substitui parâmetros
        Object.entries(params).forEach(([param, value]) => {
            text = text.replace(new RegExp(`\\{${param}\\}`, 'g'), value);
        });
        
        return text;
    }
    
    /**
     * Adiciona traduções customizadas
     * @param {string} locale - Locale
     * @param {Object} newTranslations - Novas traduções
     */
    addTranslations(locale, newTranslations) {
        if (!this.translations[locale]) {
            this.translations[locale] = {};
        }
        this.translations[locale] = { ...this.translations[locale], ...newTranslations };
    }
    
    /**
     * Verifica se tradução existe
     * @param {string} key - Chave
     * @returns {boolean}
     */
    hasTranslation(key) {
        const localeTranslations = this.translations[this.currentLocale] || this.translations['pt-BR'];
        return key in localeTranslations;
    }
    
    /**
     * Obtém todas as traduções do locale atual
     * @returns {Object} Traduções
     */
    getAllTranslations() {
        return { ...this.translations[this.currentLocale] || this.translations['pt-BR'] };
    }
}

// Instância singleton
export const i18n = new I18n();

/**
 * Helper para traduzir
 * @param {string} key - Chave
 * @param {Object} params - Parâmetros
 * @returns {string} Texto traduzido
 */
export const t = (key, params = {}) => {
    return i18n.t(key, params);
};

/**
 * Formata número baseado no locale
 * @param {number} number - Número
 * @param {Object} options - Opções
 * @returns {string} Número formatado
 */
export const formatNumberByLocale = (number, options = {}) => {
    const locale = i18n.getLocale();
    return new Intl.NumberFormat(locale, options).format(number);
};

/**
 * Formata data baseado no locale
 * @param {Date} date - Data
 * @param {Object} options - Opções
 * @returns {string} Data formatada
 */
export const formatDateByLocale = (date, options = {}) => {
    const locale = i18n.getLocale();
    return new Intl.DateTimeFormat(locale, options).format(date);
};

