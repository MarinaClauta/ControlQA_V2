// =================================================================
// MÓDULO: RECUPERAÇÃO DE SENHA
// =================================================================

/**
 * Configura os event listeners de recuperação de senha (forgot password)
 * @param {Object} dependencies - Dependências injetadas
 */
export const setupForgotPasswordListeners = (dependencies) => {
    const {
        authService,
        mostrarView,
        sendPasswordResetEmail
    } = dependencies;

    // Botão Esqueci Minha Senha
    const btnForgot = document.getElementById('btn-forgot');
    if (btnForgot) {
        btnForgot.addEventListener('click', () => {
            mostrarView('forgot');
        });
    }

    // Formulário Esqueci Senha
    const formForgot = document.getElementById('form-forgot-password');
    if (formForgot) {
        formForgot.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('forgot-email')?.value.trim();
            const errorDiv = document.getElementById('forgot-error');
            const successDiv = document.getElementById('forgot-success');
            
            if (!email) {
                if (errorDiv) {
                    errorDiv.textContent = 'Por favor, digite seu email.';
                    errorDiv.classList.remove('hidden');
                }
                return;
            }
            
            try {
                if (authService && authService.sendPasswordResetEmail) {
                    await authService.sendPasswordResetEmail(email);
                } else {
                    await sendPasswordResetEmail(email);
                }
                
                if (errorDiv) errorDiv.classList.add('hidden');
                if (successDiv) {
                    successDiv.textContent = 'Link de recuperação enviado! Verifique seu email.';
                    successDiv.classList.remove('hidden');
                }
            } catch (error) {
                console.error('Erro ao enviar email de recuperação:', error);
                if (successDiv) successDiv.classList.add('hidden');
                if (errorDiv) {
                    errorDiv.textContent = error.message || 'Erro ao enviar email de recuperação.';
                    errorDiv.classList.remove('hidden');
                }
            }
        });
    }

    // Botão Voltar do Esqueci Senha
    const btnForgotBack = document.getElementById('btn-forgot-back');
    if (btnForgotBack) {
        btnForgotBack.addEventListener('click', () => {
            mostrarView('login');
        });
    }
};

/**
 * Configura os event listeners de reset de senha
 * @param {Object} dependencies - Dependências injetadas
 */
export const setupResetPasswordListeners = (dependencies) => {
    const {
        authService,
        mostrarView,
        confirmPasswordReset
    } = dependencies;

    // Formulário Reset Senha
    const formReset = document.getElementById('form-reset-password');
    if (formReset) {
        formReset.addEventListener('submit', async (e) => {
            e.preventDefault();
            const password = document.getElementById('reset-password')?.value;
            const confirmPassword = document.getElementById('reset-password-confirm')?.value;
            const errorDiv = document.getElementById('reset-error');
            const successDiv = document.getElementById('reset-success');
            
            if (password !== confirmPassword) {
                if (errorDiv) {
                    errorDiv.textContent = 'As senhas não coincidem.';
                    errorDiv.classList.remove('hidden');
                }
                return;
            }
            
            try {
                const urlParams = new URLSearchParams(window.location.search);
                const actionCode = urlParams.get('oobCode');
                
                if (!actionCode) {
                    throw new Error('Código de redefinição não encontrado.');
                }
                
                if (authService && authService.confirmPasswordReset) {
                    await authService.confirmPasswordReset(actionCode, password);
                } else {
                    await confirmPasswordReset(actionCode, password);
                }
                
                if (errorDiv) errorDiv.classList.add('hidden');
                if (successDiv) {
                    successDiv.textContent = 'Senha redefinida com sucesso! Redirecionando...';
                    successDiv.classList.remove('hidden');
                    setTimeout(() => {
                        mostrarView('login');
                    }, 2000);
                }
            } catch (error) {
                console.error('Erro ao redefinir senha:', error);
                if (successDiv) successDiv.classList.add('hidden');
                if (errorDiv) {
                    errorDiv.textContent = error.message || 'Erro ao redefinir senha.';
                    errorDiv.classList.remove('hidden');
                }
            }
        });
    }

    // Botão Cancelar Reset
    const btnResetBack = document.getElementById('btn-reset-back');
    if (btnResetBack) {
        btnResetBack.addEventListener('click', () => {
            mostrarView('login');
        });
    }
};

