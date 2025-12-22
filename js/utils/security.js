// =================================================================
// UTILITÁRIOS DE SEGURANÇA
// =================================================================

/**
 * Sanitiza string para prevenir XSS
 * @param {string} str - String a ser sanitizada
 * @returns {string} String sanitizada
 */
export const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;
    
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
};

/**
 * Escapa HTML para prevenir XSS
 * @param {string} str - String a ser escapada
 * @returns {string} String escapada
 */
export const escapeHtml = (str) => {
    if (str === null || str === undefined) return '';
    if (typeof str !== 'string') return String(str);
    
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    };
    
    return str.replace(/[&<>"']/g, (m) => map[m]);
};

/**
 * Valida e sanitiza input do usuário
 * @param {string} input - Input do usuário
 * @param {Object} options - Opções
 * @returns {string} Input sanitizado
 */
export const sanitizeInput = (input, options = {}) => {
    const {
        allowHtml = false,
        maxLength = null,
        trim = true
    } = options;
    
    if (typeof input !== 'string') {
        return '';
    }
    
    let sanitized = input;
    
    // Trim
    if (trim) {
        sanitized = sanitized.trim();
    }
    
    // Max length
    if (maxLength && sanitized.length > maxLength) {
        sanitized = sanitized.substring(0, maxLength);
    }
    
    // Escape HTML se não permitido
    if (!allowHtml) {
        sanitized = escapeHtml(sanitized);
    }
    
    return sanitized;
};

/**
 * Valida se string contém apenas caracteres seguros
 * @param {string} str - String a validar
 * @param {Object} options - Opções
 * @returns {boolean} true se seguro
 */
export const isSafeString = (str, options = {}) => {
    const {
        allowNumbers = true,
        allowSpaces = true,
        allowSpecialChars = false,
        minLength = 0,
        maxLength = null
    } = options;
    
    if (typeof str !== 'string') return false;
    
    // Comprimento
    if (str.length < minLength) return false;
    if (maxLength && str.length > maxLength) return false;
    
    // Caracteres permitidos
    let pattern = 'a-zA-Z';
    if (allowNumbers) pattern += '0-9';
    if (allowSpaces) pattern += '\\s';
    if (allowSpecialChars) pattern += '\\-_\\.';
    
    const regex = new RegExp(`^[${pattern}]+$`, 'i');
    return regex.test(str);
};

/**
 * Gera token CSRF simples (para uso interno)
 * @returns {string} Token
 */
export const generateCSRFToken = () => {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * Valida token CSRF
 * @param {string} token - Token a validar
 * @param {string} storedToken - Token armazenado
 * @returns {boolean} true se válido
 */
export const validateCSRFToken = (token, storedToken) => {
    return token && storedToken && token === storedToken;
};

/**
 * Rate limiter simples (client-side)
 */
export class RateLimiter {
    constructor(maxRequests = 10, windowMs = 60000) {
        this.maxRequests = maxRequests;
        this.windowMs = windowMs;
        this.requests = new Map();
    }
    
    /**
     * Verifica se pode fazer requisição
     * @param {string} key - Chave única (ex: userId, IP)
     * @returns {boolean} true se permitido
     */
    canMakeRequest(key) {
        const now = Date.now();
        const userRequests = this.requests.get(key) || [];
        
        // Remove requisições antigas
        const recentRequests = userRequests.filter(time => now - time < this.windowMs);
        
        if (recentRequests.length >= this.maxRequests) {
            return false;
        }
        
        // Adiciona nova requisição
        recentRequests.push(now);
        this.requests.set(key, recentRequests);
        
        return true;
    }
    
    /**
     * Obtém tempo restante até próximo request permitido
     * @param {string} key - Chave
     * @returns {number} Milissegundos restantes
     */
    getTimeUntilNextRequest(key) {
        const userRequests = this.requests.get(key) || [];
        if (userRequests.length < this.maxRequests) {
            return 0;
        }
        
        const oldestRequest = Math.min(...userRequests);
        const elapsed = Date.now() - oldestRequest;
        return Math.max(0, this.windowMs - elapsed);
    }
    
    /**
     * Limpa requisições antigas
     */
    cleanup() {
        const now = Date.now();
        this.requests.forEach((requests, key) => {
            const recentRequests = requests.filter(time => now - time < this.windowMs);
            if (recentRequests.length === 0) {
                this.requests.delete(key);
            } else {
                this.requests.set(key, recentRequests);
            }
        });
    }
}

// Instância singleton para rate limiting global
export const globalRateLimiter = new RateLimiter(10, 60000); // 10 requests por minuto

// Limpa requisições antigas a cada minuto
if (typeof window !== 'undefined') {
    setInterval(() => {
        globalRateLimiter.cleanup();
    }, 60000);
}

