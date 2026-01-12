// =================================================================
// MÓDULO: RENDERIZAÇÃO DA TELA DE TEMPO GASTO
// =================================================================

import { calcularEstatisticas } from './time-tracking-reports.js';

/**
 * Renderiza a tela principal de controle de tempo gasto
 * @param {Object} dependencies - Dependências injetadas
 */
export const renderizarTelaTempoGasto = (dependencies) => {
    const {
        estado,
        getSprint,
        getTarefa
    } = dependencies;

    // Garante que estamos usando todas as sprints do usuário
    // Se estado não foi fornecido ou está vazio, tenta obter de window.estado
    let todasSprints = estado || [];
    if (!todasSprints || todasSprints.length === 0) {
        todasSprints = window.estado || [];
    }

    // Preenche dropdowns primeiro (para que os filtros estejam disponíveis)
    preencherDropdowns(todasSprints, dependencies);
    
    // Renderiza lista de registros
    renderizarListaRegistros(todasSprints, dependencies);
    
    // Renderiza estatísticas
    renderizarEstatisticas(todasSprints, dependencies);
    
    // Renderiza gráficos
    renderizarGraficos(todasSprints, dependencies);
};

/**
 * Preenche os dropdowns de sprint e tarefa
 * @param {Array} sprints - Array de sprints
 * @param {Object} dependencies - Dependências injetadas
 */
const preencherDropdowns = (sprints, dependencies) => {
    const inputUserStory = document.getElementById('time-tracking-sprint-select');
    const inputTarefa = document.getElementById('time-tracking-tarefa-select');
    const filtroSprint = document.getElementById('time-tracking-filtro-sprint');
    const filtroTarefa = document.getElementById('time-tracking-filtro-tarefa');
    
    // Os campos de User Story e Tarefa agora são inputs text, não precisam ser preenchidos
    // Apenas verifica se existem
    if (!inputUserStory || !inputTarefa) return;
    
    // Garante que estamos usando todas as sprints do usuário para o filtro
    // Se sprints não foi fornecido ou está vazio, tenta obter de window.estado
    let todasSprints = sprints || [];
    if (!todasSprints || todasSprints.length === 0) {
        todasSprints = window.estado || [];
    }
    
    // Filtra apenas sprints ativas (não excluídas)
    const sprintsAtivas = todasSprints.filter(s => s && !s.excluida);
    
    // Preenche dropdown de User Stories (filtro) - coleta User Stories únicas dos registros
    if (filtroSprint) {
        const filtroSprintSelecionado = filtroSprint.value;
        filtroSprint.innerHTML = '<option value="">Todas</option>';
        
        // Coleta todas as User Stories únicas dos registros de tempo
        const userStories = new Set();
        
        sprintsAtivas.forEach(sprint => {
            if (!sprint.tarefas) return;
            
            sprint.tarefas.forEach(tarefa => {
                if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) return;
                
                tarefa.tempoGasto.forEach(registro => {
                    const userStory = registro.userStory || sprint.nome || sprint.titulo || '';
                    if (userStory && userStory.trim()) {
                        userStories.add(userStory.trim());
                    }
                });
            });
        });
        
        // Ordena e adiciona ao dropdown
        Array.from(userStories).sort().forEach(userStory => {
            const option = document.createElement('option');
            option.value = userStory;
            option.textContent = userStory;
            filtroSprint.appendChild(option);
        });
        
        if (filtroSprintSelecionado) {
            filtroSprint.value = filtroSprintSelecionado;
        }
    }
    
    // Preenche dropdown de Tarefas (filtro) - coleta nomes de tarefas únicos dos registros
    if (filtroTarefa) {
        const filtroTarefaSelecionado = filtroTarefa.value;
        filtroTarefa.innerHTML = '<option value="">Todas</option>';
        
        // Coleta todas as tarefas únicas dos registros de tempo
        const tarefas = new Set();
        
        sprintsAtivas.forEach(sprint => {
            if (!sprint.tarefas) return;
            
            sprint.tarefas.forEach(tarefa => {
                if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) return;
                
                tarefa.tempoGasto.forEach(registro => {
                    const tarefaNome = registro.tarefaNome || tarefa.titulo || '';
                    if (tarefaNome && tarefaNome.trim()) {
                        tarefas.add(tarefaNome.trim());
                    }
                });
            });
        });
        
        // Ordena e adiciona ao dropdown
        Array.from(tarefas).sort().forEach(tarefaNome => {
            const option = document.createElement('option');
            option.value = tarefaNome;
            option.textContent = tarefaNome;
            filtroTarefa.appendChild(option);
        });
        
        if (filtroTarefaSelecionado) {
            filtroTarefa.value = filtroTarefaSelecionado;
        }
    }
};

