// =================================================================
// UTILITÁRIOS: LAZY LOADING DE IMAGENS
// =================================================================

/**
 * Configura lazy loading para imagens na página
 * @param {Object} options - Opções de configuração
 * @param {string} options.selector - Seletor CSS para imagens (padrão: 'img[data-src]')
 * @param {string} options.rootMargin - Root margin para Intersection Observer (padrão: '50px')
 * @param {number} options.threshold - Threshold para Intersection Observer (padrão: 0.01)
 */
export function setupLazyImages(options = {}) {
    const {
        selector = 'img[data-src]',
        rootMargin = '50px',
        threshold = 0.01
    } = options;

    // Verifica se Intersection Observer está disponível
    if (!('IntersectionObserver' in window)) {
        // Fallback: carrega todas as imagens imediatamente
        const images = document.querySelectorAll(selector);
        images.forEach(img => {
            const src = img.getAttribute('data-src');
            if (src) {
                img.src = src;
                img.removeAttribute('data-src');
            }
        });
        return;
    }

    // Cria observer para lazy loading
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                const src = img.getAttribute('data-src');
                
                if (src) {
                    // Carrega imagem
                    img.src = src;
                    img.removeAttribute('data-src');
                    
                    // Adiciona classe quando carregada
                    img.addEventListener('load', () => {
                        img.classList.add('lazy-loaded');
                    });
                    
                    // Remove do observer após carregar
                    observer.unobserve(img);
                }
            }
        });
    }, {
        rootMargin,
        threshold
    });

    // Observa todas as imagens com data-src
    const images = document.querySelectorAll(selector);
    images.forEach(img => {
        imageObserver.observe(img);
    });

    return imageObserver;
}

/**
 * Adiciona lazy loading a uma imagem específica
 * @param {HTMLImageElement} img - Elemento de imagem
 * @param {string} src - URL da imagem
 * @param {Object} options - Opções
 */
export function lazyLoadImage(img, src, options = {}) {
    const {
        placeholder = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"%3E%3C/svg%3E',
        rootMargin = '50px'
    } = options;

    // Define placeholder
    img.src = placeholder;
    img.setAttribute('data-src', src);
    img.classList.add('lazy-image');

    // Verifica se Intersection Observer está disponível
    if (!('IntersectionObserver' in window)) {
        // Fallback: carrega imediatamente
        img.src = src;
        return;
    }

    // Cria observer para esta imagem
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                img.src = src;
                img.removeAttribute('data-src');
                img.classList.add('lazy-loaded');
                observer.unobserve(img);
            }
        });
    }, { rootMargin });

    observer.observe(img);
}

/**
 * Carrega imagem com placeholder e transição suave
 * @param {HTMLImageElement} img - Elemento de imagem
 * @param {string} src - URL da imagem
 * @param {string} placeholder - URL do placeholder
 */
export function loadImageWithPlaceholder(img, src, placeholder) {
    // Define placeholder inicial
    if (placeholder) {
        img.src = placeholder;
        img.classList.add('image-loading');
    }

    // Cria imagem temporária para pré-carregar
    const tempImg = new Image();
    
    tempImg.onload = () => {
        // Quando carregada, substitui placeholder
        img.src = src;
        img.classList.remove('image-loading');
        img.classList.add('image-loaded');
    };
    
    tempImg.onerror = () => {
        img.classList.remove('image-loading');
        img.classList.add('image-error');
        // Pode adicionar imagem de erro padrão aqui
    };
    
    tempImg.src = src;
}

/**
 * Pré-carrega imagens críticas
 * @param {string[]} urls - URLs das imagens a pré-carregar
 * @returns {Promise<void>}
 */
export function preloadImages(urls) {
    const promises = urls.map(url => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(url);
            img.onerror = () => reject(new Error(`Falha ao carregar: ${url}`));
            img.src = url;
        });
    });

    return Promise.all(promises);
}

/**
 * Obtém dimensões da imagem sem carregá-la completamente
 * @param {string} url - URL da imagem
 * @returns {Promise<Object>} Dimensões da imagem
 */
export function getImageDimensions(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            resolve({
                width: img.naturalWidth,
                height: img.naturalHeight,
                aspectRatio: img.naturalWidth / img.naturalHeight
            });
        };
        img.onerror = () => reject(new Error('Erro ao carregar imagem'));
        img.src = url;
    });
}

