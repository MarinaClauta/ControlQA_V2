// =================================================================
// MÓDULO: EXPORTAÇÃO DE CENÁRIOS
// =================================================================

import { escapeCsvField, sanitizeFileName } from '../../utils/helpers.js';
import { mostrarModalSucesso, mostrarModalErro, mostrarModalAviso } from '../../utils/notifications.js';

/**
 * Exporta cenários de uma tarefa para Azure DevOps (formato CSV)
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {Function} getSprint - Função para obter sprint
 * @param {Function} getTarefa - Função para obter tarefa
 */
export async function exportarCenariosParaAzureDevOps(sprintId, tarefaId, getSprint, getTarefa) {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        mostrarModalErro('Sprint não encontrada.');
        return;
    }
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa || !tarefa.cenarios || tarefa.cenarios.length === 0) {
        mostrarModalAviso('Esta tarefa não possui cenários para exportar.', 'Nenhum cenário');
        return;
    }
    
    // Confirmação
    const totalCenarios = tarefa.cenarios.length;
    if (!confirm(`Deseja exportar ${totalCenarios} cenário(s) para Azure DevOps?\n\nSerá gerado um arquivo CSV para importação.`)) {
        return;
    }
    
    try {
        // Headers do CSV (formato Azure DevOps Test Case Work Items)
        const headers = ['Work Item Type', 'Title', 'Test Step', 'Step Action', 'Step Expected', 'Area Path', 'Assigned To', 'State'];
        const rows = [];
        
        tarefa.cenarios.forEach(cenario => {
            // Título do cenário com ID
            const cenarioId = cenario.id || '';
            const tituloCenario = cenario.titulo || 'Sem Título';
            const title = escapeCsvField(cenarioId ? `${cenarioId}-${tituloCenario}` : tituloCenario);
            
            // Valores padrão para as novas colunas
            const areaPath = escapeCsvField(cenario.areaPath || 'BMG Money\\Bug Busters');
            const assignedTo = escapeCsvField(cenario.assignedTo || '');
            const state = escapeCsvField(cenario.state || 'Design');
            
            // Linha do Test Case
            rows.push([
                'Test Case',
                title,
                '', // Test Step
                '', // Step Action
                '', // Step Expected
                areaPath,
                assignedTo,
                state
            ]);
            
            // Processa os passos do cenário
            if (cenario.passos) {
                const passosTexto = cenario.passos.trim();
                const linhas = passosTexto.split('\n').filter(l => l.trim());
                
                linhas.forEach((linha, index) => {
                    // Remove numeração existente se houver
                    const linhaLimpa = linha.replace(/^\d+[\.\)]\s*/, '').trim();
                    const stepNumber = index + 1;
                    
                    // Se a linha contém "|" ou "->", separa ação e resultado esperado
                    let stepAction = linhaLimpa;
                    let stepExpected = '';
                    
                    if (linhaLimpa.includes('|')) {
                        const partes = linhaLimpa.split('|');
                        stepAction = partes[0].trim();
                        stepExpected = partes.slice(1).join('|').trim();
                    } else if (linhaLimpa.includes('->')) {
                        const partes = linhaLimpa.split('->');
                        stepAction = partes[0].trim();
                        stepExpected = partes.slice(1).join('->').trim();
                    }
                    
                    // Se não há resultado esperado na linha, usa o resultado geral do cenário
                    if (!stepExpected && index === linhas.length - 1) {
                        stepExpected = cenario.resultadoEsperado || cenario.resultado || '';
                    }
                    
                    rows.push([
                        '', // Work Item Type (vazio nas linhas de passos)
                        '', // Title (vazio nas linhas de passos)
                        stepNumber.toString(), // Test Step
                        escapeCsvField(stepAction),
                        escapeCsvField(stepExpected),
                        '', // Area Path (vazio nas linhas de passos)
                        '', // Assigned To (vazio nas linhas de passos)
                        ''  // State (vazio nas linhas de passos)
                    ]);
                });
            } else {
                // Se não há passos, adiciona pelo menos um passo vazio
                rows.push([
                    '',
                    '',
                    '1',
                    '',
                    escapeCsvField(cenario.resultadoEsperado || cenario.resultado || ''),
                    '', // Area Path (vazio nas linhas de passos)
                    '', // Assigned To (vazio nas linhas de passos)
                    ''  // State (vazio nas linhas de passos)
                ]);
            }
        });
        
        // Cria CSV
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        // Adiciona BOM UTF-8 para compatibilidade com Excel/Azure DevOps
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        // Nome do arquivo no formato: Bug Busters_Stories_Sprint XX_NumberCard_TitleCard - Test Cases.csv
        const sprintNome = sprint.nome.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
        const tarefaNome = tarefa.titulo.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
        const tarefaIdParte = tarefa.id ? tarefa.id.split('-').pop() || '' : '';
        const filename = `Bug Busters_Stories_${sprintNome}_${tarefaIdParte}_${tarefaNome} - Test Cases.csv`;
        
        // Download
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        
        mostrarModalSucesso(`CSV exportado com sucesso!\n\n${totalCenarios} cenário(s) exportado(s).\n\nImporte o arquivo no Azure DevOps usando a opção "Import Work Items" (CSV).`, 'Exportação concluída');
    } catch (error) {
        console.error('Erro ao exportar para Azure DevOps:', error);
        mostrarModalErro('Erro ao exportar para Azure DevOps. Verifique o console para mais detalhes.');
    }
}

