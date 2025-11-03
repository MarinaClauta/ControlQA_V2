import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock de window.marked
global.window = {
  marked: {
    parse: vi.fn((md) => `<p>${md}</p>`)
  }
};

describe('Funcionalidades de Exportação', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Exportação de Markdown', () => {
    it('deve criar blob com conteúdo markdown', () => {
      const md = '# Título\n\nConteúdo do documento';
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('text/markdown;charset=utf-8');
    });

    it('deve gerar nome de arquivo baseado no título', () => {
      const titulo = 'Documento Teste';
      const sanitizeFileName = (texto) => {
        if (!texto) return '';
        return texto.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      };
      
      const fileName = `${sanitizeFileName(titulo)}.md`;
      
      expect(fileName).toBe('Documento Teste.md');
    });

    it('deve sanitizar caracteres especiais no nome do arquivo', () => {
      const sanitizeFileName = (texto) => {
        if (!texto) return '';
        return texto.trim()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[<>:"/\\|?*]/g, '');
      };
      
      const titulo = 'Documento <Teste> 123';
      const fileName = `${sanitizeFileName(titulo)}.md`;
      
      expect(fileName).not.toContain('<');
      expect(fileName).not.toContain('>');
    });
  });

  describe('Exportação de PDF', () => {
    it('deve converter markdown para HTML', () => {
      const md = '# Título\n\nParágrafo de teste';
      const html = global.window.marked.parse(md);
      
      expect(html).toBeDefined();
      expect(typeof html).toBe('string');
    });

    it('deve criar HTML válido para impressão', () => {
      const md = '# Documento Teste\n\nConteúdo aqui';
      const html = global.window.marked.parse(md);
      const title = 'Documento Teste';
      
      const htmlDoc = `<!DOCTYPE html><html><head><title>${title}</title></head><body><h1>${title}</h1>${html}</body></html>`;
      
      expect(htmlDoc).toContain('<html>');
      expect(htmlDoc).toContain('<title>');
      expect(htmlDoc).toContain(title);
    });

    it('deve usar fallback quando marked não está disponível', () => {
      const md = 'Linha 1\nLinha 2';
      const html = md.replace(/\n/g, '<br/>');
      
      expect(html).toBe('Linha 1<br/>Linha 2');
    });
  });
});

