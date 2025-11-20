/**
 * Script de Migração: Realtime Database → Firestore
 * 
 * Este script migra todos os dados do Realtime Database para o Firestore Database.
 * 
 * IMPORTANTE:
 * - Execute este script apenas UMA VEZ
 * - Faça backup dos dados antes de executar
 * - Execute em ambiente controlado primeiro (staging)
 * - Verifique os dados após a migração
 * 
 * USO no Console do Navegador:
 * import('./scripts/migrate-to-firestore.js').then(m => m.migrateToFirestore())
 */

/**
 * Migra uma coleção do Realtime Database para o Firestore
 * @param {string} collectionName - Nome da coleção
 * @param {Function} transformFn - Função opcional para transformar dados antes de salvar
 * @param {Object} firebase - Objeto com as funções do Firebase
 */
async function migrateCollection(collectionName, transformFn = null, firebase = null) {
    console.log(`\n🔄 Migrando coleção: ${collectionName}`);
    
    if (!firebase) {
        throw new Error('Firebase não foi injetado. Use migrateToFirestore() que injeta automaticamente.');
    }
    
    const { realtimeDb, databaseRef, get, db, collection, doc, setDoc, writeBatch } = firebase;
    
    try {
        // 1. Busca todos os dados do Realtime Database
        const realtimeRef = databaseRef(realtimeDb, collectionName);
        const snapshot = await get(realtimeRef);
        
        if (!snapshot.exists()) {
            console.log(`   ⚠️  Coleção ${collectionName} não existe no Realtime Database`);
            return { migrated: 0, errors: 0 };
        }
        
        const data = snapshot.val();
        const items = Object.entries(data || {});
        
        if (items.length === 0) {
            console.log(`   ℹ️  Coleção ${collectionName} está vazia`);
            return { migrated: 0, errors: 0 };
        }
        
        console.log(`   📊 Encontrados ${items.length} documentos`);
        
        // 2. Prepara batch para escrever no Firestore
        const firestoreRef = collection(db, collectionName);
        let migrated = 0;
        let errors = 0;
        
        // Processa em lotes de 500 (limite do Firestore)
        const batchSize = 500;
        for (let i = 0; i < items.length; i += batchSize) {
            const batch = writeBatch(db);
            const batchItems = items.slice(i, i + batchSize);
            
            for (const [docId, docData] of batchItems) {
                try {
                    // Transforma dados se necessário
                    let transformedData = transformFn ? transformFn(docId, docData) : docData;
                    
                    // Remove campos nulos ou undefined
                    if (transformedData && typeof transformedData === 'object') {
                        transformedData = Object.fromEntries(
                            Object.entries(transformedData).filter(([_, v]) => v !== null && v !== undefined)
                        );
                    }
                    
                    // Cria referência do documento no Firestore
                    const docRef = doc(firestoreRef, docId);
                    
                    // Adiciona ao batch
                    batch.set(docRef, transformedData, { merge: true });
                    
                    migrated++;
                } catch (error) {
                    console.error(`   ❌ Erro ao processar documento ${docId}:`, error.message);
                    errors++;
                }
            }
            
            // Executa batch
            try {
                await batch.commit();
                console.log(`   ✅ Lote ${Math.floor(i / batchSize) + 1}: ${batchItems.length} documentos migrados`);
            } catch (error) {
                console.error(`   ❌ Erro ao executar batch:`, error.message);
                errors += batchItems.length;
            }
        }
        
        console.log(`   ✅ Coleção ${collectionName} migrada: ${migrated} documentos, ${errors} erros`);
        return { migrated, errors };
        
    } catch (error) {
        console.error(`   ❌ Erro ao migrar coleção ${collectionName}:`, error);
        throw error;
    }
}

/**
 * Transforma dados de sprints (converte arrays de tarefas se necessário)
 */
