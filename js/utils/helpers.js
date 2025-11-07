// Sistema de geração de IDs mais organizado
let idCounters = { T: 0, CT: 0 }; // Contadores locais por tipo
let lastDateStr = ''; // Para resetar contadores quando mudar o dia

/**
 * Gera um ID único baseado em prefixo, data e sequencial
 * @param {string} prefixo - Prefixo do ID (ex: 'T' para Tarefa, 'CT' para Cenário)
 * @returns {string} ID no formato PREFIXO-YYYYMMDD-XXX
 */
export const gerarId = (prefixo = 'ID') => {
    const hoje = new Date();
    const dataStr = hoje.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
    const horaMin = hoje.toTimeString().slice(0, 5).replace(':', ''); // HHMM
    
    // Reseta contadores se mudou o dia
    if (dataStr !== lastDateStr) {
        idCounters = { T: 0, CT: 0 };
        lastDateStr = dataStr;
    }
    
    // Incrementa contador para o prefixo
    if (!idCounters[prefixo]) idCounters[prefixo] = 0;
    idCounters[prefixo]++;
    
    // Formato: PREFIXO-YYYYMMDD-XXX (onde XXX é sequencial do dia)
    const sequencial = String(idCounters[prefixo]).padStart(3, '0');
    return `${prefixo}-${dataStr}-${sequencial}`;
};

/**
 * Escapa HTML para prevenir XSS
 * @param {string} text - Texto a ser escapado
 * @returns {string} Texto escapado
 */
export const escapeHtml = (text) => {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
};

/**
 * Sanitiza nome de arquivo removendo caracteres especiais e acentos
 * @param {string} texto - Nome do arquivo a ser sanitizado
 * @returns {string} Nome sanitizado
 */
export const sanitizeFileName = (texto) => {
    if (!texto) return '';
    return texto
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/[^a-z0-9\s-]/gi, '') // Remove caracteres especiais
        .replace(/\s+/g, '-') // Substitui espaços por hífens
        .replace(/-+/g, '-') // Remove hífens duplicados
        .replace(/^-|-$/g, '') // Remove hífens no início/fim
        .toLowerCase();
};

/**
 * Escapa campos CSV conforme padrão RFC 4180
 * @param {any} field - Campo a ser escapado
 * @returns {string} Campo escapado
 */
export const escapeCsvField = (field) => {
    if (field === null || field === undefined) return '';
    const str = String(field);
    // Se contém vírgula, aspas ou quebra de linha, precisa ser escapado
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        // Substitui aspas duplas por duas aspas duplas (padrão RFC 4180) e envolve em aspas
        const escaped = str.replace(/"/g, '""');
        return `"${escaped}"`;
    }
    // Campos simples não precisam de aspas
    return str;
};

