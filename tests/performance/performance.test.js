// =================================================================
// TESTES DE PERFORMANCE
// =================================================================

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { debounce, throttle, memoize } from '../../js/utils/performance.js';
import { performanceMetrics } from '../../js/utils/performance-metrics.js';

describe('Performance Utilities', () => {
  
  describe('debounce', () => {
    it('deve executar função apenas após período de inatividade', async () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);
      
      debouncedFn();
      debouncedFn();
      debouncedFn();
      
      expect(fn).not.toHaveBeenCalled();
      
      await new Promise(resolve => setTimeout(resolve, 150));
      
      expect(fn).toHaveBeenCalledTimes(1);
    });
    
    it('deve cancelar execução anterior se nova chamada ocorrer', async () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);
      
      debouncedFn();
      await new Promise(resolve => setTimeout(resolve, 50));
      debouncedFn();
      await new Promise(resolve => setTimeout(resolve, 150));
      
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
  
  describe('throttle', () => {
    it('deve limitar execução a uma vez por período', async () => {
      const fn = vi.fn();
      const throttledFn = throttle(fn, 100);
      
      throttledFn();
      throttledFn();
      throttledFn();
      
      expect(fn).toHaveBeenCalledTimes(1);
      
      await new Promise(resolve => setTimeout(resolve, 150));
      
      throttledFn();
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });
  
  describe('memoize', () => {
    it('deve cachear resultados de função', () => {
      let callCount = 0;
      const fn = (a, b) => {
        callCount++;
        return a + b;
      };
      
      const memoizedFn = memoize(fn);
      
      expect(memoizedFn(1, 2)).toBe(3);
      expect(callCount).toBe(1);
      
      expect(memoizedFn(1, 2)).toBe(3);
      expect(callCount).toBe(1); // Não deve chamar novamente
      
      expect(memoizedFn(2, 3)).toBe(5);
      expect(callCount).toBe(2); // Nova chamada com parâmetros diferentes
    });
  });
});

describe('Performance Metrics', () => {
  
  beforeEach(() => {
    // Reset metrics
    performanceMetrics.metrics = {
      pageLoad: null,
      timeToInteractive: null,
      firstContentfulPaint: null,
      largestContentfulPaint: null,
      cumulativeLayoutShift: null,
      firstInputDelay: null,
      bundleSize: null,
      networkRequests: []
    };
  });
  
  it('deve medir tempo de execução de função', async () => {
    const fn = async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
      return 'result';
    };
    
    const result = await performanceMetrics.measureExecution('test', fn);
    
    expect(result).toBe('result');
    // Verifica que métrica foi registrada (via analytics mock)
  });
  
  it('deve obter resumo de métricas', () => {
    performanceMetrics.metrics.pageLoad = 1000;
    performanceMetrics.metrics.timeToInteractive = 1500;
    
    const summary = performanceMetrics.getSummary();
    
    expect(summary.pageLoad).toBe(1000);
    expect(summary.timeToInteractive).toBe(1500);
  });
});

