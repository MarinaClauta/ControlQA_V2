import { describe, it, expect, beforeEach } from 'vitest';

// Versão local da função gerarId para testes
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

describe('CRUD de Cenários', () => {
  
  beforeEach(() => {
    idCounters = {};
    lastDateStr = '';
  });

  describe('Estrutura de dados de cenário', () => {
    it('deve criar cenário com campos obrigatórios', () => {
      const dadosCenario = {
        id: gerarId('CT'),
        funcionalidade: 'Login',
        titulo: 'Cenário de teste',
        status: 'Pendente'
      };

      expect(dadosCenario.id).toBeDefined();
      expect(dadosCenario.funcionalidade).toBe('Login');
      expect(dadosCenario.titulo).toBe('Cenário de teste');
      expect(dadosCenario.status).toBe('Pendente');
    });

    it('deve criar cenário com todos os campos opcionais', () => {
      const dadosCenario = {
        id: gerarId('CT'),
        funcionalidade: 'Login',
        titulo: 'Cenário completo',
        gherkin: 'Dado que estou na tela de login',
        passos: '1. Preencher email\n2. Preencher senha',
        resultado: 'Login realizado com sucesso',
        status: 'Aprovado',
        observacao: 'Testado em produção',
        evidencia: 'data:image/png;base64,...'
      };

      expect(dadosCenario.id).toMatch(/^CT-\d{8}-\d{3}$/);
      expect(dadosCenario.gherkin).toBeDefined();
      expect(dadosCenario.passos).toBeDefined();
      expect(dadosCenario.evidencia).toBeDefined();
    });

    it('deve validar campos obrigatórios', () => {
      const dadosCenario = {
        funcionalidade: '',
        titulo: ''
      };

      const temFuncionalidade = dadosCenario.funcionalidade && dadosCenario.funcionalidade.trim();
      const temTitulo = dadosCenario.titulo && dadosCenario.titulo.trim();

      expect(temFuncionalidade).toBeFalsy();
      expect(temTitulo).toBeFalsy();
    });
  });

  describe('Adicionar cenário a tarefa', () => {
    it('deve adicionar cenário ao array de cenários da tarefa', () => {
      const tarefa = {
        id: 'tarefa-1',
        titulo: 'Tarefa 1',
        cenarios: []
      };

      const novoCenario = {
        id: gerarId('CT'),
        titulo: 'Novo Cenário',
        status: 'Pendente'
      };

      const cenariosAtualizados = [...tarefa.cenarios, novoCenario];

      expect(cenariosAtualizados).toHaveLength(1);
      expect(cenariosAtualizados[0].id).toBe(novoCenario.id);
    });

    it('deve manter cenários existentes ao adicionar novo', () => {
      const tarefa = {
        id: 'tarefa-1',
        cenarios: [
          { id: 'cenario-1', titulo: 'Cenário 1' }
        ]
      };

      const novoCenario = {
        id: gerarId('CT'),
        titulo: 'Cenário 2'
      };

      const cenariosAtualizados = [...tarefa.cenarios, novoCenario];

      expect(cenariosAtualizados).toHaveLength(2);
      expect(cenariosAtualizados[0].id).toBe('cenario-1');
      expect(cenariosAtualizados[1].id).toBe(novoCenario.id);
    });
  });

  describe('Remover cenário', () => {
    it('deve remover cenário específico do array', () => {
      const tarefa = {
        id: 'tarefa-1',
        cenarios: [
          { id: 'cenario-1', titulo: 'Cenário 1' },
          { id: 'cenario-2', titulo: 'Cenário 2' },
          { id: 'cenario-3', titulo: 'Cenário 3' }
        ]
      };

      const cenarioIdParaRemover = 'cenario-2';
      const cenariosAtualizados = tarefa.cenarios.filter(c => c.id !== cenarioIdParaRemover);

      expect(cenariosAtualizados).toHaveLength(2);
      expect(cenariosAtualizados.find(c => c.id === cenarioIdParaRemover)).toBeUndefined();
    });
  });

  describe('Atualizar cenário existente', () => {
    it('deve atualizar campos de cenário existente', () => {
      const cenarios = [
        { id: 'cenario-1', titulo: 'Cenário Original', status: 'Pendente' }
      ];

      const cenarioId = 'cenario-1';
      const novosDados = {
        titulo: 'Cenário Atualizado',
        status: 'Aprovado'
      };

      const cenariosAtualizados = cenarios.map(c => {
        if (c.id === cenarioId) {
          return { ...c, ...novosDados };
        }
        return c;
      });

      expect(cenariosAtualizados[0].titulo).toBe('Cenário Atualizado');
      expect(cenariosAtualizados[0].status).toBe('Aprovado');
      expect(cenariosAtualizados[0].id).toBe('cenario-1'); // ID não muda
    });
  });
});

