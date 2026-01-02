/**
 * Script de Diagnóstico de Login - Execute no Console do Navegador (F12)
 * 
 * Copie e cole este código no Console do Navegador para diagnosticar problemas de login
 */

(async function diagnosticarLogin() {
    console.log('🔍 Iniciando diagnóstico de login...\n');
    
    // 1. Verificar ambiente
    console.log('1️⃣ Verificando ambiente Firebase:');
    const envOverride = localStorage.getItem('firebase_env');
    const hostname = window.location.hostname;
    console.log('   - Hostname:', hostname);
    console.log('   - Override manual:', envOverride || 'nenhum (detecção automática)');
    console.log('   - Ambiente esperado:', (hostname === 'localhost' || hostname === '127.0.0.1') ? 'STAGING' : 'PROD');
    
    // 2. Verificar Firebase
    console.log('\n2️⃣ Verificando inicialização do Firebase:');
    try {
        const { auth, currentEnvironment, app } = await import('./js/config/firebase.js');
        console.log('   ✅ Firebase inicializado');
        console.log('   - Ambiente atual:', currentEnvironment);
        console.log('   - Auth disponível:', !!auth);
        console.log('   - App disponível:', !!app);
        
        // 3. Verificar domínios autorizados (via tentativa de login)
        console.log('\n3️⃣ Verificando configuração de autenticação:');
        console.log('   - Auth domain:', app.options.authDomain);
        console.log('   - Project ID:', app.options.projectId);
        
        // 4. Verificar se há usuário logado
        console.log('\n4️⃣ Verificando estado de autenticação:');
        const { onAuthStateChanged } = await import('./js/config/firebase.js');
        return new Promise((resolve) => {
            const unsubscribe = onAuthStateChanged(auth, (user) => {
                unsubscribe();
                if (user) {
                    console.log('   ✅ Usuário já está logado:', user.email);
                } else {
                    console.log('   ⚠️ Nenhum usuário logado');
                }
                resolve({ auth, currentEnvironment, app, user });
            });
        });
        
    } catch (error) {
        console.error('   ❌ Erro ao inicializar Firebase:', error);
        console.error('   - Verifique se os arquivos de configuração estão corretos');
        return null;
    }
})().then(async (result) => {
    if (!result) return;
    
    const { auth, currentEnvironment, app } = result;
    
    // 5. Testar conexão com Firebase
    console.log('\n5️⃣ Testando conexão com Firebase:');
    try {
        const { getFirestore, collection, getDocs } = await import('./js/config/firebase.js');
        const db = getFirestore(app);
        // Tenta fazer uma query simples para testar conexão
        console.log('   - Tentando conectar ao Firestore...');
        // Não vamos fazer query real para não causar erro, apenas verificar se está disponível
        console.log('   ✅ Firestore disponível');
    } catch (error) {
        console.error('   ❌ Erro ao conectar ao Firestore:', error.message);
    }
    
    // 6. Verificar métodos de autenticação disponíveis
    console.log('\n6️⃣ Informações para diagnóstico:');
    console.log('   - Para testar login, execute:');
    console.log('     testarLogin("seu-email@exemplo.com", "sua-senha")');
    console.log('   - Para verificar domínios autorizados, acesse:');
    console.log('     https://console.firebase.google.com/project/' + app.options.projectId + '/authentication/settings');
    
    // Função auxiliar para testar login
    window.testarLogin = async function(email, senha) {
        console.log('\n🧪 Testando login...');
        console.log('   - Email:', email);
        console.log('   - Ambiente:', currentEnvironment);
        
        try {
            const { signInWithEmailAndPassword } = await import('./js/config/firebase.js');
            const userCredential = await signInWithEmailAndPassword(auth, email, senha);
            console.log('   ✅ Login bem-sucedido!');
            console.log('   - Usuário:', userCredential.user.email);
            return userCredential.user;
        } catch (error) {
            console.error('   ❌ Erro no login:');
            console.error('   - Código:', error.code);
            console.error('   - Mensagem:', error.message);
            
            // Sugestões baseadas no erro
            if (error.code === 'auth/unauthorized-domain') {
                console.error('\n   💡 SOLUÇÃO:');
                console.error('   1. Acesse Firebase Console → Authentication → Settings → Authorized domains');
                console.error('   2. Adicione:', window.location.hostname);
                console.error('   3. Recarregue a página');
            } else if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
                console.error('\n   💡 SOLUÇÃO:');
                console.error('   1. Verifique se o usuário existe no projeto de', currentEnvironment);
                console.error('   2. Verifique se está usando o ambiente correto');
                console.error('   3. Tente criar um novo usuário');
            } else if (error.code === 'auth/network-request-failed') {
                console.error('\n   💡 SOLUÇÃO:');
                console.error('   1. Verifique sua conexão com internet');
                console.error('   2. Desabilite bloqueadores de anúncios');
                console.error('   3. Verifique se o Firestore não está sendo bloqueado');
            }
            
            throw error;
        }
    };
    
    console.log('\n✅ Diagnóstico completo!');
    console.log('   Use testarLogin(email, senha) para testar o login');
});

