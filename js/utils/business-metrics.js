// =================================================================
// MÓDULO: MÉTRICAS DE NEGÓCIO
// =================================================================

import { analytics, AnalyticsEvents } from './analytics.js';
import { logger } from './logger.js';

/**
 * Métricas de negócio
 */
class BusinessMetrics {
    constructor() {
        this.metrics = {
            sprints: {
                total: 0,
                active: 0,
                completed: 0,
                averageTasks: 0,
                averageScenarios: 0
            },
            tasks: {
                total: 0,
                pending: 0,
                inProgress: 0,
                completed: 0
            },
            scenarios: {
                total: 0,
                pending: 0,
                approved: 0,
                failed: 0,
                averageExecutionTime: 0
            },
            users: {
                total: 0,
                active: 0,
                new: 0
            },
            engagement: {
                dailyActiveUsers: 0,
                weeklyActiveUsers: 0,
                monthlyActiveUsers: 0,
                averageSessionDuration: 0
            }
        };
        this.enabled = true;
    }
    
    /**
     * Calcula métricas de sprints
     * @param {Array} sprints - Array de sprints
     */
    calculateSprintMetrics(sprints) {
        if (!sprints || !Array.isArray(sprints)) return;
        
        const activeSprints = sprints.filter(s => !s.excluida);
        const totalTasks = activeSprints.reduce((sum, s) => {
            return sum + (s.tarefas?.length || 0);
        }, 0);
        const totalScenarios = activeSprints.reduce((sum, s) => {
            return sum + (s.tarefas?.reduce((tSum, t) => {
                return tSum + (t.cenarios?.length || 0);
            }, 0) || 0);
        }, 0);
        
        this.metrics.sprints = {
            total: sprints.length,
            active: activeSprints.length,
            completed: sprints.filter(s => s.excluida).length,
            averageTasks: activeSprints.length > 0 ? totalTasks / activeSprints.length : 0,
            averageScenarios: activeSprints.length > 0 ? totalScenarios / activeSprints.length : 0
        };
        
        // Rastreia no analytics
        analytics.track('business_metric', {
            type: 'sprints',
            ...this.metrics.sprints
        });
    }
    
    /**
     * Calcula métricas de tarefas
     * @param {Array} sprints - Array de sprints
     */
    calculateTaskMetrics(sprints) {
        if (!sprints || !Array.isArray(sprints)) return;
        
        const activeSprints = sprints.filter(s => !s.excluida);
        const allTasks = activeSprints.flatMap(s => s.tarefas || []);
        
        const pending = allTasks.filter(t => !t.status || t.status === 'pendente').length;
        const inProgress = allTasks.filter(t => t.status === 'em_andamento').length;
        const completed = allTasks.filter(t => t.status === 'concluida').length;
        
        this.metrics.tasks = {
            total: allTasks.length,
            pending,
            inProgress,
            completed
        };
        
        analytics.track('business_metric', {
            type: 'tasks',
            ...this.metrics.tasks
        });
    }
    
    /**
     * Calcula métricas de cenários
     * @param {Array} sprints - Array de sprints
     */
    calculateScenarioMetrics(sprints) {
        if (!sprints || !Array.isArray(sprints)) return;
        
        const activeSprints = sprints.filter(s => !s.excluida);
        const allScenarios = activeSprints.flatMap(s => 
            (s.tarefas || []).flatMap(t => t.cenarios || [])
        );
        
        const pending = allScenarios.filter(c => !c.status || c.status === 'pendente').length;
        const approved = allScenarios.filter(c => c.status === 'aprovado').length;
        const failed = allScenarios.filter(c => c.status === 'falhou').length;
        
        this.metrics.scenarios = {
            total: allScenarios.length,
            pending,
            approved,
            failed,
            averageExecutionTime: 0 // Seria calculado com dados reais de execução
        };
        
        analytics.track('business_metric', {
            type: 'scenarios',
            ...this.metrics.scenarios
        });
    }
    
    /**
     * Calcula todas as métricas de negócio
     * @param {Array} sprints - Array de sprints
     */
    calculateAllMetrics(sprints) {
        this.calculateSprintMetrics(sprints);
        this.calculateTaskMetrics(sprints);
        this.calculateScenarioMetrics(sprints);
        
        logger.debug('Métricas de negócio calculadas', this.metrics);
    }
    
    /**
     * Obtém métricas calculadas
     * @returns {Object} Métricas
     */
    getMetrics() {
        return { ...this.metrics };
    }
    
    /**
     * Obtém resumo das métricas
     * @returns {Object} Resumo
     */
    getSummary() {
        return {
            sprints: {
                total: this.metrics.sprints.total,
                active: this.metrics.sprints.active,
                averageTasks: Math.round(this.metrics.sprints.averageTasks * 10) / 10,
                averageScenarios: Math.round(this.metrics.sprints.averageScenarios * 10) / 10
            },
            tasks: {
                total: this.metrics.tasks.total,
                pending: this.metrics.tasks.pending,
                inProgress: this.metrics.tasks.inProgress,
                completed: this.metrics.tasks.completed,
                completionRate: this.metrics.tasks.total > 0 
                    ? Math.round((this.metrics.tasks.completed / this.metrics.tasks.total) * 100) 
                    : 0
            },
            scenarios: {
                total: this.metrics.scenarios.total,
                pending: this.metrics.scenarios.pending,
                approved: this.metrics.scenarios.approved,
                failed: this.metrics.scenarios.failed,
                approvalRate: this.metrics.scenarios.total > 0 
                    ? Math.round((this.metrics.scenarios.approved / this.metrics.scenarios.total) * 100) 
                    : 0
            }
        };
    }
    
    /**
     * Exporta métricas para JSON
     * @returns {string} JSON das métricas
     */
    exportToJSON() {
        return JSON.stringify(this.metrics, null, 2);
    }
}

// Instância singleton
export const businessMetrics = new BusinessMetrics();

