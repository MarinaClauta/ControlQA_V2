/**
 * Script para criar usuário no Firebase Authentication de staging
 * Usa a API REST do Firebase Identity Toolkit
 * 
 * Uso: node scripts/create-staging-user.js <email> <senha>
 * Exemplo: node scripts/create-staging-user.js dev@local.test dev123456
 */

const API_KEY = 'AIzaSyBZjqeEhjdNYjJzTSb5l-Bv-ard4-u-2Ws';
const PROJECT_ID = 'controlqastaging';

const email = process.argv[2] || 'dev@local.test';
const senha = process.argv[3] || 'dev123456';

console.log('🔧 Criando usuário no Firebase Authentication (Staging)...');
console.log(`📧 Email: ${email}`);
console.log(`🔑 Senha: ${senha}`);
console.log('');

// Primeiro, criar o usuário usando a API REST
const createUserUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`;

const createUserData = {
    email: email,
    password: senha,
    returnSecureToken: true
};

fetch(createUserUrl, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(createUserData)
})
.then(response => response.json())
.then(data => {
    if (data.error) {
        if (data.error.message === 'EMAIL_EXISTS') {
            console.log('⚠️  Usuário já existe!');
            console.log('   O email já está cadastrado no Firebase Authentication.');
            console.log('');
            console.log('💡 Você pode:');
            console.log('   1. Usar a senha atual para fazer login');
            console.log('   2. Ou resetar a senha no Firebase Console');
            console.log('   3. Ou deletar o usuário e criar novamente');
            console.log('');
            console.log('🔗 Firebase Console:');
            console.log(`   https://console.firebase.google.com/project/${PROJECT_ID}/authentication/users`);
            process.exit(1);
        } else {
            console.error('❌ Erro ao criar usuário:');
            console.error(`   Código: ${data.error.message}`);
            console.error(`   Mensagem: ${data.error.message}`);
            process.exit(1);
        }
    } else {
        console.log('✅ Usuário criado com sucesso!');
        console.log(`   UID: ${data.localId}`);
        console.log(`   Email: ${data.email}`);
        console.log(`   Email verificado: ${data.emailVerified || false}`);
        console.log('');
        console.log('🎉 Agora você pode fazer login com:');
        console.log(`   Email: ${email}`);
        console.log(`   Senha: ${senha}`);
        console.log('');
        console.log('🔗 Firebase Console:');
        console.log(`   https://console.firebase.google.com/project/${PROJECT_ID}/authentication/users`);
        process.exit(0);
    }
})
.catch(error => {
    console.error('❌ Erro ao fazer requisição:');
    console.error(`   ${error.message}`);
    console.error('');
    console.error('💡 Dica: Certifique-se de que o Node.js tem acesso à internet');
    process.exit(1);
});
