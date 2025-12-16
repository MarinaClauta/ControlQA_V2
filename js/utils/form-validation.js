// =================================================================
// VALIDAÇÃO DE FORMULÁRIOS
// =================================================================

/**
 * Regras de validação comuns
 */
export const ValidationRules = {
    required: (value) => {
        if (value === null || value === undefined || value === '') {
            return 'Este campo é obrigatório';
        }
        return null;
    },
    
    email: (value) => {
        if (!value) return null; // Se vazio, required deve ser usado
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
            return 'Email inválido';
        }
        return null;
    },
    
    minLength: (min) => (value) => {
        if (!value) return null;
        if (value.length < min) {
            return `Mínimo de ${min} caracteres`;
        }
        return null;
    },
    
    maxLength: (max) => (value) => {
        if (!value) return null;
        if (value.length > max) {
            return `Máximo de ${max} caracteres`;
        }
        return null;
    },
    
    pattern: (regex, message) => (value) => {
        if (!value) return null;
        if (!regex.test(value)) {
            return message || 'Formato inválido';
        }
        return null;
    },
    
    number: (value) => {
        if (!value) return null;
        if (isNaN(value)) {
            return 'Deve ser um número';
        }
        return null;
    },
    
    min: (min) => (value) => {
        if (!value) return null;
        const num = Number(value);
        if (isNaN(num) || num < min) {
            return `Valor mínimo: ${min}`;
        }
        return null;
    },
    
    max: (max) => (value) => {
        if (!value) return null;
        const num = Number(value);
        if (isNaN(num) || num > max) {
            return `Valor máximo: ${max}`;
        }
        return null;
    },
    
    custom: (validator) => (value) => {
        return validator(value);
    }
};

/**
 * Validador de formulário
 */
export class FormValidator {
    constructor(formElement, rules = {}) {
        this.form = formElement;
        this.rules = rules;
        this.errors = {};
        this.validators = new Map();
    }
    
    /**
     * Adiciona regra de validação para um campo
     * @param {string} fieldName - Nome do campo
     * @param {Array|Function} validators - Array de validadores ou função única
     */
    addRule(fieldName, validators) {
        const validatorsList = Array.isArray(validators) ? validators : [validators];
        this.validators.set(fieldName, validatorsList);
    }
    
    /**
     * Valida um campo específico
     * @param {string} fieldName - Nome do campo
     * @returns {string|null} Mensagem de erro ou null
     */
    validateField(fieldName) {
        const field = this.form.querySelector(`[name="${fieldName}"]`) ||
                     this.form.querySelector(`#${fieldName}`);
        
        if (!field) {
            console.warn(`Campo ${fieldName} não encontrado`);
            return null;
        }
        
        const value = field.value || field.textContent || '';
        const validators = this.validators.get(fieldName) || [];
        
        for (const validator of validators) {
            const error = validator(value);
            if (error) {
                this.errors[fieldName] = error;
                this.showFieldError(fieldName, error);
                return error;
            }
        }
        
        // Remove erro se validação passou
        delete this.errors[fieldName];
        this.clearFieldError(fieldName);
        return null;
    }
    
    /**
     * Valida todos os campos
     * @returns {boolean} true se válido
     */
    validate() {
        this.errors = {};
        let isValid = true;
        
        this.validators.forEach((_, fieldName) => {
            const error = this.validateField(fieldName);
            if (error) {
                isValid = false;
            }
        });
        
        return isValid;
    }
    
    /**
     * Mostra erro em um campo
     * @param {string} fieldName - Nome do campo
     * @param {string} message - Mensagem de erro
     */
    showFieldError(fieldName, message) {
        const field = this.form.querySelector(`[name="${fieldName}"]`) ||
                     this.form.querySelector(`#${fieldName}`);
        
        if (!field) return;
        
        // Adiciona classe de erro
        field.classList.add('error');
        field.setAttribute('aria-invalid', 'true');
        
        // Remove erro anterior
        this.clearFieldError(fieldName);
        
        // Cria elemento de erro
        const errorEl = document.createElement('div');
        errorEl.className = 'field-error';
        errorEl.id = `error-${fieldName}`;
        errorEl.textContent = message;
        errorEl.style.cssText = `
            color: rgb(239, 68, 68);
            font-size: 0.875rem;
            margin-top: 0.25rem;
        `;
        errorEl.setAttribute('role', 'alert');
        
        // Insere após o campo
        field.parentNode?.insertBefore(errorEl, field.nextSibling);
    }
    
    /**
     * Remove erro de um campo
     * @param {string} fieldName - Nome do campo
     */
    clearFieldError(fieldName) {
        const field = this.form.querySelector(`[name="${fieldName}"]`) ||
                     this.form.querySelector(`#${fieldName}`);
        
        if (field) {
            field.classList.remove('error');
            field.removeAttribute('aria-invalid');
        }
        
        const errorEl = document.getElementById(`error-${fieldName}`);
        if (errorEl) {
            errorEl.remove();
        }
    }
    
    /**
     * Limpa todos os erros
     */
    clearAllErrors() {
        Object.keys(this.errors).forEach(fieldName => {
            this.clearFieldError(fieldName);
        });
        this.errors = {};
    }
    
    /**
     * Obtém erros atuais
     * @returns {Object} Objeto com erros
     */
    getErrors() {
        return { ...this.errors };
    }
    
    /**
     * Verifica se formulário é válido
     * @returns {boolean}
     */
    isValid() {
        return Object.keys(this.errors).length === 0;
    }
}

/**
 * Cria validador para um formulário
 * @param {HTMLElement|string} form - Elemento do formulário ou ID
 * @param {Object} rules - Regras de validação
 * @returns {FormValidator} Validador
 */
export const createFormValidator = (form, rules = {}) => {
    const formElement = typeof form === 'string' 
        ? document.getElementById(form) 
        : form;
    
    if (!formElement) {
        throw new Error('Formulário não encontrado');
    }
    
    const validator = new FormValidator(formElement, rules);
    
    // Adiciona regras
    Object.entries(rules).forEach(([fieldName, validators]) => {
        validator.addRule(fieldName, validators);
    });
    
    // Adiciona validação em tempo real (opcional)
    formElement.addEventListener('blur', (e) => {
        const fieldName = e.target.name || e.target.id;
        if (fieldName && validator.validators.has(fieldName)) {
            validator.validateField(fieldName);
        }
    }, true);
    
    return validator;
};