/**
 * Atualiza o dropdown de tarefas baseado na sprint selecionada
 * @param {string} sprintId - ID da sprint
 * @param {Array} sprints - Array de sprints
 * @param {HTMLSelectElement} selectTarefa - Elemento select de tarefas
 * @param {boolean} isFiltro - Se é o dropdown de filtro (usa "Todas" como primeira opção)
 */
const atualizarDropdownTarefas = (sprintId, sprints, selectTarefa, isFiltro = false) => {
    if (!selectTarefa) return;
    
    const tarefaSelecionada = selectTarefa.value;
    selectTarefa.innerHTML = isFiltro ? '<option value="">Todas</option>' : '<option value="">Selecione uma Tarefa</option>';
    
    if (!sprintId) return;
    
    const sprint = sprints.find(s => s.id === sprintId);
    if (!sprint || !sprint.tarefas) return;
    
    sprint.tarefas.forEach(tarefa => {
        const option = document.createElement('option');
        option.value = tarefa.id;
        option.textContent = tarefa.titulo || `Tarefa ${tarefa.id}`;
        selectTarefa.appendChild(option);
    });
    
    if (tarefaSelecionada && selectTarefa.querySelector(`option[value="${tarefaSelecionada}"]`)) {
        selectTarefa.value = tarefaSelecionada;
    }
};

/**
 * Renderiza a lista de registros de tempo
 * @param {Array} sprints - Array de sprints
 * @param {Object} dependencies - Dependências injetadas
 */
