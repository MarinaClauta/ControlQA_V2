// =================================================================
// UTILITÁRIOS: OTIMIZAÇÃO DE IMAGENS
// =================================================================

/**
 * Comprime uma imagem antes do upload
 * @param {File|Blob} file - Arquivo de imagem a ser comprimido
 * @param {Object} options - Opções de compressão
 * @param {number} options.maxWidth - Largura máxima (padrão: 1920)
 * @param {number} options.maxHeight - Altura máxima (padrão: 1080)
 * @param {number} options.quality - Qualidade (0-1, padrão: 0.8)
 * @param {string} options.outputFormat - Formato de saída ('image/jpeg', 'image/png', 'image/webp')
 * @returns {Promise<Blob>} Imagem comprimida
 */
export async function compressImage(file, options = {}) {
    const {
        maxWidth = 1920,
        maxHeight = 1080,
        quality = 0.8,
        outputFormat = 'image/jpeg'
    } = options;

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const img = new Image();
            
            img.onload = () => {
                // Calcula novas dimensões mantendo proporção
                let width = img.width;
                let height = img.height;
                
                if (width > maxWidth || height > maxHeight) {
                    const ratio = Math.min(maxWidth / width, maxHeight / height);
                    width = width * ratio;
                    height = height * ratio;
                }
                
                // Cria canvas para redimensionar
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                // Converte para blob com compressão
                canvas.toBlob(
                    (blob) => {
                        if (blob) {
                            resolve(blob);
                        } else {
                            reject(new Error('Falha ao comprimir imagem'));
                        }
                    },
                    outputFormat,
                    quality
                );
            };
            
            img.onerror = () => reject(new Error('Erro ao carregar imagem'));
            img.src = e.target.result;
        };
        
        reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
        reader.readAsDataURL(file);
    });
}

/**
 * Gera thumbnail de uma imagem
 * @param {File|Blob|string} source - Fonte da imagem (File, Blob ou URL)
 * @param {Object} options - Opções do thumbnail
 * @param {number} options.width - Largura do thumbnail (padrão: 200)
 * @param {number} options.height - Altura do thumbnail (padrão: 200)
 * @param {number} options.quality - Qualidade (0-1, padrão: 0.7)
 * @returns {Promise<string>} Data URL do thumbnail
 */
export async function generateThumbnail(source, options = {}) {
    const {
        width = 200,
        height = 200,
        quality = 0.7
    } = options;

    return new Promise((resolve, reject) => {
        const img = new Image();
        
        img.onload = () => {
            // Calcula dimensões mantendo proporção
            let thumbWidth = width;
            let thumbHeight = height;
            
            const ratio = Math.min(width / img.width, height / img.height);
            thumbWidth = img.width * ratio;
            thumbHeight = img.height * ratio;
            
            // Cria canvas para thumbnail
            const canvas = document.createElement('canvas');
            canvas.width = thumbWidth;
            canvas.height = thumbHeight;
            
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, thumbWidth, thumbHeight);
            
            // Converte para data URL
            const dataURL = canvas.toDataURL('image/jpeg', quality);
            resolve(dataURL);
        };
        
        img.onerror = () => reject(new Error('Erro ao gerar thumbnail'));
        
        // Carrega imagem de acordo com o tipo de fonte
        if (source instanceof File || source instanceof Blob) {
            const reader = new FileReader();
            reader.onload = (e) => {
                img.src = e.target.result;
            };
            reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
            reader.readAsDataURL(source);
        } else if (typeof source === 'string') {
            img.src = source;
        } else {
            reject(new Error('Tipo de fonte não suportado'));
        }
    });
}

/**
 * Verifica se o navegador suporta WebP
 * @returns {Promise<boolean>} True se suporta WebP
 */
export function supportsWebP() {
    return new Promise((resolve) => {
        const webP = new Image();
        webP.onload = webP.onerror = () => {
            resolve(webP.height === 2);
        };
        webP.src = 'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA';
    });
}

/**
 * Otimiza imagem automaticamente (comprime e gera thumbnail)
 * @param {File} file - Arquivo de imagem
 * @param {Object} options - Opções de otimização
 * @returns {Promise<Object>} Objeto com imagem comprimida e thumbnail
 */
export async function optimizeImage(file, options = {}) {
    const {
        compress = true,
        generateThumb = true,
        maxWidth = 1920,
        maxHeight = 1080,
        quality = 0.8,
        thumbWidth = 200,
        thumbHeight = 200
    } = options;

    const result = {
        original: file,
        compressed: null,
        thumbnail: null,
        originalSize: file.size,
        compressedSize: null,
        compressionRatio: null
    };

    try {
        // Comprime imagem se solicitado
        if (compress) {
            result.compressed = await compressImage(file, {
                maxWidth,
                maxHeight,
                quality
            });
            result.compressedSize = result.compressed.size;
            result.compressionRatio = ((1 - result.compressedSize / result.originalSize) * 100).toFixed(1);
        } else {
            result.compressed = file;
            result.compressedSize = file.size;
        }

        // Gera thumbnail se solicitado
        if (generateThumb) {
            result.thumbnail = await generateThumbnail(result.compressed, {
                width: thumbWidth,
                height: thumbHeight
            });
        }

        return result;
    } catch (error) {
        console.error('Erro ao otimizar imagem:', error);
        // Retorna original em caso de erro
        return {
            ...result,
            compressed: file,
            thumbnail: null
        };
    }
}

/**
 * Valida se o arquivo é uma imagem
 * @param {File} file - Arquivo a ser validado
 * @returns {boolean} True se for imagem
 */
export function isImageFile(file) {
    return file && file.type.startsWith('image/');
}

/**
 * Obtém informações da imagem (dimensões, tamanho, tipo)
 * @param {File|Blob|string} source - Fonte da imagem
 * @returns {Promise<Object>} Informações da imagem
 */
export async function getImageInfo(source) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        
        img.onload = () => {
            resolve({
                width: img.width,
                height: img.height,
                aspectRatio: img.width / img.height,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight
            });
        };
        
        img.onerror = () => reject(new Error('Erro ao carregar imagem'));
        
        if (source instanceof File || source instanceof Blob) {
            const reader = new FileReader();
            reader.onload = (e) => {
                img.src = e.target.result;
            };
            reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
            reader.readAsDataURL(source);
        } else if (typeof source === 'string') {
            img.src = source;
        } else {
            reject(new Error('Tipo de fonte não suportado'));
        }
    });
}

/**
 * Converte blob para data URL
 * @param {Blob} blob - Blob a ser convertido
 * @returns {Promise<string>} Data URL
 */
export function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Erro ao converter blob'));
        reader.readAsDataURL(blob);
    });
}

/**
 * Converte data URL para blob
 * @param {string} dataURL - Data URL a ser convertida
 * @returns {Promise<Blob>} Blob
 */
export function dataURLToBlob(dataURL) {
    return new Promise((resolve, reject) => {
        try {
            const arr = dataURL.split(',');
            const mime = arr[0].match(/:(.*?);/)[1];
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            
            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }
            
            resolve(new Blob([u8arr], { type: mime }));
        } catch (error) {
            reject(error);
        }
    });
}

