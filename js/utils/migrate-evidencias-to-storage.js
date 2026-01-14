// =================================================================
// UTILITÁRIO: MIGRAÇÃO DE EVIDÊNCIAS BASE64 PARA FIREBASE STORAGE
// =================================================================

/**
 * Função opcional para migrar evidências existentes de base64 para Firebase Storage
 * 
 * IMPORTANTE: Esta função deve ser executada manualmente quando necessário.
 * Ela lê todas as sprints, tarefas e cenários, identifica evidências em base64,
 * faz upload para Storage e atualiza os documentos no Firestore.
 * 
 * USO:
 * 1. Abra o console do navegador
 * 2. Execute: migrateEvidenciasToStorage()
 * 3. Acompanhe o progresso no console
 */

import { imageUploadService } from '../services/ImageUploadService.js';
import { auth, db } from '../config/firebase.js';
import { collection, getDocs, doc, updateDoc, query, where } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { SPRINT_COLLECTION } from '../config/constants.js';

/**
 * Converte data URL para Blob
 */
function dataURLToBlob(dataURL) {
    const arr = dataURL.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
}

/**
 * Migra evidências de base64 para Firebase Storage
 * @param {Object} options - Opções de migração
 * @param {Function} onProgress - Callback de progresso
 * @returns {Promise<Object>} Estatísticas da migração
 */
