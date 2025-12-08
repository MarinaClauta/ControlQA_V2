// =================================================================
// TESTES DE SEGURANÇA
// =================================================================

import { describe, it, expect } from 'vitest';
import { escapeHtml, sanitizeInput, sanitizeString } from '../../js/utils/security.js';
import { setSafeHTML, sanitizeHTML } from '../../js/utils/safe-html.js';

describe('Security Utilities', () => {
  
  describe('escapeHtml', () => {
    it('deve escapar caracteres HTML perigosos', () => {
      expect(escapeHtml('<script>alert("XSS")</script>')).toBe('&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;');
      expect(escapeHtml('<div>Test</div>')).toBe('&lt;div&gt;Test&lt;/div&gt;');
      expect(escapeHtml('&')).toBe('&amp;');
      expect(escapeHtml('"')).toBe('&quot;');
      expect(escapeHtml("'")).toBe('&#39;');
    });
    
    it('deve retornar string vazia para valores null/undefined', () => {
      expect(escapeHtml(null)).toBe('');
      expect(escapeHtml(undefined)).toBe('');
      expect(escapeHtml('')).toBe('');
    });
  });
  
  describe('sanitizeInput', () => {
    it('deve sanitizar input removendo HTML por padrão', () => {
      const input = '<script>alert("XSS")</script>Hello';
      const sanitized = sanitizeInput(input);
      
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).toContain('Hello');
    });
    
    it('deve limitar comprimento quando especificado', () => {
      const input = 'A'.repeat(200);
      const sanitized = sanitizeInput(input, { maxLength: 100 });
      
      expect(sanitized.length).toBeLessThanOrEqual(100);
    });
    
    it('deve remover espaços quando trim=true', () => {
      const input = '  Hello World  ';
      const sanitized = sanitizeInput(input, { trim: true });
      
      expect(sanitized).toBe('Hello World');
    });
  });
  
  describe('sanitizeString', () => {
    it('deve sanitizar string removendo caracteres perigosos', () => {
      const input = '<script>alert("XSS")</script>';
      const sanitized = sanitizeString(input);
      
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('</script>');
    });
  });
  
  describe('setSafeHTML', () => {
    it('deve definir HTML de forma segura', () => {
      const element = document.createElement('div');
      const html = '<p>Safe HTML</p>';
      
      setSafeHTML(element, html, { allowHtml: true, sanitize: true });
      
      expect(element.innerHTML).toContain('Safe HTML');
      expect(element.querySelector('p')).toBeTruthy();
    });
    
    it('deve sanitizar HTML perigoso', () => {
      const element = document.createElement('div');
      const html = '<script>alert("XSS")</script><p>Safe</p>';
      
      setSafeHTML(element, html);
      
      expect(element.innerHTML).not.toContain('<script>');
      expect(element.innerHTML).toContain('Safe');
    });
  });
  
  describe('sanitizeHTML', () => {
    it('deve remover scripts e event handlers', () => {
      const html = '<div onclick="alert(1)"><script>alert("XSS")</script>Safe</div>';
      const sanitized = sanitizeHTML(html);
      
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('onclick');
      expect(sanitized).toContain('Safe');
    });
  });
});

