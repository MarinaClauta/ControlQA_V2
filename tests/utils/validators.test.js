// =================================================================
// TESTES DE VALIDADORES
// =================================================================

import { describe, it, expect } from 'vitest';
import { 
  validarEmail, 
  validarSenha, 
  validarConfirmacaoEmail, 
  validarConfirmacaoSenha 
} from '../../js/utils/validators.js';

describe('Validators', () => {
  
  describe('validarEmail', () => {
    it('deve validar emails válidos', () => {
      expect(validarEmail('user@example.com')).toBe(true);
      expect(validarEmail('test.user@example.co.uk')).toBe(true);
      expect(validarEmail('user+tag@example.com')).toBe(true);
    });
    
    it('deve rejeitar emails inválidos', () => {
      expect(validarEmail('invalid')).toBe(false);
      expect(validarEmail('invalid@')).toBe(false);
      expect(validarEmail('@example.com')).toBe(false);
      expect(validarEmail('user@')).toBe(false);
      expect(validarEmail('')).toBe(false);
    });
  });
  
  describe('validarSenha', () => {
    it('deve validar senhas que atendem requisitos', () => {
      expect(validarSenha('Password123!')).toBe(true);
      expect(validarSenha('Test@1234')).toBe(true);
      expect(validarSenha('MyP@ssw0rd')).toBe(true);
    });
    
    it('deve rejeitar senhas muito curtas', () => {
      expect(validarSenha('Pass1!')).toBe(false); // Menos de 8 caracteres
    });
    
    it('deve rejeitar senhas sem letra', () => {
      expect(validarSenha('12345678!')).toBe(false);
    });
    
    it('deve rejeitar senhas sem número', () => {
      expect(validarSenha('Password!')).toBe(false);
    });
    
    it('deve rejeitar senhas sem caractere especial', () => {
      expect(validarSenha('Password123')).toBe(false);
    });
  });
  
  describe('validarConfirmacaoEmail', () => {
    it('deve validar quando emails coincidem', () => {
      expect(validarConfirmacaoEmail('user@example.com', 'user@example.com')).toBe(true);
    });
    
    it('deve rejeitar quando emails não coincidem', () => {
      expect(validarConfirmacaoEmail('user@example.com', 'other@example.com')).toBe(false);
    });
  });
  
  describe('validarConfirmacaoSenha', () => {
    it('deve validar quando senhas coincidem', () => {
      expect(validarConfirmacaoSenha('Password123!', 'Password123!')).toBe(true);
    });
    
    it('deve rejeitar quando senhas não coincidem', () => {
      expect(validarConfirmacaoSenha('Password123!', 'OtherPass123!')).toBe(false);
    });
  });
});