export async function migrateEvidenciasToStorage(options = {}, onProgress = null) {
    const {
        dryRun = false, // Se true, apenas simula sem fazer alterações
        batchSize = 10, // Número de evidências processadas por vez
        maxSize = 100 * 1024 // Tamanho máximo em bytes para migrar (arquivos menores ficam como base64)
    } = options;

    const currentUser = auth.currentUser;
    if (!currentUser) {
        throw new Error('Usuário não autenticado');
    }

    const stats = {
        sprintsProcessed: 0,
        tarefasProcessed: 0,
        cenariosProcessed: 0,
        evidenciasProcessed: 0,
        evidenciasMigrated: 0,
        evidenciasSkipped: 0,
        errors: []
    };

    try {
        console.log('🚀 Iniciando migração de evidências para Firebase Storage...');
        if (dryRun) {
            console.log('⚠️ MODO DRY RUN: Nenhuma alteração será feita');
        }

        // Busca todas as sprints
        const sprintsRef = collection(db, SPRINT_COLLECTION);
        const sprintsSnapshot = await getDocs(sprintsRef);
        const sprints = sprintsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        console.log(`📦 Encontradas ${sprints.length} sprints`);

        for (const sprint of sprints) {
            stats.sprintsProcessed++;

            if (!sprint.tarefas || sprint.tarefas.length === 0) {
                continue;
            }

            for (const tarefa of sprint.tarefas) {
                stats.tarefasProcessed++;

                if (!tarefa.cenarios || tarefa.cenarios.length === 0) {
                    continue;
                }

                let tarefaNeedsUpdate = false;
                const cenariosAtualizados = [];

                for (const cenario of tarefa.cenarios) {
                    stats.cenariosProcessed++;

                    const evidencias = normalizarEvidencias(cenario.evidencias || cenario.evidencia);
                    if (evidencias.length === 0) {
                        cenariosAtualizados.push(cenario);
                        continue;
                    }

                    const evidenciasAtualizadas = [];
                    let cenarioNeedsUpdate = false;

                    for (const evidencia of evidencias) {
                        stats.evidenciasProcessed++;

                        // Verifica se é evidência de arquivo em base64
                        if (evidencia.tipo === 'arquivo' && imageUploadService.isBase64(evidencia.dados)) {
                            // Verifica tamanho
                            const base64Data = evidencia.dados;
                            const sizeInBytes = (base64Data.length * 3) / 4;

                            if (sizeInBytes < maxSize) {
                                // Arquivo pequeno, mantém como base64
                                evidenciasAtualizadas.push(evidencia);
                                stats.evidenciasSkipped++;
                                continue;
                            }

                            try {
                                // Converte base64 para blob
                                const blob = dataURLToBlob(base64Data);
                                const file = new File([blob], evidencia.nome || 'evidencia.jpg', {
                                    type: blob.type
                                });

                                // Gera caminho no Storage
                                const storagePath = imageUploadService.generateStoragePath(
                                    sprint.ownerId || currentUser.uid,
                                    sprint.id,
                                    tarefa.id,
                                    cenario.id,
                                    evidencia.nome || 'evidencia.jpg'
                                );

                                if (!dryRun) {
                                    // Faz upload para Storage
                                    const result = await imageUploadService.uploadImage(
                                        file,
                                        storagePath,
                                        {
                                            optimize: true,
                                            generateThumbnail: true
                                        }
                                    );

                                    // Atualiza evidência com URL
                                    evidenciasAtualizadas.push({
                                        ...evidencia,
                                        dados: result.url,
                                        storagePath: result.storagePath,
                                        thumbnail: result.thumbnail,
                                        originalBase64: base64Data // Mantém backup do base64 original
                                    });

                                    stats.evidenciasMigrated++;
                                    cenarioNeedsUpdate = true;
                                    tarefaNeedsUpdate = true;
                                } else {
                                    // Dry run: apenas simula
                                    evidenciasAtualizadas.push({
                                        ...evidencia,
                                        dados: `[STORAGE_URL]${storagePath}`,
                                        storagePath: storagePath
                                    });
                                    stats.evidenciasMigrated++;
                                    cenarioNeedsUpdate = true;
                                    tarefaNeedsUpdate = true;
                                }
                            } catch (error) {
                                console.error(`Erro ao migrar evidência ${evidencia.nome}:`, error);
                                stats.errors.push({
                                    sprint: sprint.id,
                                    tarefa: tarefa.id,
                                    cenario: cenario.id,
                                    evidencia: evidencia.nome,
                                    error: error.message
                                });
                                // Mantém evidência original em caso de erro
                                evidenciasAtualizadas.push(evidencia);
                            }
                        } else {
                            // Evidência já está em formato correto ou é link
                            evidenciasAtualizadas.push(evidencia);
                        }
                    }

                    if (cenarioNeedsUpdate) {
                        cenariosAtualizados.push({
                            ...cenario,
                            evidencias: evidenciasAtualizadas
                        });
                    } else {
                        cenariosAtualizados.push(cenario);
                    }
                }

                // Atualiza tarefa no Firestore se necessário
                if (tarefaNeedsUpdate && !dryRun) {
                    const tarefaAtualizada = {
                        ...tarefa,
                        cenarios: cenariosAtualizados
                    };

                    // Atualiza a tarefa na sprint
                    const sprintRef = doc(db, SPRINT_COLLECTION, sprint.id);
                    const sprintData = { ...sprint };
                    const tarefaIndex = sprintData.tarefas.findIndex(t => t.id === tarefa.id);
                    if (tarefaIndex !== -1) {
                        sprintData.tarefas[tarefaIndex] = tarefaAtualizada;
                        await updateDoc(sprintRef, { tarefas: sprintData.tarefas });
                        console.log(`✅ Tarefa ${tarefa.id} atualizada`);
                    }
                }

                // Callback de progresso
                if (onProgress) {
                    onProgress({
                        ...stats,
                        currentSprint: sprint.nome,
                        currentTarefa: tarefa.titulo
                    });
                }
            }
        }

        console.log('✅ Migração concluída!');
        console.log('Estatísticas:', stats);

        return stats;
    } catch (error) {
        console.error('❌ Erro durante migração:', error);
        throw error;
    }
}

/**
 * Normaliza evidências (mesma função do script.js)
 */
function normalizarEvidencias(evidencia) {
    if (!evidencia) return [];
    
    if (Array.isArray(evidencia)) {
        return evidencia;
    }
    
    if (typeof evidencia === 'string' && evidencia.trim() !== '') {
        const tipoArquivo = evidencia.startsWith('data:video/') ? 'video' : 'imagem';
        return [{
            tipo: 'arquivo',
            dados: evidencia,
            nome: tipoArquivo === 'video' ? 'evidencia.mp4' : 'evidencia.png',
            tipoArquivo: tipoArquivo
        }];
    }
    
    return [];
}

// Disponibiliza função globalmente para uso no console
if (typeof window !== 'undefined') {
    window.migrateEvidenciasToStorage = migrateEvidenciasToStorage;
}

export default migrateEvidenciasToStorage;

