// =================================================================
// MÓDULO: MODAIS E VIEWS DE CENÁRIO
// =================================================================

/**
 * Abre a view de edição de cenário
 * @param {string|null} cenarioId - ID do cenário (null para criar novo)
 * @param {Object} dependencies - Dependências injetadas
 */
export const abrirModalCenario = (cenarioId, dependencies) => {
    const { abrirViewCenario, debugLog } = dependencies;
    
    debugLog?.('abrirModalCenario chamado com cenarioId:', cenarioId);
    try {
        // Redireciona para a nova view
        if (abrirViewCenario) {
            abrirViewCenario(cenarioId);
        }
    } catch (error) {
        console.error('Erro ao abrir modal de cenário:', error);
    }
};

/**
 * Fecha a view de edição de cenário
 * @param {Object} dependencies - Dependências injetadas
 */
export const fecharModalCenario = (dependencies) => {
    const { fecharViewCenario } = dependencies;
    
    // Fecha a view e retorna para a view-app
    if (fecharViewCenario) {
        fecharViewCenario();
    }
};

