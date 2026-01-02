// =================================================================
// MÓDULO: LOGIN
// =================================================================

/**
 * Configura os event listeners do formulário de login
 * @param {Object} dependencies - Dependências injetadas
 * @param {Object} dependencies.authService - Serviço de autenticação
 * @param {Function} dependencies.mostrarView - Função para mostrar views
 * @param {Function} dependencies.mostrarModalErro - Função para mostrar erros
 * @param {Function} dependencies.validarEmail - Função de validação de email
 */
export const setupLoginListeners = (dependencies) => {
    const {
        authService,
        mostrarView,
        mostrarModalErro,
        validarEmail
    } = dependencies;

    const formLogin = document.getElementById('form-login');
    if (!formLogin) return;

    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email')?.value.trim();
        const password = document.getElementById('login-password')?.value;
        const errorDiv = document.getElementById('login-error');
        const successDiv = document.getElementById('login-success');

        // Validação
        if (!email || !password) {
            if (errorDiv) {
                errorDiv.textContent = 'Por favor, preencha todos os campos.';
                errorDiv.classList.remove('hidden');
            }
            return;
        }

        if (!validarEmail(email)) {
            if (errorDiv) {
                errorDiv.textContent = 'Email inválido.';
                errorDiv.classList.remove('hidden');
            }
            return;
        }

        // Limpa mensagens anteriores
        if (errorDiv) errorDiv.classList.add('hidden');
        if (successDiv) successDiv.classList.add('hidden');

        try {
            // Usa authService se disponível
            // Sempre usa sessão (não persiste após fechar navegador)
            if (authService && authService.login) {
                await authService.login(email, password, false);
            } else {
                // Fallback legado (não deveria acontecer, mas mantido para compatibilidade)
                const { signInWithEmailAndPassword, setPersistence, browserSessionPersistence } = await import('../../config/firebase.js');
                const { auth } = await import('../../config/firebase.js');
                await setPersistence(auth, browserSessionPersistence);
                await signInWithEmailAndPassword(auth, email, password);
            }

            // Login bem-sucedido - o onAuthStateChanged vai cuidar do resto
            if (successDiv) {
                successDiv.textContent = 'Login realizado com sucesso!';
                successDiv.classList.remove('hidden');
            }
        } catch (error) {
            // Sanitiza erro antes de logar para não expor dados sensíveis
            const { sanitizeError } = await import('../../utils/helpers.js').catch(() => ({ sanitizeError: (e) => ({ message: e.message, code: e.code }) }));
            console.error('Erro ao fazer login:', sanitizeError(error));
            if (successDiv) successDiv.classList.add('hidden');
            if (errorDiv) {
                let errorMessage = 'Erro ao fazer login.';
                
                if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                    errorMessage = 'Email ou senha incorretos.';
                } else if (error.code === 'auth/invalid-email') {
                    errorMessage = 'Email inválido.';
                } else if (error.code === 'auth/user-disabled') {
                    errorMessage = 'Esta conta foi desabilitada.';
                } else if (error.code === 'auth/too-many-requests') {
                    errorMessage = 'Muitas tentativas. Tente novamente mais tarde.';
                } else if (error.message) {
                    errorMessage = error.message;
                }
                
                errorDiv.textContent = errorMessage;
                errorDiv.classList.remove('hidden');
            }
        }
    });

    // Login com Google
    const btnGoogleLogin = document.getElementById('btn-google-login');
    if (btnGoogleLogin) {
        btnGoogleLogin.addEventListener('click', async () => {
            try {
                if (authService && authService.loginWithGoogle) {
                    await authService.loginWithGoogle();
                } else {
                    // Fallback legado
                    const { signInWithPopup, GoogleAuthProvider } = await import('../../config/firebase.js');
                    const { auth } = await import('../../config/firebase.js');
                    const provider = new GoogleAuthProvider();
                    await signInWithPopup(auth, provider);
                }
            } catch (error) {
                console.error('Erro ao fazer login com Google:', error);
                if (error.code === 'auth/popup-closed-by-user') {
                    // Usuário fechou o popup - não mostrar erro
                    return;
                }
                mostrarModalErro(error.message || 'Erro ao fazer login com Google.');
            }
        });
    }
};

