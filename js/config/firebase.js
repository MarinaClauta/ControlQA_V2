/**
 * Configuração e inicialização do Firebase
 * 
 * Este módulo detecta automaticamente o ambiente (staging ou produção)
 * e inicializa o Firebase com as credenciais apropriadas.
 * 
 * Lógica de detecção de ambiente:
 * - localhost ou 127.0.0.1 → STAGING
 * - Qualquer outro domínio → PRODUÇÃO
 * 
 * Override manual:
 * - localStorage.setItem('firebase_env', 'staging') ou 'prod'
 * - Para remover override: localStorage.removeItem('firebase_env')
 */

// Importa configurações de ambos os ambientes
import { firebaseConfig as stagingConfig } from './firebase.config.staging.js';
import { firebaseConfig as prodConfig } from './firebase.config.prod.js';

/**
 * Detecta o ambiente atual
 * @returns {'staging' | 'prod'} Ambiente detectado
 */
const detectarAmbiente = () => {
    // Verifica se há override manual no localStorage
    const override = localStorage.getItem('firebase_env');
    if (override === 'staging' || override === 'prod') {
        console.log(`🔥 Firebase: Usando ambiente ${override.toUpperCase()} (override manual)`);
        return override;
    }
    
    // Detecta automaticamente baseado no hostname
    const hostname = window.location.hostname;
    const isLocalhost = hostname === 'localhost' || 
                       hostname === '127.0.0.1' || 
                       hostname === '0.0.0.0' ||
                       hostname === '';
    
    // Verifica se é um domínio de staging do Firebase
    const isStagingDomain = hostname.includes('controlqastaging') ||
                           hostname.includes('controlqastaging.web.app') ||
                           hostname.includes('controlqastaging.firebaseapp.com');
    
    const ambiente = (isLocalhost || isStagingDomain) ? 'staging' : 'prod';
    console.log(`🔥 Firebase: Ambiente detectado automaticamente: ${ambiente.toUpperCase()} (${hostname})`);
    
    return ambiente;
};

// Seleciona a configuração baseada no ambiente
const ambiente = detectarAmbiente();
const firebaseConfig = ambiente === 'staging' ? stagingConfig : prodConfig;

// Valida se a configuração de produção foi preenchida
if (ambiente === 'prod' && firebaseConfig.apiKey === 'SUA_API_KEY_AQUI') {
    console.error('⚠️ ATENÇÃO: Configuração de PRODUÇÃO não foi preenchida!');
    console.error('Edite o arquivo js/config/firebase.config.prod.js com as credenciais corretas.');
    throw new Error('Configuração de Firebase de produção não encontrada. Verifique firebase.config.prod.js');
}

// Exporta o ambiente atual para uso em outros módulos (opcional)
export const currentEnvironment = ambiente;

// Importa os módulos do Firebase (SDK Modular v9+)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore, 
    enableIndexedDbPersistence,
    collection,
    onSnapshot,
    query,
    addDoc,
    doc,
    updateDoc,
    deleteDoc,
    getDoc,
    getDocs,
    setDoc,
    enableNetwork,
    where,
    Timestamp,
    disableNetwork
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
    getAuth,
    onAuthStateChanged,
    onIdTokenChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    fetchSignInMethodsForEmail,
    linkWithCredential,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    updateEmail,
    updatePassword,
    EmailAuthProvider,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    confirmPasswordReset,
    verifyPasswordResetCode
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    getStorage,
    ref,
    uploadBytes,
    uploadBytesResumable,
    getDownloadURL,
    deleteObject,
    listAll,
    getMetadata,
    updateMetadata
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";
// Inicializa o Firebase
export const app = initializeApp(firebaseConfig);

// Exporta os serviços do Firebase
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Habilita persistência offline do Firestore
(async () => {
    try {
        await enableIndexedDbPersistence(db);
        // Log removido para manter console limpo
        // console.log('Firestore: Persistência offline habilitada');
    } catch (err) {
        if (err.code === 'failed-precondition') {
            // Log removido para manter console limpo
            // console.warn('Firestore: Múltiplas abas abertas, apenas uma pode ter persistência habilitada');
        } else if (err.code === 'unimplemented') {
            // Log removido para manter console limpo
            // console.warn('Firestore: Persistência offline não suportada neste navegador');
        }
    }
})();