function transformSprint(docId, data) {
    // Garante que tarefas seja um array
    if (data.tarefas && typeof data.tarefas === 'object' && !Array.isArray(data.tarefas)) {
        data.tarefas = Object.values(data.tarefas);
    }
    
    // Garante que cada tarefa tenha cenários como array
    if (data.tarefas && Array.isArray(data.tarefas)) {
        data.tarefas = data.tarefas.map(tarefa => {
            if (tarefa.cenarios && typeof tarefa.cenarios === 'object' && !Array.isArray(tarefa.cenarios)) {
                tarefa.cenarios = Object.values(tarefa.cenarios);
            }
            return tarefa;
        });
    }
    
    return data;
}

/**
 * Função principal de migração
 * Injeta automaticamente as dependências do Firebase
 */
export async function migrateToFirestore() {
    // Importa dependências do Firebase dinamicamente
    const firebaseModule = await import('../js/config/firebase.js');
    const { writeBatch: writeBatchFn } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
    
    const firebase = {
        realtimeDb: firebaseModule.realtimeDb,
        databaseRef: firebaseModule.databaseRef,
        get: firebaseModule.get,
        db: firebaseModule.db,
        collection: firebaseModule.collection,
        doc: firebaseModule.doc,
        setDoc: firebaseModule.setDoc,
        writeBatch: writeBatchFn
    };
    
    console.log('🚀 Iniciando migração: Realtime Database → Firestore\n');
    console.log('⚠️  ATENÇÃO: Este processo é IRREVERSÍVEL!');
    console.log('⚠️  Certifique-se de ter feito backup dos dados!\n');
    
    const startTime = Date.now();
    const results = {
        sprints: { migrated: 0, errors: 0 },
        users: { migrated: 0, errors: 0 },
        logs: { migrated: 0, errors: 0 }
    };
    
    try {
        // 1. Migra sprints (coleção principal)
        results.sprints = await migrateCollection('sprints', transformSprint, firebase);
        
        // 2. Migra users
        results.users = await migrateCollection('users', null, firebase);
        
        // 3. Migra logs (se existir)
        results.logs = await migrateCollection('logs', null, firebase);
        
        // Resumo
        const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
        const totalMigrated = results.sprints.migrated + results.users.migrated + results.logs.migrated;
        const totalErrors = results.sprints.errors + results.users.errors + results.logs.errors;
        
        console.log('\n' + '='.repeat(50));
        console.log('📊 RESUMO DA MIGRAÇÃO');
        console.log('='.repeat(50));
        console.log(`✅ Sprints: ${results.sprints.migrated} migrados, ${results.sprints.errors} erros`);
        console.log(`✅ Users: ${results.users.migrated} migrados, ${results.users.errors} erros`);
        console.log(`✅ Logs: ${results.logs.migrated} migrados, ${results.logs.errors} erros`);
        console.log(`\n📈 Total: ${totalMigrated} documentos migrados, ${totalErrors} erros`);
        console.log(`⏱️  Tempo total: ${totalTime}s`);
        console.log('='.repeat(50));
        
        if (totalErrors === 0) {
            console.log('\n✅ Migração concluída com SUCESSO!');
            console.log('⚠️  PRÓXIMOS PASSOS:');
            console.log('   1. Verifique os dados no Firestore Console');
            console.log('   2. Teste a aplicação com os novos dados');
            console.log('   3. Se tudo estiver OK, o código já está atualizado para usar Firestore');
        } else {
            console.log('\n⚠️  Migração concluída com ERROS!');
            console.log('   Revise os erros acima e corrija antes de continuar.');
        }
        
        return results;
        
    } catch (error) {
        console.error('\n❌ ERRO CRÍTICO na migração:', error);
        throw error;
    }
}

// Se executado no navegador, expõe globalmente
if (typeof window !== 'undefined') {
    window.migrateToFirestore = migrateToFirestore;
    console.log('✅ Script de migração carregado!');
    console.log('💡 Execute: migrateToFirestore() no console para iniciar a migração');
    console.log('💡 Ou: import("./scripts/migrate-to-firestore.js").then(m => m.migrateToFirestore())');
}