/**
 * Exporta cenários de uma tarefa no formato CSV compatível com a IMPORTAÇÃO do Control QA
 * (funcionalidade, titulo, passos, resultadoEsperado, gherkin, status, observacao)
 * para que possam ser importados por outro usuário ou instância.
 *
 * @param {string} sprintId - ID da sprint
 * @param {string} tarefaId - ID da tarefa
 * @param {Function} getSprint - Função para obter sprint
 * @param {Function} getTarefa - Função para obter tarefa
 */
export async function exportarCenariosParaImportacaoControlQA(sprintId, tarefaId, getSprint, getTarefa) {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        mostrarModalErro('Sprint não encontrada.');
        return;
    }
    
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa || !tarefa.cenarios || tarefa.cenarios.length === 0) {
        mostrarModalAviso('Esta tarefa não possui cenários para exportar.', 'Nenhum cenário');
        return;
    }
    
    const totalCenarios = tarefa.cenarios.length;
    if (!confirm(`Deseja exportar ${totalCenarios} cenário(s) desta tarefa\nno formato de importação do Control QA?\n\nVocê poderá importar esse CSV em outro usuário ou ambiente.`)) {
        return;
    }
    
    try {
        // Cabeçalho no formato que o parseCSV/validarCenarioImportado entendem
        const headers = [
            'Funcionalidade',
            'Titulo',
            'Passos',
            'Resultado Esperado',
            'Gherkin',
            'Status',
            'Observacao'
        ];
        const rows = [];
        
        tarefa.cenarios.forEach(cenario => {
            rows.push([
                escapeCsvField(cenario.funcionalidade || ''),
                escapeCsvField(cenario.titulo || ''),
                escapeCsvField(cenario.passos || ''),
                escapeCsvField(cenario.resultadoEsperado || cenario.resultado || ''),
                escapeCsvField(cenario.gherkin || ''),
                escapeCsvField(cenario.status || 'Pendente'),
                escapeCsvField(cenario.observacao || '')
            ]);
        });
        
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const sprintNome = sanitizeFileName(sprint.nome);
        const tarefaNome = sanitizeFileName(tarefa.titulo || 'Tarefa');
        const dataStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const filename = `cenarios-controlqa-import-${sprintNome}-${tarefaNome}-${dataStr}.csv`;
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        
        mostrarModalSucesso(
            `CSV exportado com sucesso!\n\n${totalCenarios} cenário(s) exportado(s).\n\nVocê pode importar este arquivo em outro usuário usando a opção "Importar CSV".`,
            'Exportação concluída'
        );
    } catch (error) {
        console.error('Erro ao exportar para importação Control QA:', error);
        mostrarModalErro('Erro ao exportar CSV para importação. Verifique o console para mais detalhes.');
    }
}

