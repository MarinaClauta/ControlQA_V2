import { describe, it, expect, beforeEach } from 'vitest';

// Mock do estado global para testes
let mockEstado = [];

const getSprint = (id) => mockEstado.find(s => s.id === id);
const getTarefa = (sprintId, tarefaId) => {
    const sprint = getSprint(sprintId);
    if (!sprint) return null;
    const tarefa = sprint.tarefas.find(t => t.id === tarefaId);
    return tarefa || null;
};
const getCenario = (sprintId, tarefaId, cenarioId) => {
    const tarefa = getTarefa(sprintId, tarefaId);
    if (!tarefa) return null;
    const cenario = tarefa.cenarios.find(c => c.id === cenarioId);
    return cenario || null;
};

describe('Funções Getter (getSprint, getTarefa, getCenario)', () => {
  
  beforeEach(() => {
    mockEstado = [
      {
        id: 'sprint-1',
        nome: 'Sprint 1',
        tarefas: [
          {
            id: 'tarefa-1',
            titulo: 'Tarefa 1',
            cenarios: [
              { id: 'cenario-1', titulo: 'Cenário 1' },
              { id: 'cenario-2', titulo: 'Cenário 2' }
            ]
          },
          {
            id: 'tarefa-2',
            titulo: 'Tarefa 2',
            cenarios: []
          }
        ]
      },
      {
        id: 'sprint-2',
        nome: 'Sprint 2',
        tarefas: []
      }
    ];
  });

  describe('getSprint', () => {
    it('deve retornar a sprint quando existe', () => {
      const sprint = getSprint('sprint-1');
      expect(sprint).toBeDefined();
      expect(sprint.nome).toBe('Sprint 1');
    });

    it('deve retornar undefined quando sprint não existe', () => {
      const sprint = getSprint('sprint-inexistente');
      expect(sprint).toBeUndefined();
    });
  });

  describe('getTarefa', () => {
    it('deve retornar a tarefa quando existe', () => {
      const tarefa = getTarefa('sprint-1', 'tarefa-1');
      expect(tarefa).toBeDefined();
      expect(tarefa.titulo).toBe('Tarefa 1');
    });

    it('deve retornar null quando sprint não existe', () => {
      const tarefa = getTarefa('sprint-inexistente', 'tarefa-1');
      expect(tarefa).toBeNull();
    });

    it('deve retornar null quando tarefa não existe na sprint', () => {
      const tarefa = getTarefa('sprint-1', 'tarefa-inexistente');
      expect(tarefa).toBeNull();
    });
  });

  describe('getCenario', () => {
    it('deve retornar o cenário quando existe', () => {
      const cenario = getCenario('sprint-1', 'tarefa-1', 'cenario-1');
      expect(cenario).toBeDefined();
      expect(cenario.titulo).toBe('Cenário 1');
    });

    it('deve retornar null quando sprint não existe', () => {
      const cenario = getCenario('sprint-inexistente', 'tarefa-1', 'cenario-1');
      expect(cenario).toBeNull();
    });

    it('deve retornar null quando tarefa não existe', () => {
      const cenario = getCenario('sprint-1', 'tarefa-inexistente', 'cenario-1');
      expect(cenario).toBeNull();
    });

    it('deve retornar null quando cenário não existe', () => {
      const cenario = getCenario('sprint-1', 'tarefa-1', 'cenario-inexistente');
      expect(cenario).toBeNull();
    });
  });
});

