// =================================================================
// MÓDULO: RELATÓRIOS DE MÉTRICAS
// =================================================================

import { performanceMetrics } from './performance-metrics.js';
import { businessMetrics } from './business-metrics.js';
import { userBehaviorAnalyzer } from './user-behavior.js';
import { analytics } from './analytics.js';
import { logger } from './logger.js';

/**
 * Gerenciador de relatórios
 */
class MetricsReports {
    constructor() {
        this.reports = [];
        this.enabled = true;
    }
    
    /**
     * Gera relatório completo
     * @param {Array} sprints - Array de sprints (opcional)
     * @returns {Object} Relatório completo
     */
    generateFullReport(sprints = []) {
        // Calcula métricas de negócio se sprints fornecidas
        if (sprints.length > 0) {
            businessMetrics.calculateAllMetrics(sprints);
        }
        
        const report = {
            timestamp: new Date().toISOString(),
            performance: performanceMetrics.getSummary(),
            business: businessMetrics.getSummary(),
            userBehavior: userBehaviorAnalyzer.getBehaviorStats(),
            analytics: {
                totalEvents: analytics.getEvents().length,
                recentEvents: analytics.getEvents().slice(-10)
            }
        };
        
        this.reports.push(report);
        
        // Mantém apenas últimos 50 relatórios
        if (this.reports.length > 50) {
            this.reports.shift();
        }
        
        logger.info('Relatório completo gerado');
        
        return report;
    }
    
    /**
     * Gera relatório de performance
     * @returns {Object} Relatório de performance
     */
    generatePerformanceReport() {
        return {
            timestamp: new Date().toISOString(),
            metrics: performanceMetrics.getSummary(),
            recommendations: this.getPerformanceRecommendations()
        };
    }
    
    /**
     * Gera relatório de negócio
     * @param {Array} sprints - Array de sprints
     * @returns {Object} Relatório de negócio
     */
    generateBusinessReport(sprints) {
        if (sprints && sprints.length > 0) {
            businessMetrics.calculateAllMetrics(sprints);
        }
        
        return {
            timestamp: new Date().toISOString(),
            metrics: businessMetrics.getSummary(),
            insights: this.getBusinessInsights()
        };
    }
    
    /**
     * Gera relatório de comportamento do usuário
     * @returns {Object} Relatório de comportamento
     */
    generateUserBehaviorReport() {
        return {
            timestamp: new Date().toISOString(),
            stats: userBehaviorAnalyzer.getBehaviorStats(),
            journey: userBehaviorAnalyzer.getUserJourney(),
            pageViews: userBehaviorAnalyzer.pageViews
        };
    }
    
    /**
     * Obtém recomendações de performance
     * @returns {Array} Recomendações
     */
    getPerformanceRecommendations() {
        const metrics = performanceMetrics.getSummary();
        const recommendations = [];
        
        if (metrics.pageLoad > 3000) {
            recommendations.push({
                type: 'warning',
                message: 'Tempo de carregamento de página acima de 3s. Considere otimizar recursos.',
                metric: 'pageLoad',
                value: metrics.pageLoad
            });
        }
        
        if (metrics.largestContentfulPaint > 2500) {
            recommendations.push({
                type: 'warning',
                message: 'LCP acima de 2.5s. Otimize imagens e recursos críticos.',
                metric: 'lcp',
                value: metrics.largestContentfulPaint
            });
        }
        
        if (metrics.cumulativeLayoutShift > 0.1) {
            recommendations.push({
                type: 'warning',
                message: 'CLS acima de 0.1. Evite mudanças de layout durante carregamento.',
                metric: 'cls',
                value: metrics.cumulativeLayoutShift
            });
        }
        
        if (metrics.firstInputDelay > 100) {
            recommendations.push({
                type: 'warning',
                message: 'FID acima de 100ms. Reduza JavaScript bloqueante.',
                metric: 'fid',
                value: metrics.firstInputDelay
            });
        }
        
        if (recommendations.length === 0) {
            recommendations.push({
                type: 'success',
                message: 'Performance dentro dos parâmetros recomendados.'
            });
        }
        
        return recommendations;
    }
    
    /**
     * Obtém insights de negócio
     * @returns {Array} Insights
     */
    getBusinessInsights() {
        const metrics = businessMetrics.getSummary();
        const insights = [];
        
        if (metrics.tasks.completionRate < 50) {
            insights.push({
                type: 'warning',
                message: `Taxa de conclusão de tarefas baixa (${metrics.tasks.completionRate}%). Considere revisar processos.`
            });
        }
        
        if (metrics.scenarios.approvalRate < 70) {
            insights.push({
                type: 'warning',
                message: `Taxa de aprovação de cenários baixa (${metrics.scenarios.approvalRate}%). Revise qualidade dos testes.`
            });
        }
        
        if (metrics.sprints.averageTasks < 3) {
            insights.push({
                type: 'info',
                message: 'Média de tarefas por sprint baixa. Considere adicionar mais tarefas por sprint.'
            });
        }
        
        if (insights.length === 0) {
            insights.push({
                type: 'success',
                message: 'Métricas de negócio dentro dos parâmetros esperados.'
            });
        }
        
        return insights;
    }
    
    /**
     * Exporta relatório para JSON
     * @param {Object} report - Relatório
     * @returns {string} JSON
     */
    exportToJSON(report) {
        return JSON.stringify(report, null, 2);
    }
    
    /**
     * Exporta relatório para CSV
     * @param {Object} report - Relatório
     * @returns {string} CSV
     */
    exportToCSV(report) {
        const lines = [];
        
        // Header
        lines.push('Métrica,Valor,Unidade');
        
        // Performance metrics
        if (report.performance) {
            Object.entries(report.performance).forEach(([key, value]) => {
                if (value !== null && value !== undefined) {
                    lines.push(`Performance.${key},${value},ms`);
                }
            });
        }
        
        // Business metrics
        if (report.business) {
            Object.entries(report.business).forEach(([category, data]) => {
                if (typeof data === 'object') {
                    Object.entries(data).forEach(([key, value]) => {
                        lines.push(`Business.${category}.${key},${value},`);
                    });
                }
            });
        }
        
        return lines.join('\n');
    }
    
    /**
     * Faz download do relatório
     * @param {Object} report - Relatório
     * @param {string} format - Formato ('json' ou 'csv')
     * @param {string} filename - Nome do arquivo (opcional)
     */
    downloadReport(report, format = 'json', filename = null) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const defaultFilename = `metrics-report-${timestamp}.${format}`;
        const finalFilename = filename || defaultFilename;
        
        let content, mimeType;
        
        if (format === 'json') {
            content = this.exportToJSON(report);
            mimeType = 'application/json';
        } else if (format === 'csv') {
            content = this.exportToCSV(report);
            mimeType = 'text/csv';
        } else {
            throw new Error(`Formato não suportado: ${format}`);
        }
        
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = finalFilename;
        link.click();
        URL.revokeObjectURL(url);
        
        logger.info(`Relatório exportado: ${finalFilename}`);
    }
    
    /**
     * Obtém histórico de relatórios
     * @returns {Array} Relatórios
     */
    getReportHistory() {
        return [...this.reports];
    }
}

// Instância singleton
export const metricsReports = new MetricsReports();

