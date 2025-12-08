// =================================================================
// TESTE 9: SKELETON LOADERS - Script de Teste Interativo
// =================================================================
// Execute este script no console do navegador para testar os skeleton loaders

/**
 * Teste completo de Skeleton Loaders
 * 
 * Uso:
 * 1. Abra a aplicação no navegador
 * 2. Abra o console (F12)
 * 3. Execute: import('./tests/manual/teste-skeleton-loaders.js').then(m => m.testarSkeletonLoaders())
 */

import { 
    createCardSkeleton, 
    createListSkeleton, 
    createTableSkeleton, 
    createDashboardSkeleton,
    addSkeletonStyles
} from '../../js/utils/skeleton-loader.js';

/**
 * Cria página de teste visual completa
 */
export function testarSkeletonLoaders() {
    console.log('🧪 Iniciando teste de Skeleton Loaders...');
    
    // Garantir que estilos estão adicionados
    addSkeletonStyles();
    
    // Criar container principal
    const mainContainer = document.createElement('div');
    mainContainer.style.cssText = `
        padding: 2rem;
        max-width: 1400px;
        margin: 0 auto;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        background: #f5f5f5;
        min-height: 100vh;
    `;
    
    // Título
    const title = document.createElement('h1');
    title.textContent = '🧪 Teste de Skeleton Loaders';
    title.style.cssText = `
        margin-bottom: 1rem; 
        color: #333;
        font-size: 2rem;
    `;
    mainContainer.appendChild(title);
    
    const subtitle = document.createElement('p');
    subtitle.textContent = 'Verifique se as animações estão funcionando corretamente';
    subtitle.style.cssText = 'color: #666; margin-bottom: 2rem;';
    mainContainer.appendChild(subtitle);
    
    // Seção: Card
    const cardSection = document.createElement('section');
    cardSection.style.cssText = 'margin-bottom: 3rem;';
    
    const cardTitle = document.createElement('h2');
    cardTitle.textContent = '1. Card Skeleton';
    cardTitle.style.cssText = 'margin-bottom: 1rem; color: #555; font-size: 1.5rem;';
    cardSection.appendChild(cardTitle);
    
    const cardContainer = document.createElement('div');
    cardContainer.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem;';
    
    // Card simples
    const card1 = createCardSkeleton({ lines: 3 });
    cardContainer.appendChild(card1);
    
    // Card com avatar
    const card2 = createCardSkeleton({ lines: 3, showAvatar: true });
    cardContainer.appendChild(card2);
    
    // Card com imagem
    const card3 = createCardSkeleton({ lines: 2, showImage: true });
    cardContainer.appendChild(card3);
    
    cardSection.appendChild(cardContainer);
    mainContainer.appendChild(cardSection);
    
    // Seção: Lista
    const listSection = document.createElement('section');
    listSection.style.cssText = 'margin-bottom: 3rem;';
    
    const listTitle = document.createElement('h2');
    listTitle.textContent = '2. List Skeleton (5 itens)';
    listTitle.style.cssText = 'margin-bottom: 1rem; color: #555; font-size: 1.5rem;';
    listSection.appendChild(listTitle);
    
    const listContainer = document.createElement('div');
    listContainer.style.cssText = 'display: grid; gap: 1rem;';
    listContainer.appendChild(createListSkeleton(5, createCardSkeleton));
    listSection.appendChild(listContainer);
    mainContainer.appendChild(listSection);
    
    // Seção: Tabela
    const tableSection = document.createElement('section');
    tableSection.style.cssText = 'margin-bottom: 3rem;';
    
    const tableTitle = document.createElement('h2');
    tableTitle.textContent = '3. Table Skeleton';
    tableTitle.style.cssText = 'margin-bottom: 1rem; color: #555; font-size: 1.5rem;';
    tableSection.appendChild(tableTitle);
    
    const tableContainer = document.createElement('div');
    tableContainer.style.cssText = 'max-width: 800px;';
    tableContainer.appendChild(createTableSkeleton({ rows: 5, columns: 4 }));
    tableSection.appendChild(tableContainer);
    mainContainer.appendChild(tableSection);
    
    // Seção: Dashboard
    const dashboardSection = document.createElement('section');
    dashboardSection.style.cssText = 'margin-bottom: 3rem;';
    
    const dashboardTitle = document.createElement('h2');
    dashboardTitle.textContent = '4. Dashboard Skeleton';
    dashboardTitle.style.cssText = 'margin-bottom: 1rem; color: #555; font-size: 1.5rem;';
    dashboardSection.appendChild(dashboardTitle);
    
    dashboardSection.appendChild(createDashboardSkeleton());
    mainContainer.appendChild(dashboardSection);
    
    // Botões de controle
    const controls = document.createElement('div');
    controls.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        display: flex;
        gap: 0.5rem;
        z-index: 10000;
    `;
    
    const btnClose = document.createElement('button');
    btnClose.textContent = 'Fechar Teste';
    btnClose.style.cssText = `
        padding: 0.75rem 1.5rem;
        background: #ef4444;
        color: white;
        border: none;
        border-radius: 0.5rem;
        cursor: pointer;
        font-weight: 500;
    `;
    btnClose.onclick = () => {
        document.body.innerHTML = '';
        console.log('✅ Teste fechado');
    };
    
    const btnReload = document.createElement('button');
    btnReload.textContent = 'Recarregar';
    btnReload.style.cssText = `
        padding: 0.75rem 1.5rem;
        background: #3b82f6;
        color: white;
        border: none;
        border-radius: 0.5rem;
        cursor: pointer;
        font-weight: 500;
    `;
    btnReload.onclick = () => {
        document.body.innerHTML = '';
        testarSkeletonLoaders();
    };
    
    controls.appendChild(btnReload);
    controls.appendChild(btnClose);
    mainContainer.appendChild(controls);
    
    // Substituir body
    document.body.innerHTML = '';
    document.body.style.cssText = 'margin: 0; padding: 0;';
    document.body.appendChild(mainContainer);
    
    console.log('✅ Teste de Skeleton Loaders iniciado!');
    console.log('📋 Verifique:');
    console.log('   - Animações shimmer funcionam');
    console.log('   - Animações pulse funcionam');
    console.log('   - Layout está correto');
    console.log('   - Visual é consistente');
    
    return {
        success: true,
        message: 'Teste iniciado com sucesso'
    };
}

/**
 * Teste rápido - apenas verifica se módulo funciona
 */
export function testeRapido() {
    console.log('🧪 Teste rápido de Skeleton Loaders...');
    
    try {
        // Testar criação de card
        const card = createCardSkeleton({ lines: 3 });
        console.log('✅ createCardSkeleton() funciona');
        
        // Testar criação de lista
        const list = createListSkeleton(3);
        console.log('✅ createListSkeleton() funciona');
        
        // Testar criação de tabela
        const table = createTableSkeleton({ rows: 3, columns: 3 });
        console.log('✅ createTableSkeleton() funciona');
        
        // Testar criação de dashboard
        const dashboard = createDashboardSkeleton();
        console.log('✅ createDashboardSkeleton() funciona');
        
        // Verificar estilos
        const styles = document.getElementById('skeleton-styles');
        if (styles) {
            console.log('✅ Estilos CSS foram adicionados');
        } else {
            console.warn('⚠️ Estilos CSS não encontrados');
            addSkeletonStyles();
            console.log('✅ Estilos CSS adicionados agora');
        }
        
        console.log('✅ Todos os testes passaram!');
        return { success: true };
        
    } catch (error) {
        console.error('❌ Erro no teste:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Teste de integração - simula uso real
 */
export function testeIntegracao() {
    console.log('🧪 Teste de integração de Skeleton Loaders...');
    
    // Criar container de teste
    const container = document.createElement('div');
    container.id = 'test-skeleton-container';
    container.style.cssText = `
        padding: 2rem;
        max-width: 600px;
        margin: 2rem auto;
        background: white;
        border-radius: 0.5rem;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    `;
    
    // Mostrar skeleton
    const skeletons = createListSkeleton(3, createCardSkeleton);
    container.appendChild(skeletons);
    document.body.appendChild(container);
    
    console.log('✅ Skeleton exibido');
    
    // Simular carregamento
    setTimeout(() => {
        console.log('⏳ Simulando carregamento de dados...');
        
        // Remover skeleton
        container.innerHTML = '';
        
        // Adicionar dados "reais"
        const dataCard = document.createElement('div');
        dataCard.style.cssText = `
            padding: 1.5rem;
            background: white;
            border-radius: 0.5rem;
            border: 1px solid rgba(55, 53, 47, 0.09);
        `;
        dataCard.innerHTML = `
            <h3 style="margin: 0 0 0.5rem 0; color: #333;">Dados Carregados</h3>
            <p style="margin: 0; color: #666;">Este é um exemplo de dados reais substituindo o skeleton.</p>
        `;
        container.appendChild(dataCard);
        
        console.log('✅ Dados carregados, skeleton substituído');
    }, 2000);
    
    return { success: true };
}

// Disponibilizar globalmente
if (typeof window !== 'undefined') {
    window.testarSkeletonLoaders = testarSkeletonLoaders;
    window.testeRapidoSkeleton = testeRapido;
    window.testeIntegracaoSkeleton = testeIntegracao;
    
    console.log('✅ Script de teste de Skeleton Loaders carregado!');
    console.log('📝 Comandos disponíveis:');
    console.log('   - testarSkeletonLoaders() - Teste visual completo');
    console.log('   - testeRapidoSkeleton() - Teste rápido de funcionalidade');
    console.log('   - testeIntegracaoSkeleton() - Teste de integração');
}

