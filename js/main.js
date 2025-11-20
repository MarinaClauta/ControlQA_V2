// Ponto de entrada principal da aplicação
import { appState } from './state/AppState.js';
import { initFirestoreService } from './services/FirestoreService.js';
import { initAuthService } from './services/AuthService.js';
import { initSprintService } from './services/SprintService.js';
import { initSharingService } from './services/SharingService.js';

// Inicializa serviços
// MIGRAÇÃO: Agora usando Firestore ao invés de Realtime Database
const firestoreService = initFirestoreService(appState);
const authService = initAuthService(appState, firestoreService, (user) => {
    // Callback quando o usuário muda
    // Log removido para evitar duplicação (o script.js já tem seu próprio listener)
    // if (user) {
    //     console.log('Usuário autenticado:', user.email);
    // } else {
    //     console.log('Usuário desautenticado');
    // }
});
const sprintService = initSprintService(appState, firestoreService);
const sharingService = initSharingService(appState, firestoreService);

// Exporta instâncias para uso global (compatibilidade com código legado)
window.appState = appState;
window.firestoreService = firestoreService;
// Mantém realtimeDatabaseService para compatibilidade (mas agora aponta para firestoreService)
window.realtimeDatabaseService = firestoreService;
window.authService = authService;
window.sprintService = sprintService;
window.sharingService = sharingService;

// Aguarda DOM estar pronto antes de inicializar o resto da aplicação
// Log removido para manter console limpo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // Aplicação inicializada
    });
} else {
    // Aplicação inicializada
}

