// =================================================================
// UTILITÁRIOS: DOWNLOAD DE IMAGENS DE URLs
// =================================================================

/**
 * Verifica se uma URL aponta para uma imagem
 * @param {string} url - URL a ser verificada
 * @returns {boolean} True se a URL parece ser uma imagem
 */
export function isImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    
    // Remove query strings e fragments para verificar extensão
    const urlWithoutParams = url.split('?')[0].split('#')[0];
    
    // Verifica extensões de imagem comuns
    const imageExtensions = /\.(jpg|jpeg|png|gif|webp|bmp|svg)(\?.*)?$/i;
    if (imageExtensions.test(urlWithoutParams)) {
        return true;
    }
    
    // Padrões de URLs conhecidos de serviços de imagem
    const imagePatterns = [
        /imgur\.com\/.*\.(jpg|jpeg|png|gif)/i,
        /i\.imgur\.com/i,
        /drive\.google\.com\/file\/d\//i,
        /drive\.google\.com\/open/i,
        /google.*\/drive\/.*\/view/i,
        /dropbox\.com\/.*\.(jpg|jpeg|png|gif|webp)/i,
        /github\.com\/.*\.(jpg|jpeg|png|gif|webp)/i,
        /raw\.githubusercontent\.com/i,
        /cloudinary\.com/i,
        /unsplash\.com/i
    ];
    
    return imagePatterns.some(pattern => pattern.test(url));
}

/**
 * Converte Blob para Data URL
 * @param {Blob} blob - Blob a ser convertido
 * @returns {Promise<string>} Data URL
 */
function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

/**
 * Tenta baixar imagem usando abordagem alternativa (criando elemento img)
 * @param {string} url - URL da imagem
 * @returns {Promise<string>} Data URL da imagem
 */
async function downloadImageAlternative(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        let timeoutId;
        
        const cleanup = () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        };
        
        img.onload = () => {
            cleanup();
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
                resolve(dataUrl);
            } catch (error) {
                reject(new Error(`Falha ao converter imagem: ${error.message}`));
            }
        };
        
        img.onerror = () => {
            cleanup();
            reject(new Error('Falha ao carregar imagem (CORS bloqueado ou URL inválida)'));
        };
        
        // Timeout de 15 segundos
        timeoutId = setTimeout(() => {
            cleanup();
            reject(new Error('Timeout ao carregar imagem'));
        }, 15000);
        
        img.src = url;
    });
}

/**
 * Tenta baixar imagem usando proxy CORS (fallback se downloadImageAlternative falhar)
 * @param {string} url - URL da imagem
 * @returns {Promise<string>} Data URL da imagem
 */
async function downloadWithProxy(url) {
    // Para imagens, a abordagem com elemento img (downloadImageAlternative) é mais eficaz
    // Esta função serve como último recurso, mas geralmente não será usada
    // pois downloadImageAlternative já é chamada antes
    throw new Error('Proxy não disponível. Use downloadImageAlternative primeiro.');
}

/**
 * Baixa uma imagem de uma URL
 * @param {string} url - URL da imagem
 * @param {Object} options - Opções de download
 * @param {number} options.timeout - Timeout em milissegundos (padrão: 10000)
 * @param {boolean} options.useProxy - Se deve tentar usar proxy em caso de CORS (padrão: true)
 * @returns {Promise<string>} Data URL da imagem baixada
 */
