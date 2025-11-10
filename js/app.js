// =================================================================
// ARQUIVO PRINCIPAL DA APLICAÇÃO
// =================================================================

// Importa configurações
import { auth, realtimeDb } from './config/firebase.js';
import { SPRINT_COLLECTION, USERS_COLLECTION, TEAMS_COLLECTION, LOGS_COLLECTION, DOCUMENTS_COLLECTION, BIBLIOTECAS_COLLECTION, TIPTAP_DOCUMENTS_COLLECTION, TIPTAP_FOLDERS_COLLECTION, STATUS_MAP } from './config/constants.js';

// Importa serviços
// Usa o serviço do window que já foi inicializado no main.js (compatibilidade)
const firestoreService = window.firestoreService || window.realtimeDatabaseService;
const authService = window.authService;

// Importa estado
import { appState } from './state/AppState.js';

// Importa utilitários
import { gerarId, escapeHtml, sanitizeFileName, escapeCsvField } from './utils/helpers.js';
import { validarEmail, validarSenha, validarConfirmacaoEmail, validarConfirmacaoSenha, validarFormatoEmail, atendeRequisitos } from './utils/validators.js';

// Exporta tudo para uso global (compatibilidade com script.js)
// Mantém 'db' para compatibilidade, mas agora aponta para realtimeDb
window.firebaseConfig = { db: realtimeDb, auth };
window.constants = {
    SPRINT_COLLECTION,
    USERS_COLLECTION,
    TEAMS_COLLECTION,
    LOGS_COLLECTION,
    DOCUMENTS_COLLECTION,
    BIBLIOTECAS_COLLECTION,
    TIPTAP_DOCUMENTS_COLLECTION,
    TIPTAP_FOLDERS_COLLECTION,
    STATUS_MAP
};
window.services = {
    firestore: firestoreService,
    auth: authService
};
window.appState = appState;
window.utils = {
    gerarId,
    escapeHtml,
    sanitizeFileName,
    escapeCsvField
};
window.validators = {
    validarEmail,
    validarSenha,
    validarConfirmacaoEmail,
    validarConfirmacaoSenha,
    validarFormatoEmail,
    atendeRequisitos
};

// Exporta também como módulos ES6
export {
    realtimeDb as db,
    auth,
    SPRINT_COLLECTION,
    USERS_COLLECTION,
    TEAMS_COLLECTION,
    LOGS_COLLECTION,
    DOCUMENTS_COLLECTION,
    BIBLIOTECAS_COLLECTION,
    TIPTAP_DOCUMENTS_COLLECTION,
    TIPTAP_FOLDERS_COLLECTION,
    STATUS_MAP,
    firestoreService,
    authService,
    appState,
    gerarId,
    escapeHtml,
    sanitizeFileName,
    escapeCsvField,
    validarEmail,
    validarSenha,
    validarConfirmacaoEmail,
    validarConfirmacaoSenha,
    validarFormatoEmail,
    atendeRequisitos
};