// Configura filtros de console para suprimir erros conhecidos do Firebase
(function() {
    const originalError = console.error;
    console.error = function(...args) {
        const message = args.join(' ');
        // Suprime erros de domínio não autorizado do Firebase
        if (message.includes('auth/unauthorized-domain') || 
            message.includes('Firebase: Error (auth/unauthorized-domain)') ||
            (args[0] && typeof args[0] === 'string' && args[0].includes('unauthorized-domain'))) {
            console.warn('Firebase OAuth: Domínio não autorizado. Use email/senha para login ou configure o domínio no Firebase Console.');
            return;
        }
        // Suprime erros de Cross-Origin-Opener-Policy do Firebase OAuth
        if (message.includes('Cross-Origin-Opener-Policy') || 
            message.includes('window.closed') ||
            message.includes('policy would block') ||
            (args[0] && typeof args[0] === 'string' && 
             (args[0].includes('popup.ts') || args[0].includes('Cross-Origin')))) {
            return;
        }
        // Suprime erros de extensões do navegador (back/forward cache)
        if (message.includes('runtime.lastError') || 
            message.includes('Unchecked runtime.lastError') ||
            message.includes('extension port') ||
            message.includes('message channel is closed') ||
            message.includes('message channel closed') ||
            message.includes('asynchronous response') ||
            message.includes('back/forward cache')) {
            return;
        }
        originalError.apply(console, args);
    };
    
    // Intercepta erros não capturados relacionados ao Firebase OAuth
    window.addEventListener('error', function(e) {
        const message = e.message || '';
        const source = e.filename || e.target?.src || '';
        
        // Suprime erros de domínio não autorizado
        if (message.includes('auth/unauthorized-domain') || 
            message.includes('unauthorized-domain')) {
            e.preventDefault();
            e.stopPropagation();
            return true;
        }
        
        // Suprime erros de Cross-Origin-Opener-Policy do Firebase OAuth
        if (message.includes('Cross-Origin-Opener-Policy') || 
            message.includes('window.closed') ||
            message.includes('policy would block') ||
            source.includes('popup.ts') ||
            (source.includes('firebase') && message.includes('Cross-Origin'))) {
            e.preventDefault();
            e.stopPropagation();
            return true;
        }
        
        // Suprime violações de Permissions Policy
        if (message.includes('Permissions policy violation') ||
            message.includes('[Violation] Permissions policy violation')) {
            e.preventDefault();
            e.stopPropagation();
            return true;
        }
        
        // Suprime erros de extensões do navegador (back/forward cache)
        if (message.includes('runtime.lastError') || 
            message.includes('extension port') ||
            message.includes('message channel is closed') ||
            message.includes('back/forward cache')) {
            e.preventDefault();
            e.stopPropagation();
            return true;
        }
    }, true);
    
    // Intercepta promessas rejeitadas relacionadas ao Firebase OAuth
    window.addEventListener('unhandledrejection', function(e) {
        const message = e.reason?.message || String(e.reason || '');
        if (message.includes('Cross-Origin-Opener-Policy') || 
            message.includes('window.closed') ||
            message.includes('runtime.lastError') ||
            message.includes('Unchecked runtime.lastError') ||
            message.includes('extension port') ||
            message.includes('message channel is closed') ||
            message.includes('message channel closed') ||
            message.includes('asynchronous response')) {
            e.preventDefault();
            return true;
        }
    });
    
    // Intercepta erros de bloqueio por cliente (bloqueadores de anúncios)
    window.addEventListener('error', function(e) {
        const message = e.message || '';
        const source = e.filename || e.target?.src || '';
        
        if (message.includes('ERR_BLOCKED_BY_CLIENT') || 
            message.includes('net::ERR_BLOCKED_BY_CLIENT') ||
            source.includes('firestore.googleapis.com')) {
            // Verifica se é realmente um erro de bloqueio do Firestore
            if (source.includes('firestore.googleapis.com') || 
                message.includes('firestore') ||
                message.includes('webchannel_connection')) {
                console.error('⚠️ ATENÇÃO: Firestore está sendo bloqueado por uma extensão do navegador!');
                console.error('Isso geralmente é causado por bloqueadores de anúncios (AdBlock, uBlock Origin, etc.)');
                console.error('Solução:');
                console.error('1. Desabilite bloqueadores de anúncios para este site');
                console.error('2. Ou adicione uma exceção para: firestore.googleapis.com');
                console.error('3. Ou use o modo de navegação anônima sem extensões');
                // Não previne o erro para que o usuário veja a mensagem
                return false;
            }
        }
    }, true);
    
    // Intercepta promessas rejeitadas relacionadas a bloqueio
    window.addEventListener('unhandledrejection', function(e) {
        const message = e.reason?.message || String(e.reason || '');
        if (message.includes('ERR_BLOCKED_BY_CLIENT') || 
            message.includes('net::ERR_BLOCKED_BY_CLIENT') ||
            message.includes('webchannel_connection') ||
            message.includes('firestore.googleapis.com')) {
            console.error('⚠️ Firestore está sendo bloqueado por extensão do navegador!');
            console.error('Desabilite bloqueadores de anúncios para este site.');
            // Não previne para que o usuário veja a mensagem
            return false;
        }
    });
    
    // Suprime violações de permissões no console
    const originalWarn = console.warn;
    console.warn = function(...args) {
        const message = args.join(' ');
        // Suprime violações de permissões relacionadas a unload
        if ((message.includes('Permissions policy violation') && 
             message.includes('unload')) ||
            message.includes('[Violation] Permissions policy violation: unload')) {
            return;
        }
        // Suprime avisos de Cross-Origin-Opener-Policy do Firebase
        if (message.includes('Cross-Origin-Opener-Policy') ||
            message.includes('window.closed') ||
            message.includes('policy would block the window.closed call')) {
            return;
        }
        // Suprime aviso de deprecação do enableIndexedDbPersistence
        if (message.includes('enableIndexedDbPersistence() will be deprecated') ||
            message.includes('use `FirestoreSettings.cache` instead') ||
            (args[0] && typeof args[0] === 'string' && args[0].includes('enableIndexedDbPersistence'))) {
            return;
        }
        originalWarn.apply(console, args);
    };
})();

// Re-exporta funções do Firestore que serão usadas em outros módulos
export {
    collection,
    onSnapshot,
    query,
    addDoc,
    doc,
    updateDoc,
    deleteDoc,
    getDoc,
    getDocs,
    setDoc,
    enableNetwork,
    where,
    Timestamp,
    disableNetwork
};

// Re-exporta funções do Auth que serão usadas em outros módulos
export {
    onAuthStateChanged,
    onIdTokenChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    fetchSignInMethodsForEmail,
    linkWithCredential,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    updateEmail,
    updatePassword,
    EmailAuthProvider,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    confirmPasswordReset,
    verifyPasswordResetCode
};

// Re-exporta funções do Storage que serão usadas em outros módulos
export {
    ref,
    uploadBytes,
    uploadBytesResumable,
    getDownloadURL,
    deleteObject,
    listAll,
    getMetadata,
    updateMetadata
};

// Realtime Database removido - projeto agora usa apenas Firestore
