import { describe, it, expect, beforeEach } from 'vitest';

// Versões locais das funções para teste (baseadas na implementação em script.js)
let idCounters = {};
let lastDateStr = '';

const gerarId = (prefixo = 'ID') => {
  const hoje = new Date();
  const dataStr = hoje.toISOString().slice(0, 10).replace(/-/g, '');
  const horaMin = hoje.toTimeString().slice(0, 5).replace(':', '');
  
  if (dataStr !== lastDateStr) {
    idCounters = {};
    lastDateStr = dataStr;
  }
  
  if (!idCounters[prefixo]) idCounters[prefixo] = 0;
  idCounters[prefixo]++;
  
  const sequencial = String(idCounters[prefixo]).padStart(3, '0');
  return `${prefixo}-${dataStr}-${sequencial}`;
};

const escapeHtml = (text) => {
  if (text === null || text === undefined) return '';
  if (!text) return '';
  
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
};

const sanitizeFileName = (texto) => {
  if (!texto) return '';
  return texto
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/_/g, '-')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
};

describe('Funções Utilitárias', () => {
  
  beforeEach(() => {
    // Reset contadores antes de cada teste
    idCounters = {};
    lastDateStr = '';
  });

  describe('gerarId', () => {
    it('deve gerar um ID com formato correto', () => {
      const id = gerarId('TEST');
      expect(id).toMatch(/^TEST-\d{8}-\d{3}$/);
    });

    it('deve gerar IDs sequenciais para o mesmo prefixo', () => {
      const id1 = gerarId('T');
      const id2 = gerarId('T');
      expect(id1).not.toBe(id2);
    });

    it('deve gerar IDs diferentes para prefixos diferentes', () => {
      const id1 = gerarId('T');
      const id2 = gerarId('CT');
      expect(id1).not.toBe(id2);
      expect(id1.startsWith('T-')).toBe(true);
      expect(id2.startsWith('CT-')).toBe(true);
    });

    it('deve aceitar prefixo padrão quando não fornecido', () => {
      const id = gerarId();
      expect(id).toMatch(/^ID-\d{8}-\d{3}$/);
    });
  });

  describe('escapeHtml', () => {
    it('deve escapar caracteres HTML especiais', () => {
      expect(escapeHtml('<script>alert("xss")</script>')).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
      expect(escapeHtml('Test & Test')).toBe('Test &amp; Test');
    });

    it('deve retornar string vazia para valores null ou undefined', () => {
      expect(escapeHtml(null)).toBe('');
      expect(escapeHtml(undefined)).toBe('');
    });

    it('deve retornar string vazia para string vazia', () => {
      expect(escapeHtml('')).toBe('');
    });

    it('deve manter texto normal sem alterações', () => {
      expect(escapeHtml('Texto normal 123')).toBe('Texto normal 123');
    });
  });

  describe('sanitizeFileName', () => {
    it('deve remover acentos', () => {
      expect(sanitizeFileName('São Paulo')).toBe('sao-paulo');
      expect(sanitizeFileName('Ação')).toBe('acao');
    });

    it('deve remover caracteres especiais perigosos', () => {
      const result = sanitizeFileName('arquivo<>:"/\\|?*');
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
      expect(result).not.toContain(':');
    });

    it('deve substituir espaços por hífens', () => {
      expect(sanitizeFileName('arquivo teste')).toBe('arquivo-teste');
      expect(sanitizeFileName('  arquivo  teste  ')).toBe('arquivo-teste');
    });

    it('deve retornar string vazia para input vazio', () => {
      expect(sanitizeFileName('')).toBe('');
      expect(sanitizeFileName('   ')).toBe('');
    });

    it('deve converter para lowercase', () => {
      const result = sanitizeFileName('Arquivo_TESTE-123');
      expect(result).toBe('arquivo-teste-123');
    });
  });
});

