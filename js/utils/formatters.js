// =================================================================
// FORMATADORES DE DADOS
// =================================================================

/**
 * Formata data para exibição
 * @param {Date|string|number} date - Data a ser formatada
 * @param {Object} options - Opções de formatação
 * @returns {string} Data formatada
 */
export const formatDate = (date, options = {}) => {
    const {
        locale = 'pt-BR',
        dateStyle = 'short',
        timeStyle = null,
        relative = false
    } = options;
    
    if (!date) return '';
    
    const dateObj = date instanceof Date ? date : new Date(date);
    
    if (isNaN(dateObj.getTime())) {
        return '';
    }
    
    if (relative) {
        return formatRelativeDate(dateObj);
    }
    
    const formatOptions = { dateStyle };
    if (timeStyle) {
        formatOptions.timeStyle = timeStyle;
    }
    
    return new Intl.DateTimeFormat(locale, formatOptions).format(dateObj);
};

/**
 * Formata data relativa (ex: "há 2 horas")
 * @param {Date} date - Data
 * @returns {string} Data relativa
 */
const formatRelativeDate = (date) => {
    const now = new Date();
    const diffMs = now - date;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffSecs < 60) {
        return 'agora';
    } else if (diffMins < 60) {
        return `há ${diffMins} minuto${diffMins !== 1 ? 's' : ''}`;
    } else if (diffHours < 24) {
        return `há ${diffHours} hora${diffHours !== 1 ? 's' : ''}`;
    } else if (diffDays < 7) {
        return `há ${diffDays} dia${diffDays !== 1 ? 's' : ''}`;
    } else {
        return formatDate(date, { dateStyle: 'short' });
    }
};

/**
 * Formata número para exibição
 * @param {number} number - Número a ser formatado
 * @param {Object} options - Opções de formatação
 * @returns {string} Número formatado
 */
export const formatNumber = (number, options = {}) => {
    const {
        locale = 'pt-BR',
        style = 'decimal',
        minimumFractionDigits = 0,
        maximumFractionDigits = 2
    } = options;
    
    if (number === null || number === undefined || isNaN(number)) {
        return '0';
    }
    
    return new Intl.NumberFormat(locale, {
        style,
        minimumFractionDigits,
        maximumFractionDigits
    }).format(number);
};

/**
 * Formata porcentagem
 * @param {number} value - Valor (0-1 ou 0-100)
 * @param {boolean} isDecimal - Se true, valor é 0-1, senão 0-100
 * @returns {string} Porcentagem formatada
 */
export const formatPercent = (value, isDecimal = false) => {
    const num = isDecimal ? value * 100 : value;
    return formatNumber(num, { 
        style: 'percent',
        minimumFractionDigits: 0,
        maximumFractionDigits: 1
    });
};

/**
 * Formata tamanho de arquivo
 * @param {number} bytes - Tamanho em bytes
 * @returns {string} Tamanho formatado
 */
export const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return formatNumber(bytes / Math.pow(k, i), {
        maximumFractionDigits: 2
    }) + ' ' + sizes[i];
};

/**
 * Formata duração em segundos
 * @param {number} seconds - Duração em segundos
 * @returns {string} Duração formatada
 */
export const formatDuration = (seconds) => {
    const secs = Math.floor(seconds);
    const minutes = Math.floor(secs / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
        return `${days}d ${hours % 24}h`;
    } else if (hours > 0) {
        return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
        return `${minutes}m ${secs % 60}s`;
    } else {
        return `${secs}s`;
    }
};

/**
 * Trunca texto com ellipsis
 * @param {string} text - Texto
 * @param {number} maxLength - Tamanho máximo
 * @returns {string} Texto truncado
 */
export const truncateText = (text, maxLength = 50) => {
    if (!text || text.length <= maxLength) {
        return text;
    }
    
    return text.substring(0, maxLength - 3) + '...';
};

/**
 * Capitaliza primeira letra
 * @param {string} text - Texto
 * @returns {string} Texto capitalizado
 */
export const capitalize = (text) => {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

/**
 * Formata nome próprio (capitaliza cada palavra)
 * @param {string} text - Texto
 * @returns {string} Nome formatado
 */
export const formatProperName = (text) => {
    if (!text) return '';
    return text
        .split(' ')
        .map(word => capitalize(word))
        .join(' ');
};