export const renderizarListaRegistros = (sprints, dependencies) => {
    const {
        getSprint,
        getTarefa
    } = dependencies;
    
    const container = document.getElementById('time-tracking-registros-container');
    if (!container) return;
    
    // Coleta todos os registros de tempo de todas as sprints
    const registros = [];
    const sprintsAtivas = sprints.filter(s => !s.excluida);
    
    sprintsAtivas.forEach(sprint => {
        if (!sprint.tarefas) return;
        
        sprint.tarefas.forEach(tarefa => {
            if (!tarefa.tempoGasto || !Array.isArray(tarefa.tempoGasto)) return;
            
            tarefa.tempoGasto.forEach(registro => {
                registros.push({
                    ...registro,
                    sprintId: sprint.id,
                    sprintNome: registro.userStory || sprint.nome || sprint.titulo || `Sprint ${sprint.id}`,
                    tarefaId: tarefa.id,
                    tarefaTitulo: registro.tarefaNome || tarefa.titulo || `Tarefa ${tarefa.id}`
                });
            });
        });
    });
    
    // Aplica filtros
    const registrosFiltrados = aplicarFiltros(registros, dependencies);
    
    // Ordena por data (mais recente primeiro)
    registrosFiltrados.sort((a, b) => {
        const dataA = new Date(a.data);
        const dataB = new Date(b.data);
        return dataB - dataA;
    });
    
    // Renderiza tabela
    if (registrosFiltrados.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-gray-500">
                <p>Nenhum registro de tempo encontrado.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="overflow-x-auto">
            <table class="w-full border-collapse">
                <thead>
                    <tr class="border-b border-gray-200">
                        <th class="text-left py-2 px-4 font-semibold text-sm text-gray-700" style="color: rgba(17, 24, 39, 1);">Data</th>
                        <th class="text-left py-2 px-4 font-semibold text-sm text-gray-700" style="color: rgba(17, 24, 39, 1);">User Story</th>
                        <th class="text-left py-2 px-4 font-semibold text-sm text-gray-700" style="color: rgba(17, 24, 39, 1);">Tarefa</th>
                        <th class="text-left py-2 px-4 font-semibold text-sm text-gray-700" style="color: rgba(17, 24, 39, 1);">Horas</th>
                        <th class="text-left py-2 px-4 font-semibold text-sm text-gray-700" style="color: rgba(17, 24, 39, 1);">Observações</th>
                        <th class="text-center py-2 px-4 font-semibold text-sm text-gray-700" style="color: rgba(17, 24, 39, 1);">Ações</th>
                    </tr>
                </thead>
                <tbody>
                    ${registrosFiltrados.map(registro => `
                        <tr class="border-b border-gray-100 hover:bg-gray-50">
                            <td class="py-2 px-4 text-sm">${formatarData(registro.data)}</td>
                            <td class="py-2 px-4 text-sm">${registro.sprintNome || registro.userStory || '-'}</td>
                            <td class="py-2 px-4 text-sm">${registro.tarefaTitulo}</td>
                            <td class="py-2 px-4 text-sm font-medium">${formatarHoras(registro.horas)}</td>
                            <td class="py-2 px-4 text-sm text-gray-600">${registro.observacoes || '-'}</td>
                            <td class="py-2 px-4 text-center">
                                <button 
                                    class="btn-editar-tempo text-blue-600 hover:text-blue-800 mr-2"
                                    data-sprint-id="${registro.sprintId}"
                                    data-tarefa-id="${registro.tarefaId}"
                                    data-registro-id="${registro.id}"
                                    title="Editar"
                                >
                                    ✏️
                                </button>
                                <button 
                                    class="btn-excluir-tempo text-red-600 hover:text-red-800"
                                    data-sprint-id="${registro.sprintId}"
                                    data-tarefa-id="${registro.tarefaId}"
                                    data-registro-id="${registro.id}"
                                    title="Excluir"
                                >
                                    🗑️
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    // Adiciona event listeners para botões de editar/excluir
    container.querySelectorAll('.btn-editar-tempo').forEach(btn => {
        btn.addEventListener('click', () => {
            const sprintId = btn.getAttribute('data-sprint-id');
            const tarefaId = btn.getAttribute('data-tarefa-id');
            const registroId = btn.getAttribute('data-registro-id');
            abrirModalEditarTempo(sprintId, tarefaId, registroId, sprints, dependencies);
        });
    });
    
    container.querySelectorAll('.btn-excluir-tempo').forEach(btn => {
        btn.addEventListener('click', () => {
            const sprintId = btn.getAttribute('data-sprint-id');
            const tarefaId = btn.getAttribute('data-tarefa-id');
            const registroId = btn.getAttribute('data-registro-id');
            
            if (dependencies.excluirRegistroTempo) {
                dependencies.excluirRegistroTempo(sprintId, tarefaId, registroId, dependencies);
            }
        });
    });
};

/**
 * Aplica filtros aos registros
 * @param {Array} registros - Array de registros
 * @param {Object} dependencies - Dependências injetadas
 * @returns {Array} Registros filtrados
 */
const aplicarFiltros = (registros, dependencies) => {
    const filtroUserStory = document.getElementById('time-tracking-filtro-sprint')?.value;
    const filtroTarefa = document.getElementById('time-tracking-filtro-tarefa')?.value;
    const filtroDataInicio = document.getElementById('time-tracking-filtro-data-inicio')?.value;
    const filtroDataFim = document.getElementById('time-tracking-filtro-data-fim')?.value;
    
    let filtrados = registros;
    
    // Filtra por User Story (agora filtra pelo nome da User Story, não pelo sprintId)
    if (filtroUserStory) {
        filtrados = filtrados.filter(r => {
            const userStory = r.userStory || r.sprintNome || '';
            return userStory === filtroUserStory;
        });
    }
    
    // Filtra por Tarefa (agora filtra pelo nome da tarefa, não pelo tarefaId)
    if (filtroTarefa) {
        filtrados = filtrados.filter(r => {
            const tarefaNome = r.tarefaNome || r.tarefaTitulo || '';
            return tarefaNome === filtroTarefa;
        });
    }
    
    if (filtroDataInicio) {
        const dataInicio = new Date(filtroDataInicio);
        filtrados = filtrados.filter(r => new Date(r.data) >= dataInicio);
    }
    
    if (filtroDataFim) {
        const dataFim = new Date(filtroDataFim);
        dataFim.setHours(23, 59, 59, 999); // Fim do dia
        filtrados = filtrados.filter(r => new Date(r.data) <= dataFim);
    }
    
    return filtrados;
};

/**
 * Renderiza estatísticas de tempo gasto
 * @param {Array} sprints - Array de sprints
 * @param {Object} dependencies - Dependências injetadas
 */
export const renderizarEstatisticas = (sprints, dependencies) => {
    const container = document.getElementById('time-tracking-estatisticas-container');
    if (!container) return;
    
    const estatisticas = calcularEstatisticas(sprints || [], dependencies || {});
    
    container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="bg-white rounded-lg p-4 shadow-sm border border-gray-200" style="background-color: var(--color-bg-secondary); border-color: var(--color-action-primary);">
                <h3 class="text-sm font-medium text-gray-600 mb-1">Total de Horas</h3>
                <p class="text-2xl font-bold text-gray-900" style="color: rgba(0, 0, 0, 1);">${formatarHoras(estatisticas.totalHoras)}</p>
            </div>
            <div class="bg-white rounded-lg p-4 shadow-sm border border-gray-200" style="background-color: var(--color-bg-secondary); border-color: var(--color-action-primary);">
                <h3 class="text-sm font-medium text-gray-600 mb-1">Média Diária</h3>
                <p class="text-2xl font-bold text-gray-900" style="color: rgba(0, 0, 0, 1);">${formatarHoras(estatisticas.mediaDiaria)}</p>
            </div>
            <div class="bg-white rounded-lg p-4 shadow-sm border border-gray-200" style="background-color: var(--color-bg-secondary); border-color: var(--color-action-primary);">
                <h3 class="text-sm font-medium text-gray-600 mb-1">Tarefa com Mais Tempo</h3>
                <p class="text-lg font-semibold text-gray-900" style="color: rgba(0, 0, 0, 1);">${estatisticas.tarefaMaisTempo || '-'}</p>
                <p class="text-sm text-gray-600">${estatisticas.tarefaMaisTempoHoras ? formatarHoras(estatisticas.tarefaMaisTempoHoras) : ''}</p>
            </div>
            <div class="bg-white rounded-lg p-4 shadow-sm border border-gray-200" style="background-color: var(--color-bg-secondary); border-color: var(--color-action-primary);">
                <h3 class="text-sm font-medium text-gray-600 mb-1">Sprint com Mais Tempo</h3>
                <p class="text-lg font-semibold text-gray-900" style="color: rgba(0, 0, 0, 1);">${estatisticas.sprintMaisTempo || '-'}</p>
                <p class="text-sm text-gray-600">${estatisticas.sprintMaisTempoHoras ? formatarHoras(estatisticas.sprintMaisTempoHoras) : ''}</p>
            </div>
        </div>
    `;
};

/**
 * Renderiza gráficos de tempo gasto
 * @param {Array} sprints - Array de sprints
 * @param {Object} dependencies - Dependências injetadas
 */
export const renderizarGraficos = (sprints, dependencies) => {
    // Por enquanto, apenas renderiza placeholders
    // A implementação completa de gráficos pode usar Chart.js ou similar
    const containerGraficos = document.getElementById('time-tracking-graficos-container');
    if (!containerGraficos) return;
    
    containerGraficos.innerHTML = `
        <div class="bg-white rounded-lg p-6 shadow-sm border border-gray-200" style="background-color: var(--color-bg-secondary); border-color: var(--color-action-primary);">
            <h3 class="text-lg font-semibold mb-4">Gráficos de Tempo Gasto</h3>
            <p class="text-gray-600">Gráficos serão implementados em breve.</p>
        </div>
    `;
};

/**
 * Abre modal para editar registro de tempo
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {string} registroId - ID do registro
 * @param {Array} sprints - Array de sprints
 * @param {Object} dependencies - Dependências injetadas
 */
const abrirModalEditarTempo = (sprintId, tarefaId, registroId, sprints, dependencies) => {
    if (!sprints || !Array.isArray(sprints)) {
        console.error('Sprints não fornecidas para editar tempo');
        return;
    }
    
    const sprint = sprints.find(s => s.id === sprintId);
    if (!sprint) {
        console.error('Sprint não encontrada:', sprintId);
        return;
    }
    
    const tarefa = sprint.tarefas?.find(t => t.id === tarefaId);
    if (!tarefa) {
        console.error('Tarefa não encontrada:', tarefaId);
        return;
    }
    
    const registro = tarefa.tempoGasto?.find(r => r.id === registroId);
    if (!registro) {
        console.error('Registro de tempo não encontrado:', registroId);
        return;
    }
    
    // Preenche formulário com dados do registro
    const inputHoraInicio = document.getElementById('time-tracking-hora-inicio');
    const inputHoraFim = document.getElementById('time-tracking-hora-fim');
    const inputTotalHoras = document.getElementById('time-tracking-total-horas');
    const inputData = document.getElementById('time-tracking-data');
    const inputObservacoes = document.getElementById('time-tracking-observacoes');
    
    if (inputHoraInicio) inputHoraInicio.value = registro.horaInicio || '';
    if (inputHoraFim) inputHoraFim.value = registro.horaFim || '';
    if (inputTotalHoras && registro.horas) {
        // Formata horas decimais para exibição
        const horasInt = Math.floor(registro.horas);
        const minutos = Math.round((registro.horas - horasInt) * 60);
        if (minutos === 0) {
            inputTotalHoras.value = `${horasInt}h`;
        } else {
            inputTotalHoras.value = `${horasInt}h${minutos}min`;
        }
    }
    if (inputData) inputData.value = registro.data ? registro.data.split('T')[0] : '';
    if (inputObservacoes) inputObservacoes.value = registro.observacoes || '';
    
    // Atualiza campo de User Story (agora é input text)
    const inputUserStory = document.getElementById('time-tracking-sprint-select');
    if (inputUserStory) {
        // Usa o userStory do registro se existir, senão usa o nome da sprint
        inputUserStory.value = registro.userStory || sprint.nome || sprint.titulo || '';
    }
    
    // Atualiza campo de Tarefa (agora é input text)
    const inputTarefa = document.getElementById('time-tracking-tarefa-select');
    if (inputTarefa) {
        // Usa o tarefaTitulo do registro se existir, senão usa o título da tarefa
        inputTarefa.value = registro.tarefaTitulo || tarefa.titulo || '';
    }
    
    // Marca que está editando
    const form = document.getElementById('time-tracking-form');
    if (form) {
        form.setAttribute('data-editando', 'true');
        form.setAttribute('data-sprint-id', sprintId);
        form.setAttribute('data-tarefa-id', tarefaId);
        form.setAttribute('data-registro-id', registroId);
    }
    
    // Foca no formulário
    if (inputHoras) inputHoras.focus();
};

/**
 * Formata data para exibição
 * @param {string} dataISO - Data em formato ISO
 * @returns {string} Data formatada
 */
const formatarData = (dataISO) => {
    if (!dataISO) return '-';
    const data = new Date(dataISO);
    return data.toLocaleDateString('pt-BR');
};

/**
 * Formata horas para exibição
 * @param {number} horas - Horas decimais
 * @returns {string} Horas formatadas
 */
const formatarHoras = (horas) => {
    if (!horas || horas === 0) return '0h';
    const horasInt = Math.floor(horas);
    const minutos = Math.round((horas - horasInt) * 60);
    
    if (minutos === 0) {
        return `${horasInt}h`;
    }
    return `${horasInt}h${minutos.toString().padStart(2, '0')}min`;
};
