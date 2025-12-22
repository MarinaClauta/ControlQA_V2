// =================================================================
// UTILITÁRIOS: HTML SEGURO (Alternativas ao innerHTML)
// =================================================================

import { escapeHtml } from './security.js';

/**
 * Define conteúdo HTML de forma segura
 * @param {HTMLElement} element - Elemento
 * @param {string} html - HTML a ser inserido
 * @param {Object} options - Opções
 * @param {boolean} options.sanitize - Se deve sanitizar (padrão: true)
 * @param {boolean} options.allowHtml - Se permite HTML (padrão: false)
 */
export function setSafeHTML(element, html, options = {}) {
    const {
        sanitize = true,
        allowHtml = false
    } = options;
    
    if (!element) return;
    
    if (allowHtml && !sanitize) {
        // Permite HTML sem sanitização (use com cuidado!)
        element.innerHTML = html;
    } else if (allowHtml && sanitize) {
        // Sanitiza HTML antes de inserir
        element.innerHTML = sanitizeHTML(html);
    } else {
        // Escapa HTML (padrão seguro)
        element.textContent = html;
    }
    
    return element;
}

/**
 * Sanitiza HTML básico (remove scripts e eventos)
 * @param {string} html - HTML a sanitizar
 * @returns {string} HTML sanitizado
 */
export function sanitizeHTML(html) {
    if (typeof html !== 'string') return '';
    
    // Cria elemento temporário
    const temp = document.createElement('div');
    temp.innerHTML = html;
    
    // Remove scripts
    const scripts = temp.querySelectorAll('script');
    scripts.forEach(script => script.remove());
    
    // Remove event handlers (onclick, onerror, etc.)
    const allElements = temp.querySelectorAll('*');
    allElements.forEach(el => {
        Array.from(el.attributes).forEach(attr => {
            if (attr.name.startsWith('on')) {
                el.removeAttribute(attr.name);
            }
        });
    });
    
    // Remove javascript: URLs
    const links = temp.querySelectorAll('a[href]');
    links.forEach(link => {
        const href = link.getAttribute('href');
        if (href && href.toLowerCase().startsWith('javascript:')) {
            link.removeAttribute('href');
        }
    });
    
    return temp.innerHTML;
}

/**
 * Cria elemento com conteúdo seguro
 * @param {string} tag - Tag do elemento
 * @param {string|Object} content - Conteúdo ou atributos
 * @param {Object} options - Opções
 * @returns {HTMLElement} Elemento criado
 */
export function createSafeElement(tag, content, options = {}) {
    const element = document.createElement(tag);
    
    if (typeof content === 'string') {
        setSafeHTML(element, content, options);
    } else if (typeof content === 'object') {
        // content são atributos
        Object.entries(content).forEach(([key, value]) => {
            if (key === 'text' || key === 'textContent') {
                element.textContent = value;
            } else if (key === 'html' || key === 'innerHTML') {
                setSafeHTML(element, value, options);
            } else if (key === 'children') {
                // Adiciona filhos
                if (Array.isArray(value)) {
                    value.forEach(child => {
                        if (typeof child === 'string') {
                            element.appendChild(document.createTextNode(child));
                        } else if (child instanceof HTMLElement) {
                            element.appendChild(child);
                        }
                    });
                }
            } else {
                // Atributo normal
                element.setAttribute(key, value);
            }
        });
    }
    
    return element;
}

/**
 * Substitui innerHTML por alternativa segura
 * @param {HTMLElement} element - Elemento
 * @param {string} content - Conteúdo
 * @param {boolean} allowHtml - Se permite HTML
 */
export function safeInnerHTML(element, content, allowHtml = false) {
    setSafeHTML(element, content, { allowHtml, sanitize: allowHtml });
}

/**
 * Helper para criar elementos com classes Tailwind de forma segura
 * @param {string} tag - Tag
 * @param {string} classes - Classes CSS
 * @param {string} text - Texto
 * @returns {HTMLElement} Elemento
 */
export function createElementWithClasses(tag, classes, text = '') {
    const element = document.createElement(tag);
    if (classes) element.className = classes;
    if (text) element.textContent = text;
    return element;
}

/**
 * Helper para criar elementos com HTML seguro
 * @param {string} tag - Tag
 * @param {string} html - HTML (será sanitizado)
 * @param {string} classes - Classes CSS
 * @returns {HTMLElement} Elemento
 */
export function createElementWithHTML(tag, html, classes = '') {
    const element = document.createElement(tag);
    if (classes) element.className = classes;
    setSafeHTML(element, html, { allowHtml: true, sanitize: true });
    return element;
}

