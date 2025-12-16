// =================================================================
// UTILITÁRIOS: AUDITORIA DE AÇÕES CRÍTICAS
// =================================================================

import { logger } from './logger.js';

/**
 * Tipos de ações auditáveis
 */
export const AuditActionType = {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    SHARE: 'share',
    UNSHARE: 'unshare',
    TRANSFER: 'transfer',
    LOGIN: 'login',
    LOGOUT: 'logout',
    PASSWORD_CHANGE: 'password_change',
    EMAIL_CHANGE: 'email_change',
    EXPORT: 'export',
    IMPORT: 'import'
};

/**
 * Níveis de criticidade
 */
export const AuditSeverity = {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    CRITICAL: 'critical'
};

/**
 * Logger de auditoria
 */
export class AuditLogger {
    constructor(options = {}) {
        this.enabled = options.enabled !== false;
        this.logToConsole = options.logToConsole !== false;
        this.logToStorage = options.logToStorage !== false;
        this.maxLogs = options.maxLogs || 1000;
        this.storageKey = options.storageKey || 'controlqa_audit_logs';
    }
    
    /**
     * Registra ação auditável
     * @param {Object} action - Dados da ação
     * @param {string} action.type - Tipo da ação (AuditActionType)
     * @param {string} action.resource - Recurso afetado (ex: 'sprint', 'tarefa')
     * @param {string} action.resourceId - ID do recurso
     * @param {string} action.userId - ID do usuário
     * @param {string} action.userEmail - Email do usuário
     * @param {string} action.severity - Nível de criticidade (AuditSeverity)
     * @param {Object} action.details - Detalhes adicionais
     * @param {string} action.ipAddress - Endereço IP (se disponível)
     * @param {string} action.userAgent - User agent (se disponível)
     */
    async log(action) {
        if (!this.enabled) return;
        
        const auditEntry = {
            id: this.generateId(),
            timestamp: new Date().toISOString(),
            type: action.type,
            resource: action.resource,
            resourceId: action.resourceId,
            userId: action.userId,
            userEmail: action.userEmail,
            severity: action.severity || AuditSeverity.MEDIUM,
            details: action.details || {},
            ipAddress: action.ipAddress || null,
            userAgent: action.userAgent || navigator.userAgent,
            sessionId: this.getSessionId()
        };
        
        // Log no console se habilitado
        if (this.logToConsole) {
            const severityIcon = this.getSeverityIcon(auditEntry.severity);
            console.log(
                `${severityIcon} [AUDIT] ${auditEntry.type.toUpperCase()}`,
                auditEntry
            );
        }
        
        // Log estruturado
        logger.info('Audit log', auditEntry);
        
        // Armazena se habilitado
        if (this.logToStorage) {
            this.storeLog(auditEntry);
        }
        
        // Envia para servidor se configurado (futuro: Cloud Functions)
        // await this.sendToServer(auditEntry);
        
        return auditEntry;
    }
    
    /**
     * Gera ID único
     */
    generateId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    
    /**
     * Obtém ID da sessão
     */
    getSessionId() {
        let sessionId = sessionStorage.getItem('controlqa_session_id');
        if (!sessionId) {
            sessionId = this.generateId();
            sessionStorage.setItem('controlqa_session_id', sessionId);
        }
        return sessionId;
    }
    
    /**
     * Obtém ícone de severidade
     */
    getSeverityIcon(severity) {
        const icons = {
            [AuditSeverity.LOW]: '🔵',
            [AuditSeverity.MEDIUM]: '🟡',
            [AuditSeverity.HIGH]: '🟠',
            [AuditSeverity.CRITICAL]: '🔴'
        };
        return icons[severity] || '⚪';
    }
    
    /**
     * Armazena log
     */
    storeLog(entry) {
        try {
            const logs = this.getStoredLogs();
            logs.push(entry);
            
            // Limita quantidade de logs
            if (logs.length > this.maxLogs) {
                logs.shift(); // Remove mais antigo
            }
            
            localStorage.setItem(this.storageKey, JSON.stringify(logs));
        } catch (error) {
            console.error('Erro ao armazenar log de auditoria:', error);
        }
    }
    
    /**
     * Obtém logs armazenados
     */
    getStoredLogs() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Erro ao ler logs de auditoria:', error);
            return [];
        }
    }
    
    /**
     * Obtém logs filtrados
     * @param {Object} filters - Filtros
     * @returns {Array} Logs filtrados
     */
    getLogs(filters = {}) {
        const logs = this.getStoredLogs();
        
        return logs.filter(log => {
            if (filters.type && log.type !== filters.type) return false;
            if (filters.userId && log.userId !== filters.userId) return false;
            if (filters.resource && log.resource !== filters.resource) return false;
            if (filters.resourceId && log.resourceId !== filters.resourceId) return false;
            if (filters.severity && log.severity !== filters.severity) return false;
            if (filters.startDate && log.timestamp < filters.startDate) return false;
            if (filters.endDate && log.timestamp > filters.endDate) return false;
            
            return true;
        });
    }
    
    /**
     * Exporta logs
     * @param {Object} filters - Filtros
     * @returns {string} CSV dos logs
     */
    exportLogs(filters = {}) {
        const logs = this.getLogs(filters);
        
        const headers = ['ID', 'Timestamp', 'Type', 'Resource', 'Resource ID', 'User ID', 'User Email', 'Severity', 'Details'];
        const rows = logs.map(log => [
            log.id,
            log.timestamp,
            log.type,
            log.resource,
            log.resourceId || '',
            log.userId,
            log.userEmail || '',
            log.severity,
            JSON.stringify(log.details)
        ]);
        
        const csv = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
        
        return csv;
    }
    
    /**
     * Limpa logs antigos
     * @param {number} daysToKeep - Dias para manter
     */
    clearOldLogs(daysToKeep = 30) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
        
        const logs = this.getStoredLogs();
        const filtered = logs.filter(log => new Date(log.timestamp) > cutoffDate);
        
        localStorage.setItem(this.storageKey, JSON.stringify(filtered));
    }
}

/**
 * Instância singleton global
 */
export const auditLogger = new AuditLogger({
    enabled: true,
    logToConsole: true,
    logToStorage: true,
    maxLogs: 1000
});

/**
 * Helper para registrar ações críticas
 * @param {Object} action - Dados da ação
 */
export async function auditAction(action) {
    // Obtém informações do usuário atual
    const currentUser = window.authService?.currentUser || window.currentUser;
    const userProfile = window.appState?.currentUserProfile;
    
    return auditLogger.log({
        ...action,
        userId: currentUser?.uid || 'unknown',
        userEmail: currentUser?.email || userProfile?.email || 'unknown'
    });
}

