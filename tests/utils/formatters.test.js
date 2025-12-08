// =================================================================
// TESTES DE FORMATADORES
// =================================================================

import { describe, it, expect } from 'vitest';
import {
  formatDate,
  formatNumber,
  formatPercent,
  formatFileSize,
  formatDuration,
  truncateText,
  capitalize
} from '../../js/utils/formatters.js';

describe('Formatters', () => {
  
  describe('formatDate', () => {
    it('deve formatar data corretamente', () => {
      const date = new Date('2025-01-15T10:30:00');
      const formatted = formatDate(date);
      
      expect(formatted).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });
    
    it('deve formatar string de data', () => {
      const dateStr = '2025-01-15T10:30:00';
      const formatted = formatDate(dateStr);
      
      expect(formatted).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });
  });
  
  describe('formatNumber', () => {
    it('deve formatar números com separador de milhares', () => {
      expect(formatNumber(1000)).toBe('1.000');
      expect(formatNumber(1234567)).toBe('1.234.567');
    });
    
    it('deve formatar números decimais', () => {
      expect(formatNumber(1234.56)).toContain('1.234');
      expect(formatNumber(1234.56)).toContain('56');
    });
  });
  
  describe('formatPercent', () => {
    it('deve formatar percentual', () => {
      expect(formatPercent(0.5)).toBe('50%');
      expect(formatPercent(0.123)).toBe('12,3%');
      expect(formatPercent(1)).toBe('100%');
    });
  });
  
  describe('formatFileSize', () => {
    it('deve formatar tamanho de arquivo em bytes', () => {
      expect(formatFileSize(1024)).toBe('1 KB');
      expect(formatFileSize(1048576)).toBe('1 MB');
      expect(formatFileSize(1073741824)).toBe('1 GB');
    });
    
    it('deve formatar bytes pequenos', () => {
      expect(formatFileSize(500)).toBe('500 B');
    });
  });
  
  describe('formatDuration', () => {
    it('deve formatar duração em segundos', () => {
      const result = formatDuration(90);
      expect(result).toContain('1');
      expect(result).toContain('30');
    });
    
    it('deve formatar duração em minutos', () => {
      // 3600 segundos = 60 minutos = 1 hora
      // O resultado deve ser "1h 0m" que representa 60 minutos
      const result = formatDuration(3600);
      expect(result).toBe('1h 0m');
    });
  });
  
  describe('truncateText', () => {
    it('deve truncar texto longo', () => {
      const longText = 'A'.repeat(100);
      const truncated = truncateText(longText, 50);
      
      expect(truncated.length).toBeLessThanOrEqual(53); // 50 + '...'
      expect(truncated).toContain('...');
    });
    
    it('não deve truncar texto curto', () => {
      const shortText = 'Hello';
      const truncated = truncateText(shortText, 50);
      
      expect(truncated).toBe(shortText);
      expect(truncated).not.toContain('...');
    });
  });
  
  describe('capitalize', () => {
    it('deve capitalizar primeira letra', () => {
      expect(capitalize('hello')).toBe('Hello');
      expect(capitalize('HELLO')).toBe('Hello');
      expect(capitalize('hello world')).toBe('Hello world');
    });
  });
});

