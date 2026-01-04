/**
 * Script de Diagnóstico Detalhado para Login
 * 
 * Execute este script no Console do Navegador (F12) para diagnosticar
 * problemas de login mesmo quando tudo parece estar configurado corretamente.
 * 
 * Como usar:
 * 1. Abra o DevTools (F12)
 * 2. Vá na aba Console
 * 3. Digite 'allow pasting' e pressione Enter (se necessário)
 * 4. Cole este script completo e pressione Enter
 */

(async function() {
    console.log('%c=== DIAGNÓSTICO DETALHADO DE LOGIN ===', 'font-size: 16px; font-weight: bold; color: #ef4444;');
    console.log('');
    
    try {
        // 1. Verificar Firebase
        console.log('%c1. VERIFICANDO FIREBASE', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
        const { auth, app, currentEnvironment } = await import('./js/config/firebase.js');
        console.log('   ✓ Firebase importado com sucesso');
        console.log('   - Projeto:', app.options.projectId);
        console.log('   - Auth Domain:', app.options.authDomain);
        console.log('   - Ambiente:', currentEnvironment);
        console.log('   - Auth inicializado:', !!auth);
        console.log('');
        
        // 2. Verificar usuário atual
        console.log('%c2. USUÁRIO ATUAL', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
        if (auth.currentUser) {
            console.log('   ⚠️ Já existe um usuário logado:', auth.currentUser.email);
            console.log('   - UID:', auth.currentUser.uid);
        } else {
            console.log('   ✓ Nenhum usuário logado (esperado)');
        }
        console.log('');
        
        // 3. Testar login direto
        console.log('%c3. TESTE DE LOGIN DIRETO', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
        console.log('   Para testar, execute:');
        console.log('   testarLogin("seu-email@exemplo.com", "sua-senha")');
        console.log('');
        
        // Função para testar login
        window.testarLogin = async function(email, senha) {
            console.log('%c--- TESTE DE LOGIN ---', 'font-size: 14px; font-weight: bold; color: #10b981;');
            console.log('Email:', email);
            console.log('Senha:', '*'.repeat(senha.length));
            console.log('');
            
            try {
                // Verificar formato do email
                console.log('Verificando formato do email...');
                const emailTrimmed = email.trim();
                if (email !== emailTrimmed) {
                    console.warn('   ⚠️ Email tem espaços! Original:', JSON.stringify(email));
                    console.warn('   Trimmed:', JSON.stringify(emailTrimmed));
                }
                
                // Verificar senha
                console.log('Verificando senha...');
                if (senha.length < 6) {
                    console.error('   ❌ Senha muito curta (mínimo 6 caracteres)');
                    return;
                }
                if (senha.includes(' ')) {
                    console.warn('   ⚠️ Senha contém espaços!');
                }
                
                // Importar função de login
                console.log('Importando signInWithEmailAndPassword...');
                const { signInWithEmailAndPassword, setPersistence, browserSessionPersistence } = await import('./js/config/firebase.js');
                const { auth } = await import('./js/config/firebase.js');
                
                // Configurar persistência
                console.log('Configurando persistência...');
                await setPersistence(auth, browserSessionPersistence);
                console.log('   ✓ Persistência configurada');
                
                // Tentar login
                console.log('Tentando fazer login...');
                console.log('   - Email (trimmed):', JSON.stringify(emailTrimmed));
                console.log('   - Senha length:', senha.length);
                
                const userCredential = await signInWithEmailAndPassword(auth, emailTrimmed, senha);
                
                console.log('%c   ✅ LOGIN BEM-SUCEDIDO!', 'color: #10b981; font-weight: bold;');
                console.log('   - Usuário:', userCredential.user.email);
                console.log('   - UID:', userCredential.user.uid);
                return userCredential.user;
                
            } catch (error) {
                console.error('%c   ❌ ERRO NO LOGIN', 'color: #ef4444; font-weight: bold;');
                console.error('   - Código:', error.code);
                console.error('   - Mensagem:', error.message);
                
                // Detalhes adicionais
                if (error.error) {
                    console.error('   - Error object:', error.error);
                }
                if (error.errors) {
                    console.error('   - Errors array:', error.errors);
                }
                
                // Verificar formato do erro
                console.log('');
                console.log('   Análise do erro:');
                if (error.code === 400 || error.message === 'INVALID_LOGIN_CREDENTIALS') {
                    console.log('   - Tipo: INVALID_LOGIN_CREDENTIALS (400)');
                    console.log('   - Possíveis causas:');
                    console.log('     1. Email ou senha incorretos');
                    console.log('     2. Usuário não existe no projeto Firebase correto');
                    console.log('     3. Ambiente Firebase incorreto (staging vs produção)');
                    console.log('     4. Problema com caracteres especiais na senha');
                } else if (error.code === 'auth/user-not-found') {
                    console.log('   - Tipo: Usuário não encontrado');
                    console.log('   - Solução: Verifique se o usuário existe no Firebase Console');
                } else if (error.code === 'auth/wrong-password') {
                    console.log('   - Tipo: Senha incorreta');
                    console.log('   - Solução: Verifique a senha (case-sensitive)');
                } else if (error.code === 'auth/invalid-email') {
                    console.log('   - Tipo: Email inválido');
                    console.log('   - Solução: Verifique o formato do email');
                } else {
                    console.log('   - Tipo: Erro desconhecido');
                    console.log('   - Detalhes completos:', error);
                }
                
                throw error;
            }
        };
        
        // 4. Verificar usuários no Firestore (se possível)
        console.log('%c4. VERIFICAR USUÁRIOS NO FIRESTORE', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
        console.log('   (Requer que você esteja logado)');
        console.log('');
        
        // 5. Informações úteis
        console.log('%c5. INFORMAÇÕES ÚTEIS', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
        console.log('   - Ambiente atual:', currentEnvironment);
        console.log('   - Projeto Firebase:', app.options.projectId);
        console.log('   - Auth Domain:', app.options.authDomain);
        console.log('   - URL atual:', window.location.href);
        console.log('');
        
        // 6. Links úteis
        console.log('%c6. LINKS ÚTEIS', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
        if (currentEnvironment === 'staging') {
            console.log('   - Console Firebase Staging:');
            console.log('     https://console.firebase.google.com/project/controlqastaging');
            console.log('   - Usuários Staging:');
            console.log('     https://console.firebase.google.com/project/controlqastaging/authentication/users');
        } else {
            console.log('   - Console Firebase Produção:');
            console.log('     https://console.firebase.google.com/project/controlqa-b59fb');
            console.log('   - Usuários Produção:');
            console.log('     https://console.firebase.google.com/project/controlqa-b59fb/authentication/users');
        }
        console.log('');
        
        console.log('%c=== FIM DO DIAGNÓSTICO ===', 'font-size: 16px; font-weight: bold; color: #ef4444;');
        console.log('');
        console.log('💡 Para testar login, execute:');
        console.log('   testarLogin("seu-email@exemplo.com", "sua-senha")');
        
    } catch (error) {
        console.error('❌ Erro ao executar diagnóstico:', error);
        console.error('Detalhes:', error.message, error.stack);
    }
})();

