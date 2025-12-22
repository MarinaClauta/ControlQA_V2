// =================================================================
// SKELETON LOADERS - Placeholders de carregamento
// =================================================================

/**
 * Cria um skeleton loader para cards
 * @param {Object} options - Opções de configuração
 * @returns {HTMLElement} Elemento skeleton
 */
export const createCardSkeleton = (options = {}) => {
    const {
        lines = 3,
        showAvatar = false,
        showImage = false
    } = options;
    
    const skeleton = document.createElement('div');
    skeleton.className = 'skeleton-card';
    skeleton.style.cssText = `
        background: white;
        border-radius: 0.5rem;
        padding: 1.5rem;
        border: 1px solid rgba(55, 53, 47, 0.09);
        animation: skeleton-pulse 1.5s ease-in-out infinite;
    `;
    
    // Avatar (opcional)
    if (showAvatar) {
        const avatar = document.createElement('div');
        avatar.style.cssText = `
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: skeleton-shimmer 1.5s infinite;
            margin-bottom: 1rem;
        `;
        skeleton.appendChild(avatar);
    }
    
    // Imagem (opcional)
    if (showImage) {
        const image = document.createElement('div');
        image.style.cssText = `
            width: 100%;
            height: 200px;
            border-radius: 0.5rem;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: skeleton-shimmer 1.5s infinite;
            margin-bottom: 1rem;
        `;
        skeleton.appendChild(image);
    }
    
    // Linhas de texto
    for (let i = 0; i < lines; i++) {
        const line = document.createElement('div');
        const width = i === lines - 1 ? '60%' : '100%';
        line.style.cssText = `
            height: 1rem;
            width: ${width};
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: skeleton-shimmer 1.5s infinite;
            border-radius: 0.25rem;
            margin-bottom: ${i < lines - 1 ? '0.75rem' : '0'};
        `;
        skeleton.appendChild(line);
    }
    
    return skeleton;
};

/**
 * Cria skeleton loader para lista
 * @param {number} count - Número de itens
 * @param {Function} itemSkeletonFn - Função que cria skeleton de item
 * @returns {DocumentFragment} Fragmento com skeletons
 */
export const createListSkeleton = (count = 3, itemSkeletonFn = createCardSkeleton) => {
    const fragment = document.createDocumentFragment();
    
    for (let i = 0; i < count; i++) {
        const item = itemSkeletonFn();
        fragment.appendChild(item);
    }
    
    return fragment;
};

/**
 * Cria skeleton loader para tabela
 * @param {Object} options - Opções
 * @returns {HTMLElement} Elemento skeleton de tabela
 */
export const createTableSkeleton = (options = {}) => {
    const {
        rows = 5,
        columns = 4
    } = options;
    
    const table = document.createElement('div');
    table.className = 'skeleton-table';
    table.style.cssText = `
        background: white;
        border-radius: 0.5rem;
        overflow: hidden;
        border: 1px solid rgba(55, 53, 47, 0.09);
    `;
    
    // Header
    const header = document.createElement('div');
    header.style.cssText = `
        display: grid;
        grid-template-columns: repeat(${columns}, 1fr);
        gap: 1rem;
        padding: 1rem;
        background: rgba(55, 53, 47, 0.03);
        border-bottom: 1px solid rgba(55, 53, 47, 0.09);
    `;
    
    for (let i = 0; i < columns; i++) {
        const cell = document.createElement('div');
        cell.style.cssText = `
            height: 1rem;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: skeleton-shimmer 1.5s infinite;
            border-radius: 0.25rem;
        `;
        header.appendChild(cell);
    }
    table.appendChild(header);
    
    // Rows
    for (let r = 0; r < rows; r++) {
        const row = document.createElement('div');
        row.style.cssText = `
            display: grid;
            grid-template-columns: repeat(${columns}, 1fr);
            gap: 1rem;
            padding: 1rem;
            border-bottom: ${r < rows - 1 ? '1px solid rgba(55, 53, 47, 0.09)' : 'none'};
        `;
        
        for (let c = 0; c < columns; c++) {
            const cell = document.createElement('div');
            const width = c === 0 ? '80%' : '100%';
            cell.style.cssText = `
                height: 0.875rem;
                width: ${width};
                background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
                background-size: 200% 100%;
                animation: skeleton-shimmer 1.5s infinite;
                border-radius: 0.25rem;
            `;
            row.appendChild(cell);
        }
        table.appendChild(row);
    }
    
    return table;
};

/**
 * Cria skeleton loader para dashboard
 * @returns {HTMLElement} Elemento skeleton de dashboard
 */
export const createDashboardSkeleton = () => {
    const container = document.createElement('div');
    container.className = 'skeleton-dashboard';
    
    // Cards de métricas
    const metrics = document.createElement('div');
    metrics.style.cssText = `
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
        margin-bottom: 2rem;
    `;
    
    for (let i = 0; i < 4; i++) {
        const card = document.createElement('div');
        card.style.cssText = `
            background: white;
            border-radius: 0.5rem;
            padding: 1.5rem;
            border: 1px solid rgba(55, 53, 47, 0.09);
        `;
        
        const title = document.createElement('div');
        title.style.cssText = `
            height: 0.875rem;
            width: 60%;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: skeleton-shimmer 1.5s infinite;
            border-radius: 0.25rem;
            margin-bottom: 1rem;
        `;
        
        const value = document.createElement('div');
        value.style.cssText = `
            height: 2rem;
            width: 40%;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: skeleton-shimmer 1.5s infinite;
            border-radius: 0.25rem;
        `;
        
        card.appendChild(title);
        card.appendChild(value);
        metrics.appendChild(card);
    }
    
    container.appendChild(metrics);
    
    // Gráfico skeleton
    const chart = document.createElement('div');
    chart.style.cssText = `
        background: white;
        border-radius: 0.5rem;
        padding: 1.5rem;
        border: 1px solid rgba(55, 53, 47, 0.09);
        height: 300px;
        display: flex;
        align-items: flex-end;
        gap: 0.5rem;
    `;
    
    for (let i = 0; i < 8; i++) {
        const bar = document.createElement('div');
        const height = `${Math.random() * 60 + 20}%`;
        bar.style.cssText = `
            flex: 1;
            height: ${height};
            background: linear-gradient(180deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 100% 200%;
            animation: skeleton-shimmer 1.5s infinite;
            border-radius: 0.25rem 0.25rem 0 0;
        `;
        chart.appendChild(bar);
    }
    
    container.appendChild(chart);
    
    return container;
};

/**
 * Adiciona estilos CSS para animações de skeleton
 */
export const addSkeletonStyles = () => {
    if (document.getElementById('skeleton-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'skeleton-styles';
    style.textContent = `
        @keyframes skeleton-shimmer {
            0% {
                background-position: -200% 0;
            }
            100% {
                background-position: 200% 0;
            }
        }
        
        @keyframes skeleton-pulse {
            0%, 100% {
                opacity: 1;
            }
            50% {
                opacity: 0.8;
            }
        }
        
        .skeleton-card,
        .skeleton-table,
        .skeleton-dashboard {
            animation: skeleton-pulse 1.5s ease-in-out infinite;
        }
    `;
    document.head.appendChild(style);
};

// Inicializa estilos ao carregar
if (typeof document !== 'undefined') {
    addSkeletonStyles();
}

