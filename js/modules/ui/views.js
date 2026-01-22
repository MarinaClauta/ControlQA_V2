// =================================================================
// MÓDULO: GERENCIAMENTO DE VIEWS
// =================================================================

/**
 * Mostra uma view específica e oculta as demais
 * @param {string} view - Nome da view a ser exibida ('app', 'dashboard', 'controle-horas', 'login', 'signup', 'forgot', 'reset', 'editor', 'biblioteca', 'gerador-evidencias', 'pdf-merger')
 */
export const mostrarView = (view) => {
    // Acessa variáveis globais necessárias (serão injetadas via dependências futuramente)
    const currentUser = window.currentUser || null;
    const appState = window.appState || null;
    const estado = window.estado || [];
    const renderizarSprintsDashboard = window.renderizarSprintsDashboard || (() => {});
    const renderizarDashboard = window.renderizarDashboard || (() => {});
    const abrirEditorTipTap = window.abrirEditorTipTap || (() => {});
    const abrirBibliotecaDocumentos = window.abrirBibliotecaDocumentos || (() => {});
    
    const app = document.getElementById('view-app');
    const dash = document.getElementById('view-dashboard');
    const login = document.getElementById('view-login');
    const signup = document.getElementById('view-signup');
    const forgot = document.getElementById('view-forgot-password');
    const reset = document.getElementById('view-reset-password');
    const editarCenario = document.getElementById('view-editar-cenario');
    const editorView = document.getElementById('view-editor-documentos');
    const bibliotecaView = document.getElementById('view-biblioteca-documentos');
    const geradorUsuariosView = document.getElementById('view-gerador-usuarios');
    const viewCenarios = document.getElementById('view-cenarios');
    const geradorEvidenciasView = document.getElementById('view-gerador-evidencias');
    const controleHorasView = document.getElementById('view-controle-horas');
    const videoFrameExtractorView = document.getElementById('view-video-frame-extractor');
    const pdfMergerView = document.getElementById('view-pdf-merger');
    const header = document.querySelector('header');
    const sidebar = document.getElementById('sidebar-navigation');
    
    if (!app || !dash || !login) return;
    
    const isAuthed = !!currentUser;
    
    if (!isAuthed) {
        // Sem autenticação, ocultar TODAS as views autenticadas e garantir que apenas login está visível
        app.classList.add('hidden');
        dash.classList.add('hidden');
        if (editarCenario) editarCenario.classList.add('hidden');
        if (editorView) editorView.classList.add('hidden');
        if (bibliotecaView) bibliotecaView.classList.add('hidden');
        if (geradorUsuariosView) geradorUsuariosView.classList.add('hidden');
        if (viewCenarios) viewCenarios.classList.add('hidden');
        if (geradorEvidenciasView) geradorEvidenciasView.classList.add('hidden');
        if (controleHorasView) controleHorasView.classList.add('hidden');
        if (videoFrameExtractorView) videoFrameExtractorView.classList.add('hidden');
        if (pdfMergerView) pdfMergerView.classList.add('hidden');
        if (header) header.classList.add('hidden');
        if (sidebar) sidebar.classList.add('hidden');
        
        // Ocultar todas as views de autenticação exceto a solicitada
        if (signup) signup.classList.add('hidden');
        if (forgot) forgot.classList.add('hidden');
        if (reset) reset.classList.add('hidden');
        
        // Mostrar apenas a view de login solicitada
        if (view === 'login') {
            login.classList.remove('hidden');
        } else if (view === 'signup' && signup) {
            signup.classList.remove('hidden');
        } else if (view === 'forgot' && forgot) {
            forgot.classList.remove('hidden');
        } else if (view === 'reset' && reset) {
            reset.classList.remove('hidden');
        } else {
            // Por padrão, mostrar login se nenhuma view específica foi solicitada
            login.classList.remove('hidden');
        }
        return;
    }
    
    // Autenticado: mostra header, sidebar e a view solicitada
    if (header) {
        header.classList.remove('hidden');
        header.style.display = ''; // Remove inline style que pode estar bloqueando
    }
    if (sidebar) {
        sidebar.classList.remove('hidden');
        sidebar.style.display = ''; // Remove inline style que pode estar bloqueando
        // Em desktop, sempre visível; em mobile, controlado pelo botão
        if (window.innerWidth >= 1024) {
            sidebar.classList.add('sidebar-open');
        }
    }
    
    // Oculta todas as views primeiro
    app.classList.add('hidden');
    app.style.display = ''; // Remove inline style para permitir controle via classe
    dash.classList.add('hidden');
    dash.style.display = ''; // Remove inline style para permitir controle via classe
    if (editarCenario) {
        editarCenario.classList.add('hidden');
        editarCenario.style.setProperty('display', 'none', 'important');
    }
    if (editorView) {
        editorView.classList.add('hidden');
        editorView.style.setProperty('display', 'none', 'important');
    }
    if (bibliotecaView) {
        bibliotecaView.classList.add('hidden');
        bibliotecaView.style.setProperty('display', 'none', 'important');
    }
    if (geradorUsuariosView) {
        geradorUsuariosView.classList.add('hidden');
        geradorUsuariosView.style.setProperty('display', 'none', 'important');
    }
    if (geradorEvidenciasView) {
        geradorEvidenciasView.classList.add('hidden');
        geradorEvidenciasView.style.setProperty('display', 'none', 'important');
    }
    if (controleHorasView) {
        controleHorasView.classList.add('hidden');
        controleHorasView.style.setProperty('display', 'none', 'important');
    }
    if (videoFrameExtractorView) {
        videoFrameExtractorView.classList.add('hidden');
        videoFrameExtractorView.style.setProperty('display', 'none', 'important');
    }
    if (pdfMergerView) {
        pdfMergerView.classList.add('hidden');
        pdfMergerView.style.setProperty('display', 'none', 'important');
    }
    if (viewCenarios) {
        viewCenarios.classList.add('hidden');
        viewCenarios.style.setProperty('display', 'none', 'important');
    }
    login.classList.add('hidden');
    
    // Mostra a view solicitada
    if (view === 'app') {
        app.classList.remove('hidden');
        // Força a exibição usando setProperty com important para sobrescrever CSS
        app.style.setProperty('display', 'block', 'important');
        // Garante que o dashboard está visível e o painel de tarefas oculto
        const dashboardContainer = document.getElementById('dashboard-sprints-container');
        const painelTarefas = document.getElementById('painel-tarefas');
        
        if (dashboardContainer) dashboardContainer.classList.remove('hidden');
        if (painelTarefas) {
            painelTarefas.classList.add('hidden');
        }
        
        // Garante que o estado está sincronizado com appState antes de renderizar
        if (appState && appState.sprints) {
            window.estado = appState.sprints;
        }
        
        // Renderiza o dashboard de sprints
        renderizarSprintsDashboard();
    } else if (view === 'dashboard') {
        dash.classList.remove('hidden');
        dash.style.display = ''; // Remove inline style para permitir exibição
        renderizarDashboard();
    } else if (view === 'login') {
        login.classList.remove('hidden');
        login.style.display = 'flex'; // Garante que está visível
    } else if (view === 'editor') {
        abrirEditorTipTap();
    } else if (view === 'biblioteca') {
        abrirBibliotecaDocumentos();
    } else if (view === 'gerador-usuarios') {
        if (geradorUsuariosView) {
            geradorUsuariosView.classList.remove('hidden');
            geradorUsuariosView.style.setProperty('display', 'block', 'important');
        }
    } else if (view === 'gerador-evidencias') {
        if (geradorEvidenciasView) {
            geradorEvidenciasView.classList.remove('hidden');
            geradorEvidenciasView.style.setProperty('display', 'block', 'important');
        }
        // Garantir que a view de PDF merger está completamente oculta
        if (pdfMergerView) {
            pdfMergerView.classList.add('hidden');
            pdfMergerView.style.setProperty('display', 'none', 'important');
        }
    } else if (view === 'controle-horas') {
        if (controleHorasView) {
            controleHorasView.classList.remove('hidden');
            controleHorasView.style.setProperty('display', 'block', 'important');
        }
    } else if (view === 'video-frame-extractor') {
        if (videoFrameExtractorView) {
            videoFrameExtractorView.classList.remove('hidden');
            videoFrameExtractorView.style.setProperty('display', 'block', 'important');
        }
    } else if (view === 'pdf-merger') {
        if (pdfMergerView) {
            pdfMergerView.classList.remove('hidden');
            pdfMergerView.style.setProperty('display', 'block', 'important');
        }
    }
    
    // Atualizar estado ativo do menu
    const navMenuItems = document.querySelectorAll('.nav-menu-item');
    navMenuItems.forEach(item => {
        item.classList.remove('active');
        const dataView = item.getAttribute('data-view');
        if (dataView === view || 
            (view === 'biblioteca' && dataView === 'biblioteca') ||
            (view === 'app' && dataView === 'app') ||
            (view === 'dashboard' && dataView === 'dashboard') ||
            (view === 'gerador-usuarios' && dataView === 'gerador-usuarios') ||
            (view === 'gerador-evidencias' && dataView === 'gerador-evidencias') ||
            (view === 'controle-horas' && dataView === 'controle-horas') ||
            (view === 'video-frame-extractor' && dataView === 'video-frame-extractor') ||
            (view === 'pdf-merger' && dataView === 'pdf-merger') ||
            (view === 'settings' && dataView === 'settings')) {
            item.classList.add('active');
            // Aplicar estilo ativo inline para garantir
            item.style.backgroundColor = 'rgba(46, 170, 220, 0.1)';
            const svg = item.querySelector('svg');
            if (svg) svg.style.color = 'rgb(46, 170, 220)';
            const span = item.querySelector('span');
            if (span) span.style.color = 'rgb(55, 53, 47)';
        } else {
            // Remover estilos inline quando não ativo
            item.style.backgroundColor = '';
            const svg = item.querySelector('svg');
            if (svg) svg.style.color = 'rgba(55, 53, 47, 0.65)';
            const span = item.querySelector('span');
            if (span) span.style.color = 'rgb(55, 53, 47)';
        }
    });
};

