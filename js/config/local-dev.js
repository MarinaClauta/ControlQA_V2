/**
 * Configurações para desenvolvimento local
 * 
 * Este arquivo contém configurações específicas para desenvolvimento local,
 * incluindo auto-login e outras facilidades de desenvolvimento.
 */

/**
 * Detecta se está rodando em ambiente local
 * @returns {boolean} True se estiver em localhost
 */
export const isLocalhost = () => {
    const hostname = window.location.hostname;
    return hostname === 'localhost' || 
           hostname === '127.0.0.1' || 
           hostname === '0.0.0.0' ||
           hostname === '';
};

/**
 * Credenciais padrão para auto-login em desenvolvimento local
 * 
 * IMPORTANTE: Estas credenciais devem existir no Firebase Staging
 * Crie um usuário de teste no Firebase Console com estas credenciais
 */
export const LOCAL_DEV_CREDENTIALS = {
    email: 'dev@local.test',
    password: 'dev123456'
};

/**
 * Verifica se o auto-login está habilitado
 * @returns {boolean} True se auto-login estiver habilitado
 */
export const isAutoLoginEnabled = () => {
    // Auto-login só funciona em localhost
    if (!isLocalhost()) {
        return false;
    }
    
    // Verifica se foi desabilitado manualmente
    const disabled = localStorage.getItem('local_dev_auto_login_disabled', 'true');
    if (disabled === 'true') {
        return false;
    }
    
    // Por padrão, auto-login está habilitado em localhost
    return true;
};

/**
 * Habilita ou desabilita o auto-login
 * @param {boolean} enabled - True para habilitar, false para desabilitar
 */
export const setAutoLoginEnabled = (enabled) => {
    if (enabled) {
        localStorage.removeItem('local_dev_auto_login_disabled');
    } else {
        localStorage.setItem('local_dev_auto_login_disabled', 'true');
    }
};

/**
 * Tenta fazer login automático com credenciais de desenvolvimento
 * @param {Object} authService - Serviço de autenticação
 * @returns {Promise<User|null>} Usuário autenticado ou null se falhar
 */
export const tryAutoLogin = async (authService) => {
    if (!isAutoLoginEnabled()) {
        return null;
    }
    
    if (!authService || !authService.login) {
        console.warn('⚠️ [DEV] AuthService não disponível para auto-login');
        return null;
    }
    
    try {
        console.log('🔧 [DEV] Tentando auto-login com credenciais de desenvolvimento...');
        const user = await authService.login(
            LOCAL_DEV_CREDENTIALS.email,
            LOCAL_DEV_CREDENTIALS.password
        );
        console.log('✅ [DEV] Auto-login bem-sucedido!');
        return user;
    } catch (error) {
        console.warn('⚠️ [DEV] Auto-login falhou:', error.message);
        console.warn('💡 [DEV] Certifique-se de que o usuário existe no Firebase Staging:');
        console.warn(`   Email: ${LOCAL_DEV_CREDENTIALS.email}`);
        console.warn(`   Senha: ${LOCAL_DEV_CREDENTIALS.password}`);
        console.warn('💡 [DEV] Para desabilitar auto-login, execute:');
        console.warn('   localStorage.setItem("local_dev_auto_login_disabled", "true"); location.reload();');
        return null;
    }
};

