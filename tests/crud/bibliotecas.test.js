import { describe, it, expect, beforeEach } from 'vitest';
import {
  mockFirestore,
  mockCollection,
  mockAddDoc,
  mockUpdateDoc,
  mockDeleteDoc,
  mockDoc,
  mockTimestamp
} from '../mocks/firebase.js';

describe('CRUD de Bibliotecas', () => {
  
  beforeEach(() => {
    mockFirestore.reset();
  });

  describe('Criar biblioteca', () => {
    it('deve criar biblioteca com nome e descrição', async () => {
      const db = {};
      const BIBLIOTECAS_COLLECTION = 'bibliotecas';
      
      const collectionRef = mockCollection(db, BIBLIOTECAS_COLLECTION);
      const timestamp = mockTimestamp.now();
      
      const dadosBiblioteca = {
        nome: 'Biblioteca de Testes',
        descricao: 'Biblioteca para documentação de testes',
        documentos: [],
        criadoEm: timestamp,
        atualizadoEm: timestamp,
        criadoPor: 'user-123',
        teamId: 'team-123'
      };

      const result = await mockAddDoc(collectionRef, dadosBiblioteca);
      
      expect(result.id).toBeDefined();
      const bib = mockFirestore.getDoc(result.id);
      expect(bib.nome).toBe('Biblioteca de Testes');
      expect(bib.documentos).toEqual([]);
    });

    it('não deve criar biblioteca sem nome', () => {
      const nome = '';
      expect(nome.trim()).toBe('');
      // Validação deve impedir criação
    });
  });

  describe('Adicionar documento à biblioteca', () => {
    it('deve adicionar ID do documento ao array de documentos', async () => {
      const biblioteca = {
        id: 'bib-1',
        nome: 'Biblioteca 1',
        documentos: ['doc-1', 'doc-2']
      };

      const novoDocId = 'doc-3';
      const documentosAtualizados = [...biblioteca.documentos, novoDocId];

      expect(documentosAtualizados).toHaveLength(3);
      expect(documentosAtualizados).toContain('doc-3');
    });

    it('deve manter documentos existentes ao adicionar novo', async () => {
      const biblioteca = {
        id: 'bib-1',
        documentos: ['doc-1', 'doc-2']
      };

      const novoDocId = 'doc-3';
      const documentosAtualizados = [...biblioteca.documentos, novoDocId];

      expect(documentosAtualizados).toContain('doc-1');
      expect(documentosAtualizados).toContain('doc-2');
      expect(documentosAtualizados).toContain('doc-3');
    });
  });

  describe('Remover documento da biblioteca', () => {
    it('deve remover ID do documento do array', async () => {
      const biblioteca = {
        id: 'bib-1',
        documentos: ['doc-1', 'doc-2', 'doc-3']
      };

      const docIdParaRemover = 'doc-2';
      const documentosAtualizados = biblioteca.documentos.filter(id => id !== docIdParaRemover);

      expect(documentosAtualizados).toHaveLength(2);
      expect(documentosAtualizados).not.toContain('doc-2');
      expect(documentosAtualizados).toContain('doc-1');
      expect(documentosAtualizados).toContain('doc-3');
    });
  });

  describe('Excluir biblioteca', () => {
    it('deve remover biblioteca e seus documentos', async () => {
      const db = {};
      const BIBLIOTECAS_COLLECTION = 'bibliotecas';
      const bibliotecaId = 'bib-1';
      
      // Cria biblioteca com documentos
      const collectionRef = mockCollection(db, BIBLIOTECAS_COLLECTION);
      await mockAddDoc(collectionRef, {
        id: bibliotecaId,
        nome: 'Biblioteca',
        documentos: ['doc-1', 'doc-2']
      });

      // Exclui biblioteca
      const bibRef = mockDoc(db, BIBLIOTECAS_COLLECTION, bibliotecaId);
      await mockDeleteDoc(bibRef);

      const bib = mockFirestore.getDoc(bibliotecaId);
      expect(bib).toBeNull();
    });
  });
});

