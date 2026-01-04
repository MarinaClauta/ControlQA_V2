import {
    auth,
    onAuthStateChanged,
    onIdTokenChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    fetchSignInMethodsForEmail,
    linkWithCredential,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    updateEmail,
    updatePassword,
    EmailAuthProvider,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    confirmPasswordReset,
    verifyPasswordResetCode
} from '../config/firebase.js';
import { USERS_COLLECTION } from '../config/constants.js';
import { validarEmail, validarSenha, validarConfirmacaoEmail, validarConfirmacaoSenha } from '../utils/validators.js';
import { mostrarModalAviso } from '../utils/notifications.js';
import { sanitizeError } from '../utils/helpers.js';

/**
 * Serviço para operações de autenticação e gerenciamento de usuários
 */
export class AuthService {
    constructor(appState, firestoreService) {
        this.appState = appState;
        this.firestoreService = firestoreService;
        this.keepAliveInterval = null;
        this.lastActivity = Date.now();
        this.authStateUnsubscribe = null;
        this.tokenUnsubscribe = null;
        this.tokenRefreshInProgress = false; // Flag para evitar múltiplas renovações simultâneas
        this.lastTokenRefresh = 0; // Timestamp da última renovação
        this.TOKEN_REFRESH_DEBOUNCE = 5000; // 5 segundos de debounce entre renovações
    }
    
    /**
     * Inicializa o serviço de autenticação
     * @param {Function} onUserChange - Callback chamado quando o usuário muda
     */
    async init(onUserChange) {
        // Verifica se há resultado de redirect pendente (após login com redirect)
        try {
            const redirectResult = await getRedirectResult(auth);
            if (redirectResult && redirectResult.user) {
                console.log('✅ Login com Google via redirect concluído com sucesso');
                this.appState.update({ currentUser: redirectResult.user });
                this.setupActivityTracker();
                try {
                    await this.ensureUserProfile(redirectResult.user);
                    await this.loadCurrentUserProfile();
                    if (onUserChange) onUserChange(redirectResult.user);
                } catch (profileError) {
                    console.warn('⚠️ Erro ao criar/atualizar perfil após redirect:', sanitizeError(profileError));
                    // Continua mesmo se o perfil falhar
                    if (onUserChange) onUserChange(redirectResult.user);
                }
            }
        } catch (redirectError) {
            // Não há redirect pendente ou erro ao processar - isso é normal
            if (redirectError.code !== 'auth/no-auth-event') {
                console.warn('Erro ao processar redirect result:', sanitizeError(redirectError));
            }
        }
        
        // Monitora mudanças no estado de autenticação
        this.authStateUnsubscribe = onAuthStateChanged(auth, async (user) => {
            this.appState.update({ currentUser: user });
            
            if (!user) {
                await this.handleLogout();
                if (onUserChange) onUserChange(null);
                return;
            }
            
            // Configura keep-alive quando usuário está autenticado
            this.setupActivityTracker();
            
            await this.ensureUserProfile(user);
            await this.loadCurrentUserProfile();
            
            if (onUserChange) onUserChange(user);
        });
        
        // Renovação automática de tokens
        // Não força renovação - o Firebase renova automaticamente quando necessário
        this.tokenUnsubscribe = onIdTokenChanged(auth, async (user) => {
            if (user) {
                try {
                    // Obtém token sem forçar renovação - o Firebase já renova quando necessário
                    // Isso evita múltiplas tentativas simultâneas que podem causar quota-exceeded
                    await user.getIdToken();
                } catch (e) {
                    // Trata erros de quota sem quebrar a operação
                    if (e.code === 'auth/quota-exceeded') {
                        console.warn('⚠️ Quota de renovação de token excedida. Usando token em cache se disponível.');
                        // Tenta obter token em cache sem forçar renovação
                        try {
                            await user.getIdToken(false);
                        } catch (cacheError) {
                            console.error('Erro ao obter token em cache:', sanitizeError(cacheError));
                        }
                    } else {
                        console.error('Erro ao obter token:', sanitizeError(e));
                    }
                }
            }
        }, (error) => {
            // Trata erros de quota no listener
            if (error.code === 'auth/quota-exceeded') {
                console.warn('⚠️ Quota de renovação de token excedida no listener. Continuando com token atual.');
            } else {
                console.error('Erro no monitoramento de token:', sanitizeError(error));
            }
        });
    }
    
