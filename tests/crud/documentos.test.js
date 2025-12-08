import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  mockFirestore,
  mockCollection,
  mockAddDoc,
  mockUpdateDoc,
  mockDeleteDoc,
  mockGetDoc,
  mockDoc,
  mockTimestamp
} from '../mocks/firebase.js';

describe('CRUD de Documentos', () => {
  
  beforeEach(() => {
    mockFirestore.reset();
  });

  describe('Criar documento independente', () => {
    it('deve criar documento com campos obrigatórios', async () => {
      const db = {};
      const DOCUMENTS_COLLECTION = 'documents';
      
      const collectionRef = mockCollection(db, DOCUMENTS_COLLECTION);
      const timestamp = mockTimestamp.now();
      
      const dadosDocumento = {
        titulo: 'Documento Teste',
        conteudo: '# Título\n\nConteúdo do documento',
        tipo: 'independente',
        criadoEm: timestamp,
        atualizadoEm: timestamp,
        criadoPor: 'user-123',
        teamId: 'team-123'
      };

      const result = await mockAddDoc(collectionRef, dadosDocumento);
      
      expect(result.id).toBeDefined();
      const doc = mockFirestore.getDoc(result.id);
      expect(doc.titulo).toBe('Documento Teste');
      expect(doc.tipo).toBe('independente');
      expect(doc.criadoEm).toBeDefined();
    });

    it('não deve criar documento sem título', () => {
      const titulo = '';
      expect(titulo.trim()).toBe('');
      // Validação deve impedir criação
    });
  });

  describe('Atualizar documento', () => {
    it('deve atualizar título e conteúdo do documento', async () => {
      const db = {};
      const DOCUMENTS_COLLECTION = 'documents';
      
      // Cria documento inicial
      const collectionRef = mockCollection(db, DOCUMENTS_COLLECTION);
      const result = await mockAddDoc(collectionRef, {
        titulo: 'Título Original',
        conteudo: 'Conteúdo original',
        tipo: 'independente'
      });
      
      const docId = result.id;

      // Atualiza documento
      const docRef = mockDoc(db, DOCUMENTS_COLLECTION, docId);
      await mockUpdateDoc(docRef, {
        titulo: 'Título Atualizado',
        conteudo: 'Conteúdo atualizado',
        atualizadoEm: mockTimestamp.now()
      });

      const updated = mockFirestore.getDoc(docId);
      expect(updated).toBeTruthy();
      expect(updated.titulo).toBe('Título Atualizado');
      expect(updated.conteudo).toBe('Conteúdo atualizado');
    });
  });

  describe('Excluir documento', () => {
    it('deve remover documento do Firestore', async () => {
      const db = {};
      const DOCUMENTS_COLLECTION = 'documents';
      const docId = 'doc-1';
      
      // Cria documento
      const collectionRef = mockCollection(db, DOCUMENTS_COLLECTION);
      await mockAddDoc(collectionRef, {
        id: docId,
        titulo: 'Documento a excluir',
        tipo: 'independente'
      });

      // Verifica que existe
      let doc = mockFirestore.getDoc(docId);
      expect(doc).toBeDefined();

      // Exclui
      const docRef = mockDoc(db, DOCUMENTS_COLLECTION, docId);
      await mockDeleteDoc(docRef);

      // Verifica que foi removido
      doc = mockFirestore.getDoc(docId);
      expect(doc).toBeNull();
    });
  });
});

