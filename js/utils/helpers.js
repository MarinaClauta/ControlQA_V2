// Sistema de geração de IDs mais organizado
let idCounters = { T: 0, CT: 0 }; // Contadores locais por tipo
let lastDateStr = ''; // Para resetar contadores quando mudar o dia

/**
 * Gera um ID único baseado em prefixo, data e sequencial
 * @param {string} prefixo - Prefixo do ID (ex: 'T' para Tarefa, 'CT' para Cenário)
 * @param {Array<string>} idsExistentes - Array opcional de IDs existentes para verificar duplicatas
 * @returns {string} ID no formato PREFIXO-YYYYMMDD-XXX
 */
export const gerarId = (prefixo = 'ID', idsExistentes = []) => {
    const hoje = new Date();
    const dataStr = hoje.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
    const horaMin = hoje.toTimeString().slice(0, 5).replace(':', ''); // HHMM
    
    // Reseta contadores se mudou o dia
    if (dataStr !== lastDateStr) {
        idCounters = { T: 0, CT: 0 };
        lastDateStr = dataStr;
    }
    
    // Cria um Set para verificação rápida de IDs existentes
    const idsExistentesSet = new Set(idsExistentes || []);
    
    // Se há IDs existentes, encontra o maior sequencial para continuar a partir dele
    if (idsExistentesSet.size > 0) {
        const regex = new RegExp(`^${prefixo}-${dataStr}-(\\d+)$`);
        let maiorSequencial = 0;
        
        idsExistentesSet.forEach(id => {
            const match = id.match(regex);
            if (match) {
                const sequencial = parseInt(match[1], 10);
                if (sequencial > maiorSequencial) {
                    maiorSequencial = sequencial;
                }
            }
        });
        
        // Inicia o contador a partir do maior sequencial encontrado
        if (maiorSequencial > 0 && maiorSequencial >= (idCounters[prefixo] || 0)) {
            idCounters[prefixo] = maiorSequencial;
        }
    }
    
    // Incrementa contador para o prefixo
    if (!idCounters[prefixo]) idCounters[prefixo] = 0;
    
    // Gera ID e verifica se já existe, incrementando até encontrar um único
    let tentativas = 0;
    let novoId;
    do {
        idCounters[prefixo]++;
        const sequencial = String(idCounters[prefixo]).padStart(3, '0');
        novoId = `${prefixo}-${dataStr}-${sequencial}`;
        tentativas++;
        
        // Proteção contra loop infinito (máximo 1000 tentativas)
        if (tentativas > 1000) {
            // Se exceder 1000 tentativas, adiciona timestamp para garantir unicidade
            const timestamp = Date.now().toString().slice(-6);
            novoId = `${prefixo}-${dataStr}-${timestamp}`;
            break;
        }
    } while (idsExistentesSet.has(novoId));
    
    return novoId;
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

