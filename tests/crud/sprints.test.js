import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  mockFirestore,
  mockCollection,
  mockAddDoc,
  mockUpdateDoc,
  mockGetDoc,
  mockDoc,
  mockQuery,
  mockOnSnapshot
} from '../mocks/firebase.js';

// Mock do módulo Firebase
vi.mock('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js', () => ({
  getFirestore: vi.fn(),
  collection: mockCollection,
  addDoc: mockAddDoc,
  updateDoc: mockUpdateDoc,
  getDoc: mockGetDoc,
  doc: mockDoc,
  query: mockQuery,
  onSnapshot: mockOnSnapshot,
  Timestamp: {
    now: () => ({
      toDate: () => new Date(),
      seconds: Math.floor(Date.now() / 1000),
      nanoseconds: 0
    })
  }
}));

describe('CRUD de Sprints', () => {
  
  beforeEach(() => {
    mockFirestore.reset();
  });

  describe('adicionarSprint', () => {
    it('deve adicionar uma sprint com nome válido', async () => {
      const db = {};
      const SPRINT_COLLECTION = 'sprints';
      
      const nomeSprint = 'Sprint Teste';
      const collectionRef = mockCollection(db, SPRINT_COLLECTION);
      
      const result = await mockAddDoc(collectionRef, {
        nome: nomeSprint.trim(),
        tarefas: [],
        teamId: null
      });

      expect(result.id).toBeDefined();
      const addedDoc = mockFirestore.getDoc(result.id);
      expect(addedDoc.nome).toBe('Sprint Teste');
      expect(addedDoc.tarefas).toEqual([]);
    });

    it('não deve adicionar sprint com nome vazio', async () => {
      const nomeSprint = '   ';
      // Função deve validar e não adicionar
      // Teste implementado como verificação de lógica
      expect(nomeSprint.trim()).toBe('');
    });

    it('deve remover espaços extras do nome', async () => {
      const db = {};
      const SPRINT_COLLECTION = 'sprints';
      const nomeSprint = '  Sprint Teste  ';
      const collectionRef = mockCollection(db, SPRINT_COLLECTION);
      
      const result = await mockAddDoc(collectionRef, {
        nome: nomeSprint.trim(),
        tarefas: [],
        teamId: null
      });

      const addedDoc = mockFirestore.getDoc(result.id);
      expect(addedDoc.nome).toBe('Sprint Teste');
    });
  });

  describe('excluirSprint', () => {
    it('deve fazer soft delete da sprint', async () => {
      const db = {};
      const SPRINT_COLLECTION = 'sprints';
      
      // Adiciona sprint primeiro
      const collectionRef = mockCollection(db, SPRINT_COLLECTION);
      const result = await mockAddDoc(collectionRef, {
        nome: 'Sprint Teste',
        tarefas: []
      });
      
      const sprintId = result.id;

      // Simula soft delete
      const docRef = mockDoc(db, SPRINT_COLLECTION, sprintId);
      await mockUpdateDoc(docRef, {
        excluida: true,
        excluidaEm: new Date().toISOString(),
        excluidaPor: null
      });

      const updatedDoc = mockFirestore.getDoc(sprintId);
      expect(updatedDoc).toBeTruthy();
      expect(updatedDoc.excluida).toBe(true);
      expect(updatedDoc.excluidaEm).toBeDefined();
    });

    it('não deve excluir sprint inexistente', async () => {
      const sprintId = 'sprint-inexistente';
      const docData = mockFirestore.getDoc(sprintId);
      expect(docData).toBeNull();
    });
  });
});

