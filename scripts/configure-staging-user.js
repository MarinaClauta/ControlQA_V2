/**
 * Script para configurar/verificar usuário no Firebase Authentication de staging
 * 
 * Uso: node scripts/configure-staging-user.js <email> <senha>
 * Exemplo: node scripts/configure-staging-user.js dev@local.test dev123456
 */

const API_KEY = 'AIzaSyBZjqeEhjdNYjJzTSb5l-Bv-ard4-u-2Ws';
const PROJECT_ID = 'controlqastaging';

const email = process.argv[2] || 'dev@local.test';
const senha = process.argv[3] || 'dev123456';

console.log('🔧 Configurando usuário no Firebase Authentication (Staging)...');
console.log(`📧 Email: ${email}`);
console.log(`🔑 Senha: ${senha}`);
console.log('');

// Primeiro, tenta fazer login para verificar se a senha está correta
const signInUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`;

const signInData = {
    email: email,
    password: senha,
    returnSecureToken: true
};

console.log('🔍 Verificando se o usuário existe e a senha está correta...');
console.log('');

fetch(signInUrl, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(signInData)
})
.then(response => response.json())
.then(data => {
    if (data.error) {
        if (data.error.message === 'EMAIL_NOT_FOUND') {
            console.log('📝 Usuário não encontrado. Criando novo usuário...');
            console.log('');
            
            // Criar novo usuário
            const createUserUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`;
            return fetch(createUserUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(signInData)
            });
        } else if (data.error.message === 'INVALID_PASSWORD' || data.error.message === 'INVALID_LOGIN_CREDENTIALS') {
            console.log('⚠️  Usuário existe, mas a senha está incorreta!');
            console.log('');
            console.log('💡 Para resetar a senha:');
            console.log('');
            console.log('Opção 1: Via Firebase Console (Recomendado)');
            console.log(`   1. Acesse: https://console.firebase.google.com/project/${PROJECT_ID}/authentication/users`);
            console.log(`   2. Encontre o usuário ${email}`);
            console.log('   3. Clique nos três pontos (...) → Reset password');
            console.log('   4. Ou delete o usuário e recrie com:');
            console.log(`      node scripts/create-staging-user.js ${email} ${senha}`);
            console.log('');
            console.log('Opção 2: Via aplicação');
            console.log('   1. Acesse a aplicação em staging');
            console.log('   2. Use a opção "Esqueci minha senha"');
            console.log('');
            process.exit(1);
        } else {
            throw new Error(data.error.message);
        }
    } else {
        // Login bem-sucedido
        console.log('✅ Usuário configurado corretamente!');
        console.log(`   UID: ${data.localId}`);
        console.log(`   Email: ${data.email}`);
        console.log(`   Email verificado: ${data.emailVerified || false}`);
        console.log('');
        console.log('🎉 Login funcionando com:');
        console.log(`   Email: ${email}`);
        console.log(`   Senha: ${senha}`);
        console.log('');
        console.log('🔗 Firebase Console:');
        console.log(`   https://console.firebase.google.com/project/${PROJECT_ID}/authentication/users`);
        process.exit(0);
    }
})
.then(response => {
    if (response) {
        return response.json();
    }
})
.then(data => {
    if (data && !data.error) {
        console.log('✅ Usuário criado com sucesso!');
        console.log(`   UID: ${data.localId}`);
        console.log(`   Email: ${data.email}`);
        console.log('');
        console.log('🎉 Agora você pode fazer login com:');
        console.log(`   Email: ${email}`);
        console.log(`   Senha: ${senha}`);
        console.log('');
        console.log('🔗 Firebase Console:');
        console.log(`   https://console.firebase.google.com/project/${PROJECT_ID}/authentication/users`);
        process.exit(0);
    } else if (data && data.error) {
        if (data.error.message === 'EMAIL_EXISTS') {
            console.log('⚠️  Usuário já existe!');
            console.log('   Tentando verificar senha...');
            console.log('');
            // Tenta fazer login novamente
            return fetch(signInUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(signInData)
            }).then(r => r.json());
        } else {
            throw new Error(data.error.message);
        }
    }
})
.catch(error => {
    console.error('❌ Erro:');
    console.error(`   ${error.message}`);
    console.error('');
    console.error('💡 Certifique-se de que:');
    console.error('   - O Node.js tem acesso à internet');
    console.error('   - A API key está correta');
    console.error('   - O projeto Firebase está configurado corretamente');
    process.exit(1);
});

