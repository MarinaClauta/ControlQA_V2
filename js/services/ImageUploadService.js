// =================================================================
// SERVIÇO: UPLOAD DE IMAGENS PARA FIREBASE STORAGE
// =================================================================

import {
    storage,
    ref,
    uploadBytes,
    uploadBytesResumable,
    getDownloadURL,
    deleteObject
} from '../config/firebase.js';
import { optimizeImage } from '../utils/image-optimizer.js';

/**
 * Serviço para gerenciar upload e download de imagens no Firebase Storage
 */
class ImageUploadService {
    constructor() {
        this.maxFileSize = 10 * 1024 * 1024; // 10MB
        this.allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        this.allowedVideoTypes = ['video/mp4'];
    }

    /**
     * Valida se o arquivo é permitido
     * @param {File} file - Arquivo a ser validado
     * @returns {Object} { valid: boolean, error?: string }
     */
    validateFile(file) {
        if (!file) {
            return { valid: false, error: 'Nenhum arquivo fornecido' };
        }

        if (file.size > this.maxFileSize) {
            return { valid: false, error: `Arquivo excede o tamanho máximo de ${this.maxFileSize / 1024 / 1024}MB` };
        }

        const isImage = this.allowedImageTypes.includes(file.type);
        const isVideo = this.allowedVideoTypes.includes(file.type);

        if (!isImage && !isVideo) {
            return { valid: false, error: 'Tipo de arquivo não permitido. Use imagens (JPEG, PNG, WebP) ou vídeos (MP4)' };
        }

        return { valid: true };
    }

    /**
     * Gera caminho no Storage para evidência
     * @param {string} userId - ID do usuário
     * @param {string} sprintId - ID da sprint
     * @param {string} tarefaId - ID da tarefa
     * @param {string} cenarioId - ID do cenário
     * @param {string} filename - Nome do arquivo
     * @param {boolean} isThumbnail - Se é thumbnail
     * @returns {string} Caminho no Storage
     */
    generateStoragePath(userId, sprintId, tarefaId, cenarioId, filename, isThumbnail = false) {
        const timestamp = Date.now();
        const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_');
        const extension = sanitizedFilename.split('.').pop() || 'jpg';
        const baseName = sanitizedFilename.replace(/\.[^/.]+$/, '');
        const finalFilename = isThumbnail 
            ? `${timestamp}-${baseName}-thumb.${extension}`
            : `${timestamp}-${baseName}.${extension}`;
        
        return `evidencias/${userId}/${sprintId}/${tarefaId}/${cenarioId}/${finalFilename}`;
    }

    /**
     * Faz upload de uma imagem para Firebase Storage
     * @param {File} file - Arquivo a ser enviado
     * @param {string} storagePath - Caminho no Storage
     * @param {Object} options - Opções de upload
     * @param {Function} onProgress - Callback de progresso (0-100)
     * @returns {Promise<Object>} { url: string, storagePath: string, thumbnail?: string }
     */
    async uploadImage(file, storagePath, options = {}, onProgress = null) {
        const {
            optimize = true,
            generateThumbnail = true,
            maxWidth = 1920,
            maxHeight = 1080,
            quality = 0.8
        } = options;

        // Valida arquivo
        const validation = this.validateFile(file);
        if (!validation.valid) {
            throw new Error(validation.error);
        }

        let fileToUpload = file;
        let thumbnailDataURL = null;

        // Otimiza imagem se for imagem e otimização estiver habilitada
        if (file.type.startsWith('image/') && optimize) {
            try {
                const optimized = await optimizeImage(file, {
                    compress: true,
                    generateThumb: generateThumbnail,
                    maxWidth,
                    maxHeight,
                    quality
                });

                fileToUpload = optimized.compressed;
                thumbnailDataURL = optimized.thumbnail;
            } catch (error) {
                console.warn('Erro ao otimizar imagem, usando original:', error);
            }
        }

        // Faz upload do arquivo principal
        const storageRef = ref(storage, storagePath);
        
        let uploadTask;
        if (onProgress) {
            // Upload com progresso
            uploadTask = uploadBytesResumable(storageRef, fileToUpload);
            
            return new Promise((resolve, reject) => {
                uploadTask.on('state_changed',
                    (snapshot) => {
                        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                        if (onProgress) {
                            onProgress(progress);
                        }
                    },
                    (error) => {
                        reject(error);
                    },
                    async () => {
                        try {
                            const url = await getDownloadURL(uploadTask.snapshot.ref);
                            let thumbnailURL = null;

                            // Faz upload do thumbnail se existir
                            if (thumbnailDataURL && generateThumbnail) {
                                const thumbnailPath = storagePath.replace(/\.([^.]+)$/, '-thumb.$1');
                                const thumbnailRef = ref(storage, thumbnailPath);
                                const thumbnailBlob = await this.dataURLToBlob(thumbnailDataURL);
                                await uploadBytes(thumbnailRef, thumbnailBlob);
                                thumbnailURL = await getDownloadURL(thumbnailRef);
                            }

                            resolve({
                                url,
                                storagePath,
                                thumbnail: thumbnailURL,
                                size: fileToUpload.size,
                                originalSize: file.size
                            });
                        } catch (error) {
                            reject(error);
                        }
                    }
                );
            });
        } else {
            // Upload simples sem progresso
            await uploadBytes(storageRef, fileToUpload);
            const url = await getDownloadURL(storageRef);

            // Faz upload do thumbnail se existir
            if (thumbnailDataURL && generateThumbnail) {
                const thumbnailPath = storagePath.replace(/\.([^.]+)$/, '-thumb.$1');
                const thumbnailRef = ref(storage, thumbnailPath);
                const thumbnailBlob = await this.dataURLToBlob(thumbnailDataURL);
                await uploadBytes(thumbnailRef, thumbnailBlob);
                const thumbnailURL = await getDownloadURL(thumbnailRef);
                return { url, storagePath, thumbnail: thumbnailURL };
            }

            return { url, storagePath };
        }
    }

