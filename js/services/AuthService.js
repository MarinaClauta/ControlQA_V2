import {
    auth,
    db,
    onAuthStateChanged,
    onIdTokenChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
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
import { doc, getDoc, setDoc, updateDoc, query, collection, where, getDocs } from '../config/firebase.js';
import { validarEmail, validarSenha, validarConfirmacaoEmail, validarConfirmacaoSenha } from '../utils/validators.js';
import { enableNetwork } from '../config/firebase.js';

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
    }
    
    /**
     * Inicializa o serviço de autenticação
     * @param {Function} onUserChange - Callback chamado quando o usuário muda
     */
    init(onUserChange) {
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
        this.tokenUnsubscribe = onIdTokenChanged(auth, async (user) => {
            if (user) {
                try {
                    await user.getIdToken(true); // Força renovação
                } catch (e) {
                    console.error('Erro ao renovar token:', e);
                }
            }
        }, (error) => {
            console.error('Erro no monitoramento de token:', error);
        });
    }
    
    /**
     * Faz login com email e senha com retry automático
     * @param {string} email - Email do usuário
     * @param {string} password - Senha do usuário
     * @param {boolean} rememberMe - Se true, usa persistência local
     * @param {number} maxRetries - Número máximo de tentativas
     * @returns {Promise<User>} Usuário autenticado
     */
    async login(email, password, rememberMe = false, maxRetries = 3) {
        let lastError;
        
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                // Configura persistência
                const persistence = rememberMe ? browserLocalPersistence : browserSessionPersistence;
                await setPersistence(auth, persistence);
                
                // Tenta fazer login
                const userCredential = await signInWithEmailAndPassword(auth, email, password);
                
                // Se chegou aqui, login foi bem-sucedido
                return userCredential.user;
            } catch (error) {
                lastError = error;
                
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
     * @returns {Promise<User>} Usuário autenticado
     */
    async loginWithGoogle() {
        try {
            const provider = new GoogleAuthProvider();
            const userCredential = await signInWithPopup(auth, provider);
            return userCredential.user;
        } catch (error) {
            console.error('Erro ao fazer login com Google:', error);
            throw this.handleAuthError(error);
        }
    }
    
    /**
     * Cria uma nova conta
     * @param {string} email - Email do usuário
     * @param {string} password - Senha do usuário
     * @returns {Promise<User>} Usuário criado
     */
    async signUp(email, password) {
        try {
            if (!validarEmail(email)) {
                throw new Error('Email inválido');
            }
            if (!validarSenha(password)) {
                throw new Error('Senha deve ter pelo menos 6 caracteres');
            }
            
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            return userCredential.user;
        } catch (error) {
            console.error('Erro ao criar conta:', error);
            throw this.handleAuthError(error);
        }
    }
    
    /**
     * Faz logout
     */
    async logout() {
        try {
            await signOut(auth);
        } catch (error) {
            console.error('Erro ao fazer logout:', error);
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
                const ref = doc(db, USERS_COLLECTION, user.uid);
                const snap = await getDoc(ref);
                
                if (!snap.exists()) {
                    // Normaliza email para lowercase para garantir consistência na busca
                    const normalizedEmail = user.email ? user.email.trim().toLowerCase() : '';
                    await setDoc(ref, {
                        uid: user.uid,
                        displayName: user.displayName || '',
                        email: normalizedEmail,
                        teamId: null,
                        roles: ['user']
                    });
                } else {
                    // Se o perfil já existe, atualiza o email para lowercase se necessário
                    const currentData = snap.data();
                    if (currentData.email && currentData.email !== currentData.email.toLowerCase()) {
                        const normalizedEmail = currentData.email.trim().toLowerCase();
                        await updateDoc(ref, {
                            email: normalizedEmail
                        });
                    }
                }
                
                // Se chegou aqui, operação foi bem-sucedida
                return;
            } catch (error) {
                lastError = error;
                
                // Não tenta novamente para erros de permissão
                if (error.code === 'permission-denied') {
                    console.error('Erro ao criar/atualizar perfil: Permissão negada');
                    throw error;
                }
                
                // Para erros de rede, tenta novamente
                if (error.code === 'unavailable' ||
                    error.code === 'deadline-exceeded' ||
                    error.message?.includes('network') ||
                    error.message?.includes('timeout')) {
                    
                    if (attempt < maxRetries - 1) {
                        const delay = 1000 * Math.pow(2, attempt);
                        // Log apenas em modo debug (comentado para produção)
                        // console.warn(`Tentativa de criar perfil ${attempt + 1}/${maxRetries} falhou. Tentando novamente em ${delay}ms...`);
                        await new Promise(resolve => setTimeout(resolve, delay));
                        continue;
                    }
                }
                
                // Se não for erro de rede ou se esgotou as tentativas, lança o erro
                throw error;
            }
        }
        
        // Se chegou aqui, todas as tentativas falharam
        // Log apenas em modo debug (comentado para produção)
        // console.error('Erro ao criar/atualizar perfil após múltiplas tentativas:', lastError);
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
                const ref = doc(db, USERS_COLLECTION, user.uid);
                const snap = await getDoc(ref);
                const profile = snap.exists() ? snap.data() : null;
                this.appState.update({ currentUserProfile: profile });
                return; // Sucesso
            } catch (error) {
                lastError = error;
                
                // Não tenta novamente para erros de permissão ou não encontrado
                if (error.code === 'permission-denied' || error.code === 'not-found') {
                    this.appState.update({ currentUserProfile: null });
                    return;
                }
                
                // Para erros de rede, tenta novamente
                if (error.code === 'unavailable' ||
                    error.code === 'deadline-exceeded' ||
                    error.message?.includes('network') ||
                    error.message?.includes('timeout')) {
                    
                    if (attempt < maxRetries - 1) {
                        const delay = 1000 * Math.pow(2, attempt);
                        // Log apenas em modo debug (comentado para produção)
                        // console.warn(`Tentativa de carregar perfil ${attempt + 1}/${maxRetries} falhou. Tentando novamente em ${delay}ms...`);
                        await new Promise(resolve => setTimeout(resolve, delay));
                        continue;
                    }
                }
                
                // Se não for erro de rede ou se esgotou as tentativas, define perfil como null
                // Log apenas em modo debug (comentado para produção)
                // console.warn('Não foi possível carregar perfil do usuário:', error);
                this.appState.update({ currentUserProfile: null });
                return;
            }
        }
        
        // Se chegou aqui, todas as tentativas falharam
        // Log apenas em modo debug (comentado para produção)
        // console.warn('Erro ao carregar perfil após múltiplas tentativas:', lastError);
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
        // Busca usuário com email normalizado
        
        // 1. Busca no Firestore com email normalizado
        let q = query(collection(db, USERS_COLLECTION), where('email', '==', normalizedEmail));
        let snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            const userDoc = snapshot.docs[0];
            const userData = userDoc.data();
            // Usuário encontrado no Firestore
            return {
                uid: userData.uid || userDoc.id,
                email: userData.email,
                displayName: userData.displayName || ''
            };
        }
        
        // 2. Fallback: busca com email original (não normalizado) para migração
        // Não encontrado com email normalizado, tentando email original
        q = query(collection(db, USERS_COLLECTION), where('email', '==', email.trim()));
        snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            const userDoc = snapshot.docs[0];
            const userData = userDoc.data();
            // Usuário encontrado com email original, normalizando
            
            // Normaliza o email no Firestore
            const normalizedEmailValue = userData.email.trim().toLowerCase();
            await updateDoc(doc(db, USERS_COLLECTION, userDoc.id), {
                email: normalizedEmailValue
            });
            
            return {
                uid: userData.uid || userDoc.id,
                email: normalizedEmailValue,
                displayName: userData.displayName || ''
            };
        }
        
        // 3. Verifica se o email existe no Firebase Auth (mas não no Firestore)
        // Não encontrado no Firestore, verificando Firebase Auth
        try {
            const signInMethods = await fetchSignInMethodsForEmail(auth, normalizedEmail);
            if (signInMethods && signInMethods.length > 0) {
                // Email existe no Auth mas não no Firestore
                // Email encontrado no Firebase Auth mas não no Firestore
                throw new Error('Este email está cadastrado no sistema, mas o perfil ainda não foi criado. Peça para o usuário fazer login pelo menos uma vez para criar o perfil automaticamente.');
            }
        } catch (authError) {
            // Se o erro já é nossa mensagem customizada, re-lança
            if (authError.message.includes('cadastrado no sistema')) {
                throw authError;
            }
            // Se for outro erro do Auth, continua para o erro final
            // Erro ao verificar Firebase Auth (não crítico)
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
                    alert('Sua sessão foi encerrada automaticamente por inatividade. Por favor, faça login novamente.');
                } catch (e) {
                    console.error('Erro ao fazer logout automático:', e);
                }
                return;
            }
            
            // Keep-alive se ainda estiver ativo
            if (inactivityTime < KEEP_ALIVE_THRESHOLD) {
                try {
                    await this.appState.currentUser.getIdToken(true);
                    await enableNetwork(db);
                } catch (e) {
                    console.error('Erro no keep-alive:', e);
                    try {
                        await enableNetwork(db);
                    } catch (reconnectError) {
                        console.error('Erro ao reconectar:', reconnectError);
                    }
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
    }
    
    /**
     * Trata erros de autenticação e retorna mensagens amigáveis
     * @param {Error} error - Erro do Firebase
     * @returns {Error} Erro com mensagem amigável
     */
    handleAuthError(error) {
        const errorCode = error.code;
        const errorMessages = {
            'auth/user-not-found': 'Usuário não encontrado. Verifique o email.',
            'auth/wrong-password': 'Senha incorreta.',
            'auth/invalid-email': 'Email inválido.',
            'auth/invalid-credential': 'Email ou senha incorretos.',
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
            'auth/app-not-authorized': 'Aplicativo não autorizado. Contate o suporte.'
        };
        
        const message = errorMessages[errorCode] || error.message || 'Erro ao autenticar. Tente novamente.';
        return new Error(message);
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
export function initAuthService(appStateInstance, firestoreServiceInstance, onUserChange) {
    authService = new AuthService(appStateInstance, firestoreServiceInstance);
    authService.init(onUserChange);
    return authService;
} 