/**
 * Exporta todos os cenários de uma sprint para Azure DevOps (formato CSV)
 * @param {string} sprintId - ID da sprint
 * @param {Function} getSprint - Função para obter sprint
 */
export async function exportarTodosCenariosSprint(sprintId, getSprint) {
    const sprint = getSprint(sprintId);
    if (!sprint) {
        mostrarModalErro('Sprint não encontrada.');
        return;
    }
    
    // Coleta todos os cenários da sprint
    const todosCenarios = [];
    sprint.tarefas.forEach(tarefa => {
        if (tarefa.cenarios && tarefa.cenarios.length > 0) {
            tarefa.cenarios.forEach(cenario => {
                todosCenarios.push({
                    ...cenario,
                    tarefaTitulo: tarefa.titulo,
                    tarefaId: tarefa.id
                });
            });
        }
    });
    
    if (todosCenarios.length === 0) {
        mostrarModalAviso('Esta sprint não possui cenários para exportar.', 'Nenhum cenário');
        return;
    }
    
    // Confirmação
    if (!confirm(`Deseja exportar ${todosCenarios.length} cenário(s) de toda a sprint para Azure DevOps?\n\nSerá gerado um arquivo CSV para importação.`)) {
        return;
    }
    
    try {
        // Headers do CSV
        const headers = ['Work Item Type', 'Title', 'Description', 'Steps', 'Expected Result', 'Tags', 'Area Path', 'Assigned To', 'State'];
        const rows = [];
        
        todosCenarios.forEach(cenario => {
            // Título do cenário com ID
            const cenarioId = cenario.id || '';
            const tituloCenario = cenario.titulo || 'Sem Título';
            const title = escapeCsvField(cenarioId ? `${cenarioId}-${tituloCenario}` : tituloCenario);
            
            let description = `Tarefa: ${escapeCsvField(cenario.tarefaTitulo || '')}`;
            if (cenario.funcionalidade) {
                description += ` | Funcionalidade: ${escapeCsvField(cenario.funcionalidade)}`;
            }
            if (cenario.gherkin) {
                description += `\n\n${escapeCsvField(cenario.gherkin)}`;
            }
            
            let steps = '';
            if (cenario.passos) {
                const passosTexto = cenario.passos.trim();
                if (passosTexto.match(/^\d+[\.\)]/)) {
                    steps = escapeCsvField(passosTexto);
                } else {
                    const linhas = passosTexto.split('\n').filter(l => l.trim());
                    steps = escapeCsvField(linhas.map((l, i) => `${i + 1}. ${l.trim()}`).join('\n'));
                }
            }
            
            const expectedResult = escapeCsvField(cenario.resultadoEsperado || cenario.resultado || '');
            const tags = `Test; ${cenario.status || 'Pendente'}; Sprint: ${escapeCsvField(sprint.nome)}`;
            const areaPath = escapeCsvField(cenario.areaPath || 'BMG Money\\Bug Busters');
            const assignedTo = escapeCsvField(cenario.assignedTo || '');
            const state = escapeCsvField(cenario.state || 'Design');
            
            rows.push([
                'Test Case',
                title,
                description,
                steps,
                expectedResult,
                tags,
                areaPath,
                assignedTo,
                state
            ]);
        });
        
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const sprintNome = sanitizeFileName(sprint.nome);
        const dataStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const filename = `cenarios-azure-devops-sprint-${sprintNome}-${dataStr}.csv`;
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        
        mostrarModalSucesso(`CSV exportado com sucesso!\n\n${todosCenarios.length} cenário(s) exportado(s).\n\nImporte o arquivo no Azure DevOps usando a opção "Import Work Items" (CSV).`, 'Exportação concluída');
    } catch (error) {
        console.error('Erro ao exportar sprint para Azure DevOps:', error);
        mostrarModalErro('Erro ao exportar para Azure DevOps. Verifique o console para mais detalhes.');
    }
}