    /**
     * Faz upload de múltiplas imagens
     * @param {File[]} files - Array de arquivos
     * @param {string} basePath - Caminho base no Storage (sem nome do arquivo)
     * @param {Object} options - Opções de upload
     * @param {Function} onProgress - Callback de progresso geral
     * @returns {Promise<Array>} Array de resultados
     */
    async uploadImages(files, basePath, options = {}, onProgress = null) {
        const results = [];
        const total = files.length;

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const filename = file.name;
            const storagePath = `${basePath}/${filename}`;

            try {
                const fileProgress = (progress) => {
                    if (onProgress) {
                        const overallProgress = ((i + progress / 100) / total) * 100;
                        onProgress(overallProgress, i + 1, total);
                    }
                };

                const result = await this.uploadImage(file, storagePath, options, fileProgress);
                results.push({ success: true, file: filename, ...result });
            } catch (error) {
                console.error(`Erro ao fazer upload de ${filename}:`, error);
                results.push({ success: false, file: filename, error: error.message });
            }
        }

        return results;
    }

    /**
     * Obtém URL de download de uma imagem
     * @param {string} storagePath - Caminho no Storage
     * @returns {Promise<string>} URL de download
     */
    async getImageURL(storagePath) {
        try {
            const storageRef = ref(storage, storagePath);
            return await getDownloadURL(storageRef);
        } catch (error) {
            console.error('Erro ao obter URL da imagem:', error);
            throw error;
        }
    }

    /**
     * Deleta uma imagem do Storage
     * @param {string} storagePath - Caminho no Storage
     * @returns {Promise<void>}
     */
    async deleteImage(storagePath) {
        try {
            const storageRef = ref(storage, storagePath);
            await deleteObject(storageRef);

            // Tenta deletar thumbnail também
            const thumbnailPath = storagePath.replace(/\.([^.]+)$/, '-thumb.$1');
            try {
                const thumbnailRef = ref(storage, thumbnailPath);
                await deleteObject(thumbnailRef);
            } catch (error) {
                // Thumbnail pode não existir, ignora erro
                console.warn('Thumbnail não encontrado para deletar:', thumbnailPath);
            }
        } catch (error) {
            console.error('Erro ao deletar imagem:', error);
            throw error;
        }
    }

    /**
     * Converte data URL para Blob
     * @param {string} dataURL - Data URL
     * @returns {Promise<Blob>} Blob
     */
    async dataURLToBlob(dataURL) {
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

    /**
     * Verifica se uma evidência é base64 (formato antigo) ou URL (formato novo)
     * @param {string} dados - Dados da evidência
     * @returns {boolean} True se for base64
     */
    isBase64(dados) {
        return typeof dados === 'string' && dados.startsWith('data:');
    }

    /**
     * Verifica se uma evidência é URL do Storage
     * @param {string} dados - Dados da evidência
     * @returns {boolean} True se for URL
     */
    isStorageURL(dados) {
        return typeof dados === 'string' && 
               (dados.startsWith('https://firebasestorage.googleapis.com/') ||
                dados.startsWith('https://storage.googleapis.com/'));
    }
}

// Exporta instância singleton
export const imageUploadService = new ImageUploadService();
export default imageUploadService;

