// =================================================================
// MÓDULO TIME-TRACKING: EXPORTAÇÕES
// =================================================================

export { 
    adicionarRegistroTempo, 
    editarRegistroTempo, 
    excluirRegistroTempo, 
    calcularTempoTotal 
} from './time-tracking-crud.js';

export { 
    renderizarTelaTempoGasto, 
    renderizarListaRegistros, 
    renderizarEstatisticas, 
    renderizarGraficos 
} from './time-tracking-render.js';

export { 
    calcularEstatisticas, 
    gerarRelatorioTempo, 
    exportarParaCSV, 
    exportarParaJSON 
} from './time-tracking-reports.js';
