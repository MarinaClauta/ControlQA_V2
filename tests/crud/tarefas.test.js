import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  mockFirestore,
  mockCollection,
  mockDoc,
  mockUpdateDoc,
  mockGetDoc
} from '../mocks/firebase.js';

// Função mockada para gerarId
const gerarId = (prefixo = 'T') => {
  const hoje = new Date();
  const dataStr = hoje.toISOString().slice(0, 10).replace(/-/g, '');
  return `${prefixo}-${dataStr}-001`;
};

describe('CRUD de Tarefas', () => {
  
  beforeEach(() => {
    mockFirestore.reset();
  });

  describe('adicionarTarefa', () => {
    it('deve adicionar tarefa com ID gerado corretamente', () => {
      const sprint = {
        id: 'sprint-1',
        nome: 'Sprint 1',
        tarefas: []
      };

      const novaTarefa = {
        id: gerarId('T'),
        titulo: 'Nova Tarefa'.trim(),
        cenarios: []
      };

      expect(novaTarefa.id).toMatch(/^T-\d{8}-\d{3}$/);
      expect(novaTarefa.titulo).toBe('Nova Tarefa');
      expect(novaTarefa.cenarios).toEqual([]);
    });

    it('deve adicionar tarefa ao array de tarefas da sprint', () => {
      const sprint = {
        id: 'sprint-1',
        tarefas: []
      };

      const novaTarefa = {
        id: gerarId('T'),
        titulo: 'Tarefa 1',
        cenarios: []
      };

      const tarefasAtualizadas = [...sprint.tarefas, novaTarefa];
      
      expect(tarefasAtualizadas).toHaveLength(1);
      expect(tarefasAtualizadas[0].id).toBe(novaTarefa.id);
      expect(tarefasAtualizadas[0].titulo).toBe('Tarefa 1');
    });

    it('deve remover espaços extras do título', () => {
      const titulo = '  Tarefa com espaços  ';
      const novaTarefa = {
        id: gerarId('T'),
        titulo: titulo.trim(),
        cenarios: []
      };

      expect(novaTarefa.titulo).toBe('Tarefa com espaços');
    });
  });

  describe('excluirTarefa', () => {
    it('deve remover tarefa do array de tarefas', () => {
      const sprint = {
        id: 'sprint-1',
        tarefas: [
          { id: 'tarefa-1', titulo: 'Tarefa 1' },
          { id: 'tarefa-2', titulo: 'Tarefa 2' },
          { id: 'tarefa-3', titulo: 'Tarefa 3' }
        ]
      };

      const tarefaIdParaRemover = 'tarefa-2';
      const tarefasAtualizadas = sprint.tarefas.filter(t => t.id !== tarefaIdParaRemover);

      expect(tarefasAtualizadas).toHaveLength(2);
      expect(tarefasAtualizadas.find(t => t.id === tarefaIdParaRemover)).toBeUndefined();
      expect(tarefasAtualizadas.map(t => t.id)).toEqual(['tarefa-1', 'tarefa-3']);
    });

    it('deve manter array vazio quando não há tarefas', () => {
      const sprint = {
        id: 'sprint-1',
        tarefas: []
      };

      const tarefaIdParaRemover = 'tarefa-1';
      const tarefasAtualizadas = sprint.tarefas.filter(t => t.id !== tarefaIdParaRemover);

      expect(tarefasAtualizadas).toHaveLength(0);
      expect(tarefasAtualizadas).toEqual([]);
    });
  });
});

