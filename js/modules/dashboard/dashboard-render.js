// =================================================================
// MÓDULO: RENDERIZAÇÃO DO DASHBOARD
// =================================================================

/**
 * Renderiza o dashboard principal com métricas e gráficos
 * @param {Object} dependencies - Dependências injetadas
 */
export const renderizarDashboard = (dependencies) => {
    const {
        estado,
        renderizarGraficosDashboard,
        atualizarFiltroSprints,
        aplicarFiltrosDashboard,
        renderizarDetalhesSprints
    } = dependencies;

    const elSprints = document.getElementById('db-total-sprints');
    const elTarefas = document.getElementById('db-total-tarefas');
    const elCenarios = document.getElementById('db-total-cenarios');
    const elAprovacao = document.getElementById('db-taxa-aprovacao');
    const list = document.getElementById('db-sprints-list');
    if (!elSprints || !list) return;

    // Filtra apenas sprints ativas (não excluídas)
    const sprintsAtivas = estado.filter(s => !s.excluida);

    let totalTarefas = 0; 
    let totalCenarios = 0; 
    let aprovados = 0;
    let totalAprovados = 0, totalFalhados = 0, totalPendentes = 0;
    
    sprintsAtivas.forEach(s => {
        totalTarefas += (s.tarefas || []).length;
        (s.tarefas || []).forEach(t => {
            totalCenarios += (t.cenarios || []).length;
            (t.cenarios || []).forEach(c => {
                // Normaliza o status para comparação (case-insensitive)
                const statusNormalizado = (c.status || '').toLowerCase().trim();
                if (statusNormalizado === 'aprovado' || statusNormalizado === 'aprovad') { 
                    totalAprovados++; 
                    aprovados++; 
                } else if (statusNormalizado === 'falhou' || statusNormalizado === 'falh') {
                    totalFalhados++;
                } else {
                    totalPendentes++;
                }
            });
        });
    });

    const taxa = totalCenarios > 0 ? Math.round((aprovados / totalCenarios) * 100) : 0;
    elSprints.textContent = sprintsAtivas.length;
    elTarefas.textContent = totalTarefas;
    elCenarios.textContent = totalCenarios;
    elAprovacao.textContent = `${taxa}%`;

    // Atualiza contadores nas seções
    const dbSprintsCount = document.getElementById('db-sprints-count');
    const dbTarefasCount = document.getElementById('db-tarefas-count');
    const dbCenariosCount = document.getElementById('db-cenarios-count');
    if (dbSprintsCount) dbSprintsCount.textContent = `${sprintsAtivas.length} sprint${sprintsAtivas.length !== 1 ? 's' : ''}`;
    if (dbTarefasCount) dbTarefasCount.textContent = `${totalTarefas} tarefa${totalTarefas !== 1 ? 's' : ''}`;
    if (dbCenariosCount) dbCenariosCount.textContent = `${totalCenarios} cenário${totalCenarios !== 1 ? 's' : ''}`;

    // Renderiza gráficos
    if (renderizarGraficosDashboard) {
        renderizarGraficosDashboard(totalAprovados, totalFalhados, totalPendentes, sprintsAtivas);
    }

    // Atualiza filtro de sprints
    if (atualizarFiltroSprints) {
        atualizarFiltroSprints(sprintsAtivas);
    }
    
    // Renderiza detalhes por sprint, tarefa e cenário (com filtros aplicados)
    if (aplicarFiltrosDashboard) {
        aplicarFiltrosDashboard();
    }

    // Renderiza lista de sprints
    if (renderizarDetalhesSprints) {
        renderizarDetalhesSprints(sprintsAtivas);
    } else {
        // Fallback básico
        list.innerHTML = '';
        if (sprintsAtivas.length === 0) {
            list.innerHTML = `
                <div class="py-8 text-center" style="color: rgba(55, 53, 47, 0.4);">
                    <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                    </svg>
                    <p class="text-sm font-medium mb-1" style="color: rgb(55, 53, 47);">Nenhuma sprint ativa</p>
                    <p class="text-xs" style="color: rgba(55, 53, 47, 0.65);">Crie uma nova sprint no App para começar</p>
                </div>
            `;
        }
    }
};

