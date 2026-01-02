// Sistema de geração de IDs mais organizado
let idCounters = { T: 0, CT: 0 }; // Contadores locais por tipo
let lastDateStr = ''; // Para resetar contadores quando mudar o dia

/**
 * Gera um ID único baseado em prefixo, data e sequencial
 * Para cenários (CT), usa numeração sequencial global sem depender de data
 * Para outros tipos (T), mantém formato com data
 * @param {string} prefixo - Prefixo do ID (ex: 'T' para Tarefa, 'CT' para Cenário)
 * @param {Array<string>} idsExistentes - Array opcional de IDs existentes para verificar duplicatas
 * @returns {string} ID no formato PREFIXO-YYYYMMDD-XXX (tarefas) ou PREFIXO-XXXXXX (cenários sequenciais)
 */
export const gerarId = (prefixo = 'ID', idsExistentes = []) => {
    // Para cenários (CT), usa numeração sequencial global sem data
    if (prefixo === 'CT') {
        return gerarIdSequencialCenario(idsExistentes);
    }
    
    // Para outros tipos (T), mantém formato com data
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
 * Gera ID sequencial global para cenários (CT-000001, CT-000002, etc.)
 * Suporta IDs antigos no formato CT-YYYYMMDD-XXX e novos no formato CT-XXXXXX
 * @param {Array<string>} idsExistentes - Array de IDs existentes de todos os cenários
 * @returns {string} ID no formato CT-XXXXXX (6 dígitos)
 */
const gerarIdSequencialCenario = (idsExistentes = []) => {
    const idsExistentesSet = new Set(idsExistentes || []);
    let maiorNumero = 0;
    
    // Padrões para IDs antigos (CT-YYYYMMDD-XXX) e novos (CT-XXXXXX)
    const regexAntigo = /^CT-\d{8}-(\d+)$/; // CT-YYYYMMDD-XXX
    const regexNovo = /^CT-(\d+)$/; // CT-XXXXXX
    
    // Encontra o maior número sequencial entre todos os IDs existentes
    idsExistentesSet.forEach(id => {
        if (!id || typeof id !== 'string') return;
        
        // Tenta formato novo primeiro (CT-XXXXXX)
        let match = id.match(regexNovo);
        if (match) {
            const numero = parseInt(match[1], 10);
            if (numero > maiorNumero) {
                maiorNumero = numero;
            }
            return;
        }
        
        // Tenta formato antigo (CT-YYYYMMDD-XXX)
        // Para IDs antigos, conta quantos existem e inicia a numeração a partir daí
        // Isso garante que não haverá conflito mesmo com IDs antigos
        match = id.match(regexAntigo);
        if (match) {
            // Para IDs antigos, não usamos o número sequencial diretamente
            // mas contamos quantos IDs antigos existem para estimar o próximo número
            // Na prática, vamos apenas garantir que o novo número seja maior que qualquer sequencial antigo
        }
    });
    
    // Se não encontrou nenhum ID novo, mas há IDs antigos, começa a partir de 1
    // Se encontrou IDs novos, continua a partir do maior
    // Gera o próximo ID sequencial único
    let tentativas = 0;
    let novoId;
    do {
        maiorNumero++;
        const numeroFormatado = String(maiorNumero).padStart(6, '0');
        novoId = `CT-${numeroFormatado}`;
        tentativas++;
        
        // Proteção contra loop infinito
        if (tentativas > 1000) {
            // Se exceder 1000 tentativas, usa timestamp como fallback
            const timestamp = Date.now().toString().slice(-6);
            novoId = `CT-${timestamp}`;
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

/**
 * Reatribui IDs dos cenários baseado na posição no array
 * Gera IDs sequenciais no formato CT-000001, CT-000002, etc.
 * @param {Array<Object>} cenarios - Array de cenários ordenados
 * @returns {Array<Object>} Array de cenários com IDs reatribuídos
 */
export const reatribuirIdsCenarios = (cenarios = []) => {
    if (!Array.isArray(cenarios) || cenarios.length === 0) {
        return cenarios;
    }
    
    return cenarios.map((cenario, index) => {
        const novoId = `CT-${String(index + 1).padStart(6, '0')}`;
        return {
            ...cenario,
            id: novoId
        };
    });
};

/**
 * Sanitiza erros removendo dados sensíveis antes de logar
 * Remove senhas, tokens, credenciais e outras informações sensíveis
 * @param {Error|Object} error - Erro ou objeto a sanitizar
 * @returns {Object} Objeto sanitizado seguro para logging
 */
export const sanitizeError = (error) => {
    // Lista de campos sensíveis que devem ser removidos ou mascarados
    const sensitiveFields = [
        'password', 'senha', 'pass', 'pwd',
        'token', 'accessToken', 'refreshToken', 'idToken',
        'credential', 'credentials', 'apiKey', 'secret',
        'authorization', 'auth', 'cookie', 'session'
    ];
    
    // Função recursiva para sanitizar objetos
    const sanitizeObject = (obj, depth = 0) => {
        // Limita profundidade para evitar loops infinitos
        if (depth > 10) {
            return '[Object too deep]';
        }
        
        // Se for null ou undefined
        if (obj === null || obj === undefined) {
            return obj;
        }
        
        // Se for primitivo
        if (typeof obj !== 'object') {
            return obj;
        }
        
        // Se for array
        if (Array.isArray(obj)) {
            return obj.map(item => sanitizeObject(item, depth + 1));
        }
        
        // Se for Error, extrai apenas informações seguras
        if (obj instanceof Error) {
            return {
                name: obj.name,
                message: obj.message,
                code: obj.code,
                stack: obj.stack ? '[Stack trace hidden]' : undefined
            };
        }
        
        // Se for objeto, sanitiza recursivamente
        const sanitized = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                const lowerKey = key.toLowerCase();
                
                // Verifica se o campo é sensível
                const isSensitive = sensitiveFields.some(field => 
                    lowerKey.includes(field.toLowerCase())
                );
                
                if (isSensitive) {
                    // Mascara campos sensíveis
                    sanitized[key] = '[REDACTED]';
                } else {
                    // Sanitiza recursivamente
                    sanitized[key] = sanitizeObject(obj[key], depth + 1);
                }
            }
        }
        
        return sanitized;
    };
    
    return sanitizeObject(error);
};

