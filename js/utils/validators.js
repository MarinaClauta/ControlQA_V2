// =================================================================
// FUNÇÕES DE VALIDAÇÃO
// =================================================================

/**
 * Valida formato de email
 * @param {string} email - Email a ser validado
 * @returns {boolean} true se o email é válido
 */
export const validarFormatoEmail = (email) => {
    if (!email || !email.trim()) return false;
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email.trim());
};

/**
 * Valida email (alias para validarFormatoEmail)
 * @param {string} email - Email a ser validado
 * @returns {boolean} true se o email é válido
 */
export const validarEmail = (email) => {
    return validarFormatoEmail(email);
};

/**
 * Verifica se a senha atende aos requisitos mínimos
 * @param {string} senha - Senha a ser validada
 * @returns {boolean} true se a senha atende aos requisitos
 */
export const validarSenha = (senha) => {
    if (!senha) return false;
    const hasMin = senha.length >= 8;
    const hasLetter = /[A-Za-z]/.test(senha);
    const hasNumber = /\d/.test(senha);
    const hasSpecial = /[^A-Za-z0-9]/.test(senha);
    return hasMin && hasLetter && hasNumber && hasSpecial;
};

/**
 * Verifica se a senha atende aos requisitos completos (8+ chars, letra, número, especial)
 * @param {string} senha - Senha a ser validada
 * @returns {boolean} true se a senha atende aos requisitos
 */
export const atendeRequisitos = (senha) => {
    if (!senha) return false;
    const hasMin = senha.length >= 8;
    const hasLetter = /[A-Za-z]/.test(senha);
    const hasNumber = /\d/.test(senha);
    const hasSpecial = /[^A-Za-z0-9]/.test(senha);
    return hasMin && hasLetter && hasNumber && hasSpecial;
};

/**
 * Valida se a confirmação de email corresponde ao email original
 * @param {string} email - Email original
 * @param {string} confirmacao - Confirmação do email
 * @returns {boolean} true se os emails coincidem
 */
export const validarConfirmacaoEmail = (email, confirmacao) => {
    if (!email || !confirmacao) return false;
    return email.trim().toLowerCase() === confirmacao.trim().toLowerCase();
};

/**
 * Valida se a confirmação de senha corresponde à senha original
 * @param {string} senha - Senha original
 * @param {string} confirmacao - Confirmação da senha
 * @returns {boolean} true se as senhas coincidem
 */
export const validarConfirmacaoSenha = (senha, confirmacao) => {
    if (!senha || !confirmacao) return false;
    return senha === confirmacao;
};
