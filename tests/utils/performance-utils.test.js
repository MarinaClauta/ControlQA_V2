// =================================================================
// TESTES DE UTILITÁRIOS DE PERFORMANCE
// =================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { debounce, throttle, memoize } from '../../js/utils/performance.js';

describe('Performance Utilities', () => {
  
  beforeEach(() => {
    vi.useFakeTimers();
  });
  
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
  
  describe('debounce', () => {
    it('deve executar função apenas após período de inatividade', () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);
      
      debouncedFn();
      debouncedFn();
      debouncedFn();
      
      expect(fn).not.toHaveBeenCalled();
      
      vi.advanceTimersByTime(150);
      
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
  
  describe('throttle', () => {
    it('deve limitar execução a uma vez por período', () => {
      const fn = vi.fn();
      const throttledFn = throttle(fn, 100);
      
      throttledFn();
      throttledFn();
      throttledFn();
      
      expect(fn).toHaveBeenCalledTimes(1);
      
      vi.advanceTimersByTime(150);
      
      throttledFn();
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });
  
  describe('memoize', () => {
    it('deve cachear resultados', () => {
      let callCount = 0;
      const fn = (a, b) => {
        callCount++;
        return a + b;
      };
      
      const memoizedFn = memoize(fn);
      
      expect(memoizedFn(1, 2)).toBe(3);
      expect(callCount).toBe(1);
      
      expect(memoizedFn(1, 2)).toBe(3);
      expect(callCount).toBe(1);
    });
  });
});