export async function downloadImageFromUrl(url, options = {}) {
    const { timeout = 10000, useProxy = true } = options;
    
    if (!url || typeof url !== 'string') {
        throw new Error('URL inválida');
    }
    
    // Validação de segurança: não permite URLs de localhost/private networks
    try {
        const urlObj = new URL(url);
        const hostname = urlObj.hostname.toLowerCase();
        
        // Bloqueia localhost e IPs privados
        if (hostname === 'localhost' || 
            hostname === '127.0.0.1' || 
            hostname.startsWith('192.168.') ||
            hostname.startsWith('10.') ||
            hostname.startsWith('172.16.') ||
            hostname.startsWith('172.17.') ||
            hostname.startsWith('172.18.') ||
            hostname.startsWith('172.19.') ||
            hostname.startsWith('172.20.') ||
            hostname.startsWith('172.21.') ||
            hostname.startsWith('172.22.') ||
            hostname.startsWith('172.23.') ||
            hostname.startsWith('172.24.') ||
            hostname.startsWith('172.25.') ||
            hostname.startsWith('172.26.') ||
            hostname.startsWith('172.27.') ||
            hostname.startsWith('172.28.') ||
            hostname.startsWith('172.29.') ||
            hostname.startsWith('172.30.') ||
            hostname.startsWith('172.31.')) {
            throw new Error('URLs de localhost ou redes privadas não são permitidas por segurança');
        }
    } catch (error) {
        if (error.message.includes('URL inválida') || error.message.includes('localhost')) {
            throw error;
        }
        // Se não conseguir fazer parse da URL, continua (pode ser URL relativa)
    }
    
    try {
        // Tenta download direto primeiro
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            controller.abort();
        }, timeout);
        
        let response;
        try {
            response = await fetch(url, {
                mode: 'cors',
                signal: controller.signal,
                credentials: 'omit'
            });
        } finally {
            clearTimeout(timeoutId);
        }
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.startsWith('image/')) {
            throw new Error('URL não aponta para uma imagem (Content-Type inválido)');
        }
        
        const blob = await response.blob();
        
        // Valida que o blob é realmente uma imagem
        if (!blob.type || !blob.type.startsWith('image/')) {
            throw new Error('Arquivo baixado não é uma imagem');
        }
        
        // Limita tamanho máximo (10MB)
        const maxSize = 10 * 1024 * 1024;
        if (blob.size > maxSize) {
            throw new Error(`Imagem muito grande (${(blob.size / 1024 / 1024).toFixed(2)}MB). Máximo: 10MB`);
        }
        
        return await blobToDataUrl(blob);
    } catch (error) {
        // Se CORS falhar e useProxy estiver habilitado, tenta abordagem alternativa
        if (useProxy && (error.name === 'TypeError' || error.message.includes('CORS') || error.message.includes('Failed to fetch') || error.name === 'AbortError')) {
            try {
                // Tenta usar elemento img com crossOrigin (funciona para alguns servidores que permitem CORS)
                return await downloadImageAlternative(url);
            } catch (altError) {
                // Se ainda falhar, não há mais opções - o servidor bloqueia CORS
                throw new Error(`Falha ao baixar imagem devido a CORS: ${error.message}. Método alternativo também falhou: ${altError.message}`);
            }
        }
        
        throw error;
    }
}

/**
 * Processa links de evidências e baixa imagens quando possível
 * @param {Array} links - Array de evidências do tipo 'link'
 * @param {Object} options - Opções de processamento
 * @returns {Promise<Array>} Array de evidências convertidas para imagens (sucessos) e links originais (falhas)
 */
export async function processarLinksEvidencia(links, options = {}) {
    if (!Array.isArray(links) || links.length === 0) {
        return { imagens: [], linksFalhados: [] };
    }
    
    // Filtra apenas links que parecem ser imagens
    const imageLinks = links.filter(link => {
        const url = link.dados || link.url || link.link || '';
        return url && isImageUrl(url);
    });
    
    if (imageLinks.length === 0) {
        return { imagens: [], linksFalhados: links };
    }
    
    // Baixa imagens em paralelo
    const downloadPromises = imageLinks.map(async (link) => {
        const url = link.dados || link.url || link.link || '';
        try {
            const dataUrl = await downloadImageFromUrl(url, options);
            
            // Extrai nome do arquivo da URL ou usa título
            let nome = link.titulo || link.nome || 'evidencia';
            const urlMatch = url.match(/\/([^\/\?]+\.(jpg|jpeg|png|gif|webp|bmp|svg))/i);
            if (urlMatch) {
                nome = urlMatch[1];
            } else if (!nome.includes('.')) {
                // Se não tem extensão, adiciona baseado no tipo MIME
                const mimeMatch = dataUrl.match(/data:image\/([^;]+)/);
                if (mimeMatch) {
                    const ext = mimeMatch[1] === 'jpeg' ? 'jpg' : mimeMatch[1];
                    nome = `${nome}.${ext}`;
                }
            }
            
            return {
                tipo: 'arquivo',
                dados: dataUrl,
                nome: nome,
                tipoArquivo: 'imagem',
                origem: 'link',
                urlOriginal: url,
                titulo: link.titulo || link.nome || null
            };
        } catch (error) {
            console.warn('Falha ao baixar imagem do link:', url, error);
            // Retorna o link original para fallback
            return {
                tipo: 'link',
                dados: url,
                titulo: link.titulo || link.nome || null,
                erro: error.message
            };
        }
    });
    
    const resultados = await Promise.all(downloadPromises);
    
    // Separa sucessos (imagens) de falhas (links)
    const imagens = resultados.filter(r => r.tipo === 'arquivo');
    const linksFalhados = resultados.filter(r => r.tipo === 'link');
    
    return { imagens, linksFalhados };
}

