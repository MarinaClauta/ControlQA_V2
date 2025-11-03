import { describe, it, expect } from 'vitest';

// Mock do STATUS_MAP e funções relacionadas
const STATUS_MAP = {
    'Pendente': { label: 'Pendente', color: 'yellow', bg: 'yellow-100', text: 'yellow-800' },
    'Em Execução': { label: 'Em Execução', color: 'blue', bg: 'blue-100', text: 'blue-800' },
    'Aprovado': { label: 'Aprovado', color: 'green', bg: 'green-100', text: 'green-800' },
    'Reprovado': { label: 'Reprovado', color: 'red', bg: 'red-100', text: 'red-800' },
    'Bloqueado': { label: 'Bloqueado', color: 'gray', bg: 'gray-100', text: 'gray-800' }
};

const getStatusBadge = (status) => {
    if (!status || !STATUS_MAP[status]) {
        return STATUS_MAP['Pendente'];
    }
    return STATUS_MAP[status];
};

const calcularResumoStatus = (cenarios) => {
    if (!cenarios || cenarios.length === 0) {
        return {
            total: 0,
            pendente: 0,
            emExecucao: 0,
            aprovado: 0,
            reprovado: 0,
            bloqueado: 0
        };
    }

    return cenarios.reduce((acc, c) => {
        acc.total++;
        const status = c.status || 'Pendente';
        if (status === 'Pendente') acc.pendente++;
        else if (status === 'Em Execução') acc.emExecucao++;
        else if (status === 'Aprovado') acc.aprovado++;
        else if (status === 'Reprovado') acc.reprovado++;
        else if (status === 'Bloqueado') acc.bloqueado++;
        return acc;
    }, {
        total: 0,
        pendente: 0,
        emExecucao: 0,
        aprovado: 0,
        reprovado: 0,
        bloqueado: 0
    });
};

describe('Lógica de Status', () => {
  
  describe('getStatusBadge', () => {
    it('deve retornar badge correto para status válido', () => {
      const badge = getStatusBadge('Aprovado');
      expect(badge.label).toBe('Aprovado');
      expect(badge.color).toBe('green');
    });

    it('deve retornar badge de Pendente para status inválido', () => {
      const badge = getStatusBadge('StatusInexistente');
      expect(badge.label).toBe('Pendente');
    });

    it('deve retornar badge de Pendente para null ou undefined', () => {
      expect(getStatusBadge(null).label).toBe('Pendente');
      expect(getStatusBadge(undefined).label).toBe('Pendente');
    });

    it('deve retornar badge correto para todos os status válidos', () => {
      Object.keys(STATUS_MAP).forEach(status => {
        const badge = getStatusBadge(status);
        expect(badge.label).toBe(status);
        expect(badge.color).toBeDefined();
        expect(badge.bg).toBeDefined();
        expect(badge.text).toBeDefined();
      });
    });
  });

  describe('calcularResumoStatus', () => {
    it('deve retornar resumo vazio para array vazio', () => {
      const resumo = calcularResumoStatus([]);
      expect(resumo.total).toBe(0);
      expect(resumo.pendente).toBe(0);
      expect(resumo.aprovado).toBe(0);
    });

    it('deve retornar resumo vazio para null ou undefined', () => {
      const resumo1 = calcularResumoStatus(null);
      const resumo2 = calcularResumoStatus(undefined);
      expect(resumo1.total).toBe(0);
      expect(resumo2.total).toBe(0);
    });

    it('deve calcular corretamente o resumo de status', () => {
      const cenarios = [
        { id: '1', status: 'Pendente' },
        { id: '2', status: 'Em Execução' },
        { id: '3', status: 'Aprovado' },
        { id: '4', status: 'Aprovado' },
        { id: '5', status: 'Reprovado' },
        { id: '6', status: 'Bloqueado' },
        { id: '7', status: null } // Deve ser contado como Pendente
      ];

      const resumo = calcularResumoStatus(cenarios);
      
      expect(resumo.total).toBe(7);
      expect(resumo.pendente).toBe(2); // 1 explicit + 1 null
      expect(resumo.emExecucao).toBe(1);
      expect(resumo.aprovado).toBe(2);
      expect(resumo.reprovado).toBe(1);
      expect(resumo.bloqueado).toBe(1);
    });

    it('deve somar corretamente quando todos têm mesmo status', () => {
      const cenarios = [
        { id: '1', status: 'Aprovado' },
        { id: '2', status: 'Aprovado' },
        { id: '3', status: 'Aprovado' }
      ];

      const resumo = calcularResumoStatus(cenarios);
      expect(resumo.total).toBe(3);
      expect(resumo.aprovado).toBe(3);
      expect(resumo.pendente).toBe(0);
    });
  });
});

