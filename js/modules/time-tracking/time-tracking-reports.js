// =================================================================
// MÓDULO: RELATÓRIOS E EXPORTAÇÃO DE TEMPO GASTO
// =================================================================

/**
 * Calcula estatísticas de tempo gasto
 * @param {Array} sprints - Array de sprints
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Object} Estatísticas calculadas
 */
export const calcularEstatisticas = (sprints, dependencies) => {
    const sprintsAtivas = sprints.filter(s => !s.excluida);
    
    let totalHoras = 0;
    const horasPorTarefa = {};
    const horasPorSprint = {};
    const registrosPorData = {};
    
    sprintsAtivas.forEach(sprint => {
        if (!sprint.tarefas) return;
        
        let horasSprint = 0;
        
        sprint.tarefas.forEach(tarefa => {
            if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) return;
            
            let horasTarefa = 0;
            
            tarefa.tempoGasto.forEach(registro => {
                const horas = registro.horas || 0;
                horasTarefa += horas;
                horasSprint += horas;
                totalHoras += horas;
                
                // Agrupa por data
                const data = registro.data ? registro.data.split('T')[0] : null;
                if (data) {
                    if (!registrosPorData[data]) {
                        registrosPorData[data] = 0;
                    }
                    registrosPorData[data] += horas;
                }
            });
            
            if (horasTarefa > 0) {
                const chaveTarefa = `${sprint.id}-${tarefa.id}`;
                if (!horasPorTarefa[chaveTarefa]) {
                    horasPorTarefa[chaveTarefa] = {
                        horas: 0,
                        tarefaTitulo: tarefa.titulo || `Tarefa ${tarefa.id}`,
                        sprintNome: sprint.nome || sprint.titulo || `Sprint ${sprint.id}`
                    };
                }
                horasPorTarefa[chaveTarefa].horas += horasTarefa;
            }
        });
        
        if (horasSprint > 0) {
            horasPorSprint[sprint.id] = {
                horas: horasSprint,
                sprintNome: sprint.nome || sprint.titulo || `Sprint ${sprint.id}`
            };
        }
    });
    
    // Encontra tarefa com mais tempo
    let tarefaMaisTempo = null;
    let tarefaMaisTempoHoras = 0;
    Object.values(horasPorTarefa).forEach(item => {
        if (item.horas > tarefaMaisTempoHoras) {
            tarefaMaisTempoHoras = item.horas;
            tarefaMaisTempo = item.tarefaTitulo;
        }
    });
    
    // Encontra sprint com mais tempo
    let sprintMaisTempo = null;
    let sprintMaisTempoHoras = 0;
    Object.values(horasPorSprint).forEach(item => {
        if (item.horas > sprintMaisTempoHoras) {
            sprintMaisTempoHoras = item.horas;
            sprintMaisTempo = item.sprintNome;
        }
    });
    
    // Calcula média diária
    const diasComRegistros = Object.keys(registrosPorData).length;
    const mediaDiaria = diasComRegistros > 0 ? totalHoras / diasComRegistros : 0;
    
    return {
        totalHoras,
        mediaDiaria,
        tarefaMaisTempo,
        tarefaMaisTempoHoras,
        sprintMaisTempo,
        sprintMaisTempoHoras,
        diasComRegistros
    };
};

/**
 * Gera relatório de tempo para um período específico
 * @param {string} sprintId - ID da sprint (opcional)
 * @param {Object} periodo - Objeto com dataInicio e dataFim (opcional)
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Array} Array de registros filtrados
 */
export const gerarRelatorioTempo = (sprintId, periodo, dependencies) => {
    const { estado } = dependencies;
    const sprints = estado || [];
    const sprintsAtivas = sprints.filter(s => !s.excluida);
    
    const registros = [];
    
    sprintsAtivas.forEach(sprint => {
        // Filtra por sprint se especificado
        if (sprintId && sprint.id !== sprintId) return;
        
        if (!sprint.tarefas) return;
        
        sprint.tarefas.forEach(tarefa => {
            if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) return;
            
            tarefa.tempoGasto.forEach(registro => {
                // Filtra por período se especificado
                if (periodo) {
                    const dataRegistro = new Date(registro.data);
                    if (periodo.dataInicio && dataRegistro < new Date(periodo.dataInicio)) return;
                    if (periodo.dataFim) {
                        const dataFim = new Date(periodo.dataFim);
                        dataFim.setHours(23, 59, 59, 999);
                        if (dataRegistro > dataFim) return;
                    }
                }
                
                registros.push({
                    ...registro,
                    sprintId: sprint.id,
                    sprintNome: sprint.nome || sprint.titulo || `Sprint ${sprint.id}`,
                    tarefaId: tarefa.id,
                    tarefaTitulo: tarefa.titulo || `Tarefa ${tarefa.id}`
                });
            });
        });
    });
    
    return registros;
};

/**
 * Exporta dados para CSV
 * @param {Array} dados - Array de registros de tempo
 * @param {Object} dependencies - Dependências injetadas
 */
export const exportarParaCSV = (dados, dependencies) => {
    if (!dados || dados.length === 0) {
        dependencies.mostrarModalAviso?.('Não há dados para exportar.', 'Exportação');
        return;
    }
    
    // Cabeçalho CSV
    const cabecalho = ['Data', 'Sprint', 'Tarefa', 'Horas', 'Observações'];
    
    // Linhas de dados
    const linhas = dados.map(registro => {
        const data = registro.data ? new Date(registro.data).toLocaleDateString('pt-BR') : '';
        const sprint = registro.sprintNome || '';
        const tarefa = registro.tarefaTitulo || '';
        const horas = registro.horas || 0;
        const observacoes = (registro.observacoes || '').replace(/"/g, '""'); // Escapa aspas
        
        return [data, sprint, tarefa, horas, `"${observacoes}"`];
    });
    
    // Combina cabeçalho e linhas
    const csvContent = [
        cabecalho.join(','),
        ...linhas.map(linha => linha.join(','))
    ].join('\n');
    
    // Adiciona BOM para Excel reconhecer UTF-8
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    // Cria link de download
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `tempo-gasto-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    dependencies.showToast?.('Dados exportados para CSV com sucesso!', 'success');
};

/**
 * Exporta dados para JSON
 * @param {Array} dados - Array de registros de tempo
 * @param {Object} dependencies - Dependências injetadas
 */
export const exportarParaJSON = (dados, dependencies) => {
    if (!dados || dados.length === 0) {
        dependencies.mostrarModalAviso?.('Não há dados para exportar.', 'Exportação');
        return;
    }
    
    const exportacao = {
        metadata: {
            dataExportacao: new Date().toISOString(),
            totalRegistros: dados.length,
            totalHoras: dados.reduce((total, r) => total + (r.horas || 0), 0)
        },
        registros: dados
    };
    
    const jsonContent = JSON.stringify(exportacao, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    
    // Cria link de download
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `tempo-gasto-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    dependencies.showToast?.('Dados exportados para JSON com sucesso!', 'success');
};
