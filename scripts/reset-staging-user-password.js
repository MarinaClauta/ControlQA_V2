/**
 * Script para resetar senha de usuário no Firebase Authentication de staging
 * Usa a API REST do Firebase Identity Toolkit
 * 
 * Uso: node scripts/reset-staging-user-password.js <email> <novaSenha>
 * Exemplo: node scripts/reset-staging-user-password.js dev@local.test dev123456
 * 
 * NOTA: Este script requer que você esteja autenticado ou tenha um token de acesso.
 * A forma mais simples é usar o Firebase Console ou o script HTML.
 */

console.log('⚠️  Para resetar a senha de um usuário existente, use uma das opções:');
console.log('');
console.log('Opção 1: Via Firebase Console (Recomendado)');
console.log('   1. Acesse: https://console.firebase.google.com/project/controlqastaging/authentication/users');
console.log('   2. Encontre o usuário dev@local.test');
console.log('   3. Clique nos três pontos (...) → Reset password');
console.log('   4. Envie o email de reset');
console.log('');
console.log('Opção 2: Via Script HTML');
console.log('   1. Abra o arquivo: scripts/create-staging-user.html');
console.log('   2. Use a opção "Esqueci minha senha" na aplicação');
console.log('');
console.log('Opção 3: Deletar e Recriar');
console.log('   1. Delete o usuário no Firebase Console');
console.log('   2. Execute: node scripts/create-staging-user.js dev@local.test dev123456');
console.log('');

