// =================================================================
// ARQUIVO PRINCIPAL DA APLICAÇÃO
// =================================================================

// Importa configurações
import { db, auth } from './config/firebase.js';
import { SPRINT_COLLECTION, USERS_COLLECTION, TEAMS_COLLECTION, LOGS_COLLECTION, DOCUMENTS_COLLECTION, BIBLIOTECAS_COLLECTION, TIPTAP_DOCUMENTS_COLLECTION, TIPTAP_FOLDERS_COLLECTION, STATUS_MAP } from './config/constants.js';

// Importa serviços
import { firestoreService } from './services/FirestoreService.js';
import { authService } from './services/AuthService.js';

// Importa estado
import { appState } from './state/AppState.js';

// Importa utilitários
import { gerarId, escapeHtml, sanitizeFileName, escapeCsvField } from './utils/helpers.js';
import { validarEmail, validarSenha, validarConfirmacaoEmail, validarConfirmacaoSenha, validarFormatoEmail, atendeRequisitos } from './utils/validators.js';

// Exporta tudo para uso global (compatibilidade com script.js)
window.firebaseConfig = { db, auth };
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
    db,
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

