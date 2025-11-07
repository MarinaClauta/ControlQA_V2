// Configuração do Firebase
export const firebaseConfig = {
    apiKey: "AIzaSyB565n7VYwyQfOOePqH4Hc02VE5u8NhHZg",
    authDomain: "controlqa-b59fb.firebaseapp.com",
    projectId: "controlqa-b59fb",
    storageBucket: "controlqa-b59fb.firebasestorage.app",
    messagingSenderId: "700814975009",
    appId: "1:700814975009:web:cba2363018515e0c8d8360",
    measurementId: "G-131TRD08BY"
};

// Importa os módulos do Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore, 
    enableIndexedDbPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
    getAuth
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Inicializa o Firebase
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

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
    }, true);
    
    // Intercepta promessas rejeitadas relacionadas ao Firebase OAuth
    window.addEventListener('unhandledrejection', function(e) {
        const message = e.reason?.message || String(e.reason || '');
        if (message.includes('Cross-Origin-Opener-Policy') || 
            message.includes('window.closed')) {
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
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Re-exporta funções do Auth que serão usadas em outros módulos
export {
    onAuthStateChanged,
    onIdTokenChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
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