    /**
     * Faz login com email e senha com retry automático
     * @param {string} email - Email do usuário
     * @param {string} password - Senha do usuário
     * @param {boolean} rememberMe - DEPRECATED: Não é mais usado. Sempre usa sessão.
     * @param {number} maxRetries - Número máximo de tentativas
     * @returns {Promise<User>} Usuário autenticado
     */
    async login(email, password, rememberMe = false, maxRetries = 3) {
        let lastError;
        
        // IMPORTANTE: Normaliza email e senha antes de tentar login
        // Remove espaços do email e valida formato
        const normalizedEmail = email ? email.trim() : '';
        const normalizedPassword = password || '';
        
        // Validações básicas
        if (!normalizedEmail) {
            const error = new Error('Email não pode estar vazio.');
            error.code = 'auth/invalid-email';
            throw this.handleAuthError(error);
        }
        
        if (!normalizedPassword) {
            const error = new Error('Senha não pode estar vazia.');
            error.code = 'auth/missing-password';
            throw this.handleAuthError(error);
        }
        
        // IMPORTANTE: Configura persistência ANTES de tentar fazer login
        // Sempre usa sessão (não persiste após fechar navegador)
        // Nota: O parâmetro rememberMe é mantido para compatibilidade, mas não é usado
        try {
            await setPersistence(auth, browserSessionPersistence);
        } catch (persistenceError) {
            // Sanitiza erro antes de logar para não expor dados sensíveis
            console.warn('Erro ao configurar persistência:', sanitizeError(persistenceError));
            // Continua mesmo se houver erro na persistência
        }
        
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                // Tenta fazer login com email e senha normalizados
                const userCredential = await signInWithEmailAndPassword(auth, normalizedEmail, normalizedPassword);
                
                // Se chegou aqui, login foi bem-sucedido
                return userCredential.user;
            } catch (error) {
                lastError = error;
                
                // Log detalhado do erro para diagnóstico (apenas em desenvolvimento)
                if (localStorage.getItem('controlqa_debug') === 'true') {
                    console.log('Erro de login capturado:', {
                        code: error.code,
                        message: error.message,
                        hasErrorProperty: !!error.error,
                        errorObject: error.error,
                        hasErrorsArray: !!error.errors,
                        errorsArray: error.errors
                    });
                }
                
                // Trata erros do Google Identity Platform (formato aninhado: {error: {code: 400, message: "INVALID_LOGIN_CREDENTIALS"}})
                if (error.error && error.error.code === 400 && error.error.message === 'INVALID_LOGIN_CREDENTIALS') {
                    // Cria um erro no formato esperado pelo handleAuthError
                    const formattedError = {
                        code: 400,
                        message: 'INVALID_LOGIN_CREDENTIALS',
                        error: error.error
                    };
                    throw this.handleAuthError(formattedError);
                }
                
                // Trata erros do Google Identity Platform (formato direto)
                if (error.code === 400 && error.message === 'INVALID_LOGIN_CREDENTIALS') {
                    throw this.handleAuthError(error);
                }
                
                // Trata formato alternativo onde o erro pode estar em error.errors[0]
                if (error.errors && Array.isArray(error.errors) && error.errors.length > 0) {
                    const firstError = error.errors[0];
                    if (firstError.message === 'INVALID_LOGIN_CREDENTIALS' || firstError.reason === 'invalid') {
                        const formattedError = {
                            code: 400,
                            message: 'INVALID_LOGIN_CREDENTIALS',
                            errors: error.errors
                        };
                        throw this.handleAuthError(formattedError);
                    }
                }
                
                // Não tenta novamente para erros de credenciais ou validação
                if (error.code === 'auth/user-not-found' ||
                    error.code === 'auth/wrong-password' ||
                    error.code === 'auth/invalid-email' ||
                    error.code === 'auth/invalid-credential' ||
                    error.code === 'auth/invalid-credentials' ||
                    error.code === 'auth/user-disabled' ||
                    error.code === 'auth/too-many-requests') {
                    throw this.handleAuthError(error);
                }
                
                // Para erros de rede, tenta novamente
                if (error.code === 'auth/network-request-failed' ||
                    error.code === 'auth/internal-error' ||
                    error.message?.includes('network') ||
                    error.message?.includes('timeout')) {
                    
                    if (attempt < maxRetries - 1) {
                        const delay = 1000 * Math.pow(2, attempt); // Backoff exponencial
                        // Log apenas em modo debug (comentado para produção)
                        // console.warn(`Tentativa de login ${attempt + 1}/${maxRetries} falhou. Tentando novamente em ${delay}ms...`);
                        await new Promise(resolve => setTimeout(resolve, delay));
                        continue;
                    }
                }
                
                // Se não for erro de rede ou se esgotou as tentativas, lança o erro
                throw this.handleAuthError(error);
            }
        }
        
        // Se chegou aqui, todas as tentativas falharam
        throw this.handleAuthError(lastError);
    }
    
    /**
     * Faz login com Google
     * Tenta primeiro com popup, se falhar tenta com redirect
     * @returns {Promise<User>} Usuário autenticado
     */
    async loginWithGoogle() {
        // Primeiro, verifica se há resultado de redirect pendente
        try {
            const redirectResult = await getRedirectResult(auth);
            if (redirectResult && redirectResult.user) {
                // Login via redirect foi bem-sucedido
                try {
                    await this.ensureUserProfile(redirectResult.user);
                } catch (profileError) {
                    console.warn('⚠️ Erro ao criar/atualizar perfil do usuário, mas login foi bem-sucedido:', sanitizeError(profileError));
                }
                return redirectResult.user;
            }
        } catch (redirectError) {
            console.warn('Nenhum resultado de redirect pendente ou erro ao processar:', sanitizeError(redirectError));
        }
        
        // Tenta login com popup primeiro
        try {
            const provider = new GoogleAuthProvider();
            // Adiciona escopos adicionais se necessário
            provider.addScope('email');
            provider.addScope('profile');
            
            // Configura custom parameters para melhor compatibilidade
            provider.setCustomParameters({
                prompt: 'select_account'
            });
            
            const userCredential = await signInWithPopup(auth, provider);
            
            // Garante que o perfil do usuário existe no Firestore
            // Se falhar, não impede o login (usuário já está autenticado)
            if (userCredential.user) {
                try {
                    await this.ensureUserProfile(userCredential.user);
                } catch (profileError) {
                    // Log do erro mas não falha o login
                    const sanitized = sanitizeError(profileError);
                    console.warn('⚠️ Erro ao criar/atualizar perfil do usuário, mas login foi bem-sucedido:', sanitized);
                    console.warn('Código do erro do perfil:', sanitized.code);
                    console.warn('O usuário pode precisar de permissões adicionais no Firestore.');
                    // Continua mesmo se o perfil não foi criado/atualizado
                    // O perfil será criado na próxima vez que o usuário fizer login
                }
            }
            
            return userCredential.user;
        } catch (popupError) {
            const sanitized = sanitizeError(popupError);
            console.error('Erro ao fazer login com Google (popup):', sanitized);
            console.error('Código do erro:', sanitized.code);
            console.error('Mensagem completa:', sanitized.message);
            
            // Se popup foi bloqueado ou falhou, tenta com redirect
            if (popupError.code === 'auth/popup-blocked' || 
                popupError.code === 'auth/popup-closed-by-user' ||
                popupError.code === 'auth/internal-error' ||
                popupError.code === 'auth/unauthorized-domain') {
                
                console.log('🔄 Tentando login com redirect como fallback...');
                
                try {
                    const provider = new GoogleAuthProvider();
                    provider.addScope('email');
                    provider.addScope('profile');
                    provider.setCustomParameters({
                        prompt: 'select_account'
                    });
                    
                    // Usa redirect como fallback
                    await signInWithRedirect(auth, provider);
                    // O redirect vai redirecionar a página, então não retorna aqui
                    // O resultado será processado na próxima vez que a página carregar
                    return null;
                } catch (redirectError) {
                    console.error('Erro ao fazer login com Google (redirect):', sanitizeError(redirectError));
                    // Se redirect também falhar, lança o erro original do popup
                    throw this.handleAuthError(popupError);
                }
            }
            
            // Log adicional para erros internos
            if (popupError.code === 'auth/internal-error' || !popupError.code) {
                console.error('⚠️ Erro interno do Firebase. Verifique:');
                console.error('1. Se o domínio está autorizado no Firebase Console');
                console.error('2. Se o Google Sign-In está habilitado no Firebase Authentication');
                console.error('3. Se o OAuth consent screen está configurado no Google Cloud Console');
                console.error('4. Se as regras do Firestore permitem escrita para usuários autenticados');
                console.error('5. Se o Content Security Policy permite apis.google.com e accounts.google.com');
                console.error('URL do projeto:', window.location.origin);
                console.error('Auth Domain configurado:', auth.app.options.authDomain);
                
                // Cria mensagem de erro mais específica
                const detailedError = new Error('Erro ao conectar com Google. Verifique se o domínio está autorizado no Firebase Console e se o Google Sign-In está habilitado.');
                detailedError.code = popupError.code || 'auth/internal-error';
                detailedError.originalError = popupError;
                throw detailedError;
            }
            
            // Trata erros específicos do Google Sign-In
            if (popupError.code === 'auth/popup-closed-by-user') {
                // Usuário fechou o popup - não é um erro crítico
                const userError = new Error('Login cancelado pelo usuário.');
                userError.code = 'auth/popup-closed-by-user';
                throw userError;
            }
            
            if (popupError.code === 'auth/unauthorized-domain') {
                const domainError = new Error('Domínio não autorizado para login com Google. Verifique as configurações no Firebase Console ou use email/senha para login.');
                domainError.code = 'auth/unauthorized-domain';
                throw domainError;
            }
            
            throw this.handleAuthError(popupError);
        }
    }
    
    /**
     * Cria uma nova conta - DESABILITADO
     * Apenas login permitido para usuários já cadastrados manualmente no Firebase
     * @param {string} email - Email do usuário
     * @param {string} password - Senha do usuário
     * @returns {Promise<User>} Usuário criado
     * @throws {Error} Sempre lança erro - criação de conta desabilitada
     */
    async signUp(email, password) {
        throw new Error('Criação de conta desabilitada. Apenas login permitido para usuários já cadastrados manualmente no Firebase.');
    }
    
    /**
     * Alias para signUp - DESABILITADO
     * @param {string} email - Email do usuário
     * @param {string} password - Senha do usuário
     * @returns {Promise<User>} Usuário criado
     * @throws {Error} Sempre lança erro - criação de conta desabilitada
     */
    async register(email, password) {
        return this.signUp(email, password);
    }
    
    /**
     * Faz logout
     */
    async logout() {
        try {
            // Chama handleLogout antes de fazer signOut para limpar estado
            await this.handleLogout();
            
            // Faz o signOut do Firebase Auth
            // O onAuthStateChanged vai detectar a mudança e mostrar a tela de login automaticamente
            await signOut(auth);
        } catch (error) {
            console.error('Erro ao fazer logout:', sanitizeError(error));
            throw error;
        }
    }
    
    /**
     * Garante que o perfil do usuário existe no Firestore com retry
     * @param {User} user - Usuário do Firebase Auth
     */
    async ensureUserProfile(user) {
        const maxRetries = 3;
        let lastError;
        
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                const userProfile = await this.firestoreService.get(USERS_COLLECTION, user.uid);
                
                if (!userProfile) {
                    // Normaliza email para lowercase para garantir consistência na busca
                    const normalizedEmail = user.email ? user.email.trim().toLowerCase() : '';
                    await this.firestoreService.set(USERS_COLLECTION, user.uid, {
                        uid: user.uid,
                        displayName: user.displayName || '',
                        email: normalizedEmail,
                        teamId: null,
                        roles: ['user']
                    });
                } else {
                    // Se o perfil já existe, atualiza o email para lowercase se necessário
                    if (userProfile.email && userProfile.email !== userProfile.email.toLowerCase()) {
                        const normalizedEmail = userProfile.email.trim().toLowerCase();
                        await this.firestoreService.update(USERS_COLLECTION, user.uid, {
                            email: normalizedEmail
                        });
                    }
                }
                
                // Se chegou aqui, operação foi bem-sucedida
                return;
            } catch (error) {
                lastError = error;
                
                // Não tenta novamente para erros de permissão
                if (error.code === 'PERMISSION_DENIED' || error.message?.includes('permission-denied')) {
                    console.error('Erro ao criar/atualizar perfil: Permissão negada');
                    throw error;
                }
                
                // Para erros de rede, tenta novamente
                if (error.code === 'UNAVAILABLE' ||
                    error.code === 'NETWORK_ERROR' ||
                    error.message?.includes('network') ||
                    error.message?.includes('timeout')) {
                    
                    if (attempt < maxRetries - 1) {
                        const delay = 1000 * Math.pow(2, attempt);
                        await new Promise(resolve => setTimeout(resolve, delay));
                        continue;
                    }
                }
                
                // Se não for erro de rede ou se esgotou as tentativas, lança o erro
                throw error;
            }
        }
        
        throw lastError;
    }
    
    /**
     * Carrega o perfil do usuário atual do Firestore com retry
     */
    async loadCurrentUserProfile() {
        const user = this.appState.currentUser;
        if (!user) {
            this.appState.update({ currentUserProfile: null });
            return;
        }
        
        const maxRetries = 3;
        let lastError;
        
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                const profile = await this.firestoreService.get(USERS_COLLECTION, user.uid);
                this.appState.update({ currentUserProfile: profile });
                return; // Sucesso
            } catch (error) {
                lastError = error;
                
                // Não tenta novamente para erros de permissão ou não encontrado
                if (error.code === 'PERMISSION_DENIED' || error.message?.includes('not found')) {
                    this.appState.update({ currentUserProfile: null });
                    return;
                }
                
                // Para erros de rede, tenta novamente
                if (error.code === 'UNAVAILABLE' ||
                    error.code === 'NETWORK_ERROR' ||
                    error.message?.includes('network') ||
                    error.message?.includes('timeout')) {
                    
                    if (attempt < maxRetries - 1) {
                        const delay = 1000 * Math.pow(2, attempt);
                        await new Promise(resolve => setTimeout(resolve, delay));
                        continue;
                    }
                }
                
                // Se não for erro de rede ou se esgotou as tentativas, define perfil como null
                this.appState.update({ currentUserProfile: null });
                return;
            }
        }
        
        this.appState.update({ currentUserProfile: null });
    }
    
    /**
     * Resolve um email para UID do usuário
     * @param {string} email - Email a ser resolvido
     * @returns {Promise<Object>} { uid, email, displayName }
     */
    async resolverEmailParaUid(email) {
        if (!email || !email.trim()) {
            throw new Error('Email não fornecido');
        }
        
        const normalizedEmail = email.trim().toLowerCase();
        
        // 1. Busca no Firestore com email normalizado
        const users = await this.firestoreService.getAll(USERS_COLLECTION, [
            { field: 'email', operator: '==', value: normalizedEmail }
        ]);
        
        if (users.length > 0) {
            const userData = users[0];
            return {
                uid: userData.uid || userData.id,
                email: userData.email,
                displayName: userData.displayName || ''
            };
        }
        
        // 2. Fallback: busca com email original (não normalizado) para migração
        const usersOriginal = await this.firestoreService.getAll(USERS_COLLECTION, [
            { field: 'email', operator: '==', value: email.trim() }
        ]);
        
        if (usersOriginal.length > 0) {
            const userData = usersOriginal[0];
            // Normaliza o email no Firestore
            const normalizedEmailValue = userData.email.trim().toLowerCase();
            await this.firestoreService.update(USERS_COLLECTION, userData.id, {
                email: normalizedEmailValue
            });
            
            return {
                uid: userData.uid || userData.id,
                email: normalizedEmailValue,
                displayName: userData.displayName || ''
            };
        }
        
        // 3. Verifica se o email existe no Firebase Auth (mas não no Firestore)
        try {
            const signInMethods = await fetchSignInMethodsForEmail(auth, normalizedEmail);
            if (signInMethods && signInMethods.length > 0) {
                throw new Error('Este email está cadastrado no sistema, mas o perfil ainda não foi criado. Peça para o usuário fazer login pelo menos uma vez para criar o perfil automaticamente.');
            }
        } catch (authError) {
            if (authError.message.includes('cadastrado no sistema')) {
                throw authError;
            }
        }
        
        // 4. Email não encontrado em lugar nenhum
        throw new Error('Usuário não encontrado com este email. Certifique-se de que o usuário já criou uma conta no sistema e fez login pelo menos uma vez.');
    }
    
    /**
     * Reautentica o usuário
     * @param {string} password - Senha atual
     */
    async reauthenticate(password) {
        const user = this.appState.currentUser;
        if (!user) {
            throw new Error('Usuário não autenticado');
        }
        
        if (!user.email) {
            throw new Error('Email do usuário não disponível');
        }
        
        const credential = EmailAuthProvider.credential(user.email, password);
        await reauthenticateWithCredential(user, credential);
    }
    
    /**
     * Altera o email do usuário
     * @param {string} novoEmail - Novo email
     * @param {string} confirmacaoEmail - Confirmação do novo email
     * @param {string} senhaAtual - Senha atual
     */
    async alterarEmail(novoEmail, confirmacaoEmail, senhaAtual) {
        const user = this.appState.currentUser;
        
        // Validação de segurança: usuários Google precisam de senha para alterar email
        // (mesmo que a senha seja gerenciada pelo Google, ainda precisamos reautenticar)
        if (this.isGoogleUser(user)) {
            // Para usuários Google, não podemos usar senha para reautenticação
            // O Firebase requer reautenticação com o provider original
            throw new Error('Para alterar o email de uma conta Google, você precisa fazer login novamente com sua conta Google.');
        }
        
        if (!validarEmail(novoEmail)) {
            throw new Error('O novo email não é válido');
        }
        
        if (!validarConfirmacaoEmail(novoEmail, confirmacaoEmail)) {
            throw new Error('Os emails não coincidem');
        }
        
        if (!senhaAtual || !senhaAtual.trim()) {
            throw new Error('A senha atual é obrigatória');
        }
        
        // Reautenticação
        await this.reauthenticate(senhaAtual);
        
        // Atualizar email
        const normalizedEmail = novoEmail.trim().toLowerCase();
        await updateEmail(this.appState.currentUser, normalizedEmail);
        
        // Atualizar perfil no Firestore
        if (this.appState.currentUserProfile) {
            await this.firestoreService.update(USERS_COLLECTION, this.appState.currentUser.uid, {
                email: normalizedEmail
            });
            await this.loadCurrentUserProfile();
        }
    }
    
    /**
     * Alias para alterarEmail (compatibilidade)
     * @param {string} novoEmail - Novo email
     * @param {string} confirmacaoEmail - Confirmação do novo email
     * @param {string} senhaAtual - Senha atual
     */
    async updateEmail(novoEmail, confirmacaoEmail, senhaAtual) {
        return await this.alterarEmail(novoEmail, confirmacaoEmail, senhaAtual);
    }
    
    /**
     * Verifica se o usuário fez login com Google
     * @param {User} user - Usuário do Firebase Auth
     * @returns {boolean} true se o usuário fez login com Google, false caso contrário
     */
    isGoogleUser(user) {
        if (!user || !user.providerData) {
            return false;
        }
        
        // Verifica se há algum provider Google nos providerData
        return user.providerData.some(provider => provider.providerId === 'google.com');
    }
    
    /**
     * Altera a senha do usuário
     * @param {string} novaSenha - Nova senha
     * @param {string} confirmacaoSenha - Confirmação da nova senha
     * @param {string} senhaAtual - Senha atual
     */
    async alterarSenha(novaSenha, confirmacaoSenha, senhaAtual) {
        const user = this.appState.currentUser;
        
        // Validação de segurança: usuários Google não podem alterar senha
        if (this.isGoogleUser(user)) {
            throw new Error('Usuários que fizeram login com Google não podem alterar a senha. A senha é gerenciada pela sua conta Google.');
        }
        
        if (!validarSenha(novaSenha)) {
            throw new Error('A nova senha deve ter pelo menos 6 caracteres');
        }
        
        if (!validarConfirmacaoSenha(novaSenha, confirmacaoSenha)) {
            throw new Error('As senhas não coincidem');
        }
        
        if (!senhaAtual || !senhaAtual.trim()) {
            throw new Error('A senha atual é obrigatória');
        }
        
        // Reautenticação
        await this.reauthenticate(senhaAtual);
        
        // Atualizar senha
        await updatePassword(this.appState.currentUser, novaSenha);
    }
    
    /**
     * Alias para alterarSenha (compatibilidade)
     * @param {string} novaSenha - Nova senha
     * @param {string} confirmacaoSenha - Confirmação da nova senha
     * @param {string} senhaAtual - Senha atual
     */
    async updatePassword(novaSenha, confirmacaoSenha, senhaAtual) {
        return await this.alterarSenha(novaSenha, confirmacaoSenha, senhaAtual);
    }
    
    /**
     * Envia email de reset de senha
     * @param {string} email - Email do usuário
     */
    async sendPasswordReset(email) {
        if (!validarEmail(email)) {
            throw new Error('Email inválido');
        }
        
        await sendPasswordResetEmail(auth, email);
    }
    
    /**
     * Confirma reset de senha
     * @param {string} code - Código de reset
     * @param {string} newPassword - Nova senha
     */
    async confirmPasswordReset(code, newPassword) {
        await confirmPasswordReset(auth, code, newPassword);
    }
    
    /**
     * Verifica código de reset de senha
     * @param {string} code - Código de reset
     * @returns {Promise<string>} Email associado ao código
     */
    async verifyPasswordResetCode(code) {
        return await verifyPasswordResetCode(auth, code);
    }
    
    /**
     * Configura rastreamento de atividade para keep-alive e logout automático
     */
    setupActivityTracker() {
        // Rastreia atividade do usuário
        ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'].forEach(event => {
            document.addEventListener(event, () => {
                this.lastActivity = Date.now();
            }, { passive: true });
        });
        
        // Limpa intervalo anterior se existir
        if (this.keepAliveInterval) {
            clearInterval(this.keepAliveInterval);
        }
        
        // Verifica atividade a cada 1 minuto
        this.keepAliveInterval = setInterval(async () => {
            if (!this.appState.currentUser) return;
            
            const inactivityTime = Date.now() - this.lastActivity;
            const INACTIVITY_THRESHOLD = 20 * 60 * 1000; // 20 minutos
            const KEEP_ALIVE_THRESHOLD = 30 * 60 * 1000; // 30 minutos
            
            // Logout automático após 20 minutos de inatividade
            if (inactivityTime >= INACTIVITY_THRESHOLD) {
                console.log('Logout automático por inatividade (20 minutos)');
                try {
                    await this.logout();
                    mostrarModalAviso('Sua sessão foi encerrada automaticamente por inatividade. Por favor, faça login novamente.', 'Sessão encerrada');
                } catch (e) {
                    console.error('Erro ao fazer logout automático:', e);
                }
                return;
            }
            
            // Keep-alive se ainda estiver ativo
            // Só renova token se necessário (não força renovação)
            if (inactivityTime < KEEP_ALIVE_THRESHOLD) {
                try {
                    // Verifica se já houve renovação recente para evitar múltiplas chamadas
                    const timeSinceLastRefresh = Date.now() - this.lastTokenRefresh;
                    if (timeSinceLastRefresh < this.TOKEN_REFRESH_DEBOUNCE) {
                        return; // Evita renovação muito frequente
                    }
                    
                    // Não força renovação - o Firebase renova automaticamente quando necessário
                    // Isso evita erros de quota-exceeded
                    if (!this.tokenRefreshInProgress) {
                        this.tokenRefreshInProgress = true;
                        try {
                            await this.appState.currentUser.getIdToken();
                            this.lastTokenRefresh = Date.now();
                        } catch (e) {
                            // Trata erros de quota sem quebrar a sessão
                            if (e.code === 'auth/quota-exceeded') {
                                console.warn('⚠️ Quota de renovação excedida no keep-alive. Usando token em cache.');
                                // Tenta obter token em cache
                                try {
                                    await this.appState.currentUser.getIdToken(false);
                                } catch (cacheError) {
                                    // Ignora erro de cache - token pode ainda ser válido
                                }
                            } else {
                                console.error('Erro no keep-alive:', e);
                            }
                        } finally {
                            this.tokenRefreshInProgress = false;
                        }
                    }
                } catch (e) {
                    console.error('Erro no keep-alive:', e);
                }
            }
        }, 1 * 60 * 1000); // Verifica a cada 1 minuto
    }
    
    /**
     * Trata logout
     */
    async handleLogout() {
        // Limpa intervalo de keep-alive
        if (this.keepAliveInterval) {
            clearInterval(this.keepAliveInterval);
            this.keepAliveInterval = null;
        }
        
        // Limpa campos do formulário de login
        const loginEmail = document.getElementById('login-email');
        const loginPassword = document.getElementById('login-password');
        const loginRemember = document.getElementById('login-remember');
        if (loginEmail) loginEmail.value = '';
        if (loginPassword) loginPassword.value = '';
        if (loginRemember) loginRemember.checked = false;
        
        // Limpa estado
        this.appState.clear();
        
        // Oculta sidebar e mostra tela de login imediatamente
        const sidebar = document.getElementById('sidebar-navigation');
        const loginView = document.getElementById('view-login');
        const appView = document.getElementById('view-app');
        
        if (sidebar) sidebar.classList.add('hidden');
        if (appView) appView.classList.add('hidden');
        if (loginView) {
            loginView.classList.remove('hidden');
            loginView.style.display = 'flex';
        }
    }
    
    /**
     * Trata erros de autenticação e retorna mensagens amigáveis
     * @param {Error} error - Erro do Firebase
     * @returns {Error} Erro com mensagem amigável
     */
    handleAuthError(error) {
        // Trata erros do Google Identity Platform (formato diferente)
        if (error.error && error.error.code === 400 && error.error.message === 'INVALID_LOGIN_CREDENTIALS') {
            const newError = new Error('Email ou senha incorretos. Verifique se está usando o ambiente correto (staging ou produção) e se o usuário existe no projeto Firebase correto.');
            newError.code = 'auth/invalid-credential';
            return newError;
        }
        
        // Trata erros do Google Identity Platform (formato alternativo)
        if (error.code === 400 && error.message === 'INVALID_LOGIN_CREDENTIALS') {
            const newError = new Error('Email ou senha incorretos. Verifique se está usando o ambiente correto (staging ou produção) e se o usuário existe no projeto Firebase correto.');
            newError.code = 'auth/invalid-credential';
            return newError;
        }
        
        // Extrai o código do erro (pode estar em error.code ou error.code)
        const errorCode = error.code || (error.message && error.message.match(/auth\/[a-z-]+/)?.[0]);
        const errorMessages = {
            'auth/user-not-found': 'Usuário não encontrado. Verifique o email e se está usando o ambiente correto (staging ou produção).',
            'auth/wrong-password': 'Senha incorreta.',
            'auth/invalid-email': 'Email inválido.',
            'auth/invalid-credential': 'Email ou senha incorretos. Verifique se está usando o ambiente correto (staging ou produção) e se o usuário existe no projeto Firebase correto.',
            'auth/invalid-credentials': 'Email ou senha incorretos. Verifique se está usando o ambiente correto (staging ou produção) e se o usuário existe no projeto Firebase correto.',
            'auth/user-disabled': 'Esta conta foi desabilitada.',
            'auth/email-already-in-use': 'Este email já está em uso.',
            'auth/weak-password': 'Senha muito fraca. Use pelo menos 6 caracteres.',
            'auth/operation-not-allowed': 'Operação não permitida.',
            'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde.',
            'auth/network-request-failed': 'Erro de conexão. Verifique sua internet.',
            'auth/popup-closed-by-user': 'Login cancelado pelo usuário.',
            'auth/popup-blocked': 'Popup bloqueado. Permita popups para este site.',
            'auth/unauthorized-domain': 'Domínio não autorizado para login com Google. Use email/senha para login.',
            'auth/internal-error': 'Erro interno. Tente novamente.',
            'auth/invalid-api-key': 'Chave de API inválida. Contate o suporte.',
            'auth/app-not-authorized': 'Aplicativo não autorizado. Contate o suporte.',
            'auth/account-exists-with-different-credential': 'Uma conta já existe com o mesmo email mas com credenciais diferentes.',
            'auth/credential-already-in-use': 'Esta credencial já está associada a outra conta.',
            'auth/quota-exceeded': 'Limite de requisições de autenticação excedido. O sistema continuará usando o token atual. Se o problema persistir, aguarde alguns minutos ou faça login novamente.'
        };
        
        const message = errorMessages[errorCode] || error.message || 'Erro ao autenticar. Tente novamente.';
        const newError = new Error(message);
        
        // Preserva o código original do erro para permitir verificação no código que captura o erro
        if (errorCode) {
            newError.code = errorCode;
        }
        
        // Preserva outras propriedades importantes do erro original
        if (error.stack) {
            newError.stack = error.stack;
        }
        
        return newError;
    }
    
    /**
     * Limpa recursos do serviço
     */
    cleanup() {
        if (this.authStateUnsubscribe) {
            this.authStateUnsubscribe();
            this.authStateUnsubscribe = null;
        }
        
        if (this.tokenUnsubscribe) {
            this.tokenUnsubscribe();
            this.tokenUnsubscribe = null;
        }
        
        if (this.keepAliveInterval) {
            clearInterval(this.keepAliveInterval);
            this.keepAliveInterval = null;
        }
    }
}

// Exporta uma instância singleton (será inicializada no main.js)
export let authService = null;

/**
 * Inicializa o serviço de autenticação
 * @param {AppState} appState - Instância do AppState
 * @param {FirestoreService} firestoreService - Instância do FirestoreService
 * @param {Function} onUserChange - Callback chamado quando o usuário muda
 */
export async function initAuthService(appStateInstance, firestoreServiceInstance, onUserChange) {
    authService = new AuthService(appStateInstance, firestoreServiceInstance);
    await authService.init(onUserChange);
    return authService;
} 
