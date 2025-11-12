// Constantes de coleções do Firestore
export const SPRINT_COLLECTION = 'sprints';
export const USERS_COLLECTION = 'users';
export const TEAMS_COLLECTION = 'teams';
export const LOGS_COLLECTION = 'logs';
export const DOCUMENTS_COLLECTION = 'documents';
export const BIBLIOTECAS_COLLECTION = 'bibliotecas';
export const TIPTAP_DOCUMENTS_COLLECTION = 'tiptap-documents';
export const TIPTAP_FOLDERS_COLLECTION = 'tiptap-folders';

// Mapa de status para cenários
export const STATUS_MAP = {
    'Pendente': { label: 'Pendente', color: 'bg-gray-400', text: 'text-gray-800', border: 'border-gray-500' },
    'Aprovado': { label: 'Aprovado', color: 'bg-green-500', text: 'text-green-800', border: 'border-green-500' },
    'Falhou':   { label: 'Falhou',   color: 'bg-red-500',   text: 'text-red-800',   border: 'border-red-500' },
};

// Email de suporte para solicitação de registro
export const SUPPORT_EMAIL = 'ninaoliveira94@gmail.com';