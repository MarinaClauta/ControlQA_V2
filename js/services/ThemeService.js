// =================================================================
// SERVIÇO DE GERENCIAMENTO DE TEMA
// =================================================================

import { USERS_COLLECTION } from '../config/constants.js';

/**
 * Serviço para gerenciar tema claro/escuro da aplicação
 */
export class ThemeService {
    constructor(appState, firestoreService) {
        this.appState = appState;
        this.firestoreService = firestoreService;
        this.currentTheme = 'light'; // Tema padrão
        this.listeners = []; // Listeners para mudanças de tema
    }

    /**
     * Inicializa o serviço de tema
     * Carrega preferência do localStorage ou Firestore
     */
    async init() {
        try {
            // Tenta carregar do localStorage primeiro (mais rápido)
            const localTheme = localStorage.getItem('controlqa_theme');
            if (localTheme && (localTheme === 'light' || localTheme === 'dark')) {
                this.currentTheme = localTheme;
                this.applyTheme(localTheme);
            } else {
                // Se não houver no localStorage, tenta carregar do Firestore
                await this.loadFromFirestore();
            }
        } catch (error) {
            console.warn('Erro ao inicializar tema:', error);
            // Usa tema padrão em caso de erro
            this.currentTheme = 'light';
            this.applyTheme('light');
        }
    }

    /**
     * Define o tema atual
     * @param {string} theme - 'light' ou 'dark'
     */
    async setTheme(theme) {
        if (theme !== 'light' && theme !== 'dark') {
            console.warn(`Tema inválido: ${theme}. Usando 'light' como padrão.`);
            theme = 'light';
        }

        this.currentTheme = theme;
        this.applyTheme(theme);
        
        // Salva no localStorage imediatamente
        localStorage.setItem('controlqa_theme', theme);
        
        // Atualiza AppState
        if (this.appState) {
            this.appState.currentTheme = theme;
        }

        // Notifica listeners
        this.notifyListeners(theme);

        // Sincroniza com Firestore (se usuário estiver autenticado)
        if (this.appState && this.appState.currentUser) {
            try {
                await this.syncWithFirestore(theme);
            } catch (error) {
                console.warn('Erro ao sincronizar tema com Firestore:', error);
                // Não falha se não conseguir sincronizar com Firestore
            }
        }
    }

    /**
     * Alterna entre tema claro e escuro
     */
    async toggleTheme() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        await this.setTheme(newTheme);
    }

    /**
     * Retorna o tema atual
     * @returns {string} 'light' ou 'dark'
     */
    getTheme() {
        return this.currentTheme;
    }

    /**
     * Aplica o tema ao DOM
     * @param {string} theme - 'light' ou 'dark'
     */
    applyTheme(theme) {
        const html = document.documentElement;
        
        // Remove classes anteriores
        html.classList.remove('light', 'dark');
        
        // Adiciona classe do tema e atributo data-theme
        // A classe 'dark' é necessária para o Tailwind CSS darkMode: 'class'
        // Quando theme === 'dark', a classe 'dark' será adicionada
        // Quando theme === 'light', não adiciona classe 'dark' (comportamento padrão do Tailwind)
        if (theme === 'dark') {
            html.classList.add('dark');
        }
        // Não precisa adicionar 'light' explicitamente - Tailwind funciona sem ela
        
        html.setAttribute('data-theme', theme);
    }

    /**
     * Sincroniza preferência de tema com Firestore
     * @param {string} theme - 'light' ou 'dark'
     */
    async syncWithFirestore(theme) {
        if (!this.firestoreService || !this.appState || !this.appState.currentUser) {
            return;
        }

        const userId = this.appState.currentUser.uid;
        if (!userId) {
            return;
        }

        try {
            // Busca perfil atual do usuário
            const userProfile = await this.firestoreService.get(USERS_COLLECTION, userId);
            
            // Prepara dados de preferências
            const preferences = userProfile?.preferences || {};
            preferences.theme = theme;

            // Atualiza ou cria o perfil com preferências
            if (userProfile) {
                await this.firestoreService.update(USERS_COLLECTION, userId, {
                    preferences: preferences
                });
            } else {
                // Se o perfil não existe, cria um básico
                await this.firestoreService.set(USERS_COLLECTION, userId, {
                    uid: userId,
                    email: this.appState.currentUser.email || '',
                    displayName: this.appState.currentUser.displayName || '',
                    preferences: preferences
                });
            }
        } catch (error) {
            console.warn('Erro ao sincronizar tema com Firestore:', error);
            throw error;
        }
    }

    /**
     * Carrega preferência de tema do Firestore
     */
    async loadFromFirestore() {
        if (!this.firestoreService || !this.appState || !this.appState.currentUser) {
            // Se não houver usuário autenticado, usa tema padrão
            this.currentTheme = 'light';
            this.applyTheme('light');
            return;
        }

        const userId = this.appState.currentUser.uid;
        if (!userId) {
            this.currentTheme = 'light';
            this.applyTheme('light');
            return;
        }

        try {
            const userProfile = await this.firestoreService.get(USERS_COLLECTION, userId);
            
            if (userProfile && userProfile.preferences && userProfile.preferences.theme) {
                const theme = userProfile.preferences.theme;
                if (theme === 'light' || theme === 'dark') {
                    this.currentTheme = theme;
                    this.applyTheme(theme);
                    // Atualiza localStorage também
                    localStorage.setItem('controlqa_theme', theme);
                    return;
                }
            }
            
            // Se não houver preferência no Firestore, usa padrão
            this.currentTheme = 'light';
            this.applyTheme('light');
        } catch (error) {
            console.warn('Erro ao carregar tema do Firestore:', error);
            // Em caso de erro, usa tema padrão
            this.currentTheme = 'light';
            this.applyTheme('light');
        }
    }

    /**
     * Adiciona um listener para mudanças de tema
     * @param {Function} callback - Função chamada quando o tema muda
     * @returns {Function} Função para remover o listener
     */
    onThemeChange(callback) {
        if (typeof callback !== 'function') {
            throw new Error('Callback deve ser uma função');
        }

        this.listeners.push(callback);

        // Retorna função para remover listener
        return () => {
            const index = this.listeners.indexOf(callback);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    /**
     * Notifica todos os listeners sobre mudança de tema
     * @param {string} theme - Novo tema
     */
    notifyListeners(theme) {
        this.listeners.forEach(callback => {
            try {
                callback(theme);
            } catch (error) {
                console.error('Erro ao executar listener de tema:', error);
            }
        });
    }
}

/**
 * Inicializa o ThemeService
 * @param {AppState} appState - Instância do AppState
 * @param {FirestoreService} firestoreService - Instância do FirestoreService
 * @returns {ThemeService} Instância do ThemeService
 */
export function initThemeService(appState, firestoreService) {
    const themeService = new ThemeService(appState, firestoreService);
    
    // Inicializa assincronamente
    themeService.init().catch(error => {
        console.error('Erro ao inicializar ThemeService:', error);
    });
    
    return themeService;
}

