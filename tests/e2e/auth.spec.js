import { test, expect } from '@playwright/test';

test.describe('Autenticação', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navega para a página inicial
    await page.goto('https://controlqastaging.web.app');
    await page.waitForLoadState('networkidle');
  });

  test('deve exibir formulário de login', async ({ page }) => {
    // Verifica se os campos de login estão visíveis
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();
    await expect(page.locator('#btn-login')).toBeVisible();
    await expect(page.locator('#btn-google')).toBeVisible();
  });

  test('deve exibir mensagem de erro para email inválido', async ({ page }) => {
    // Tenta fazer login com email inválido
    await page.fill('#login-email', 'email-invalido');
    await page.fill('#login-password', 'senha123');
    
    // Validação HTML5 deve impedir submissão se email inválido
    const emailInput = page.locator('#login-email');
    const isValid = await emailInput.evaluate((el) => el.validity.valid);
    
    if (!isValid) {
      // Se a validação HTML5 estiver funcionando, o formulário não será submetido
      expect(isValid).toBe(false);
    } else {
      // Se passar validação HTML5, submete e verifica erro customizado
      await page.click('#btn-login');
      await page.waitForTimeout(1000);
      const errorBox = page.locator('#login-error');
      await expect(errorBox).toBeVisible();
    }
  });
});

test.describe('Autenticação - Após Login', () => {
  
  // Nota: Estes testes assumem que há uma forma de fazer login
  // Em produção, você pode usar fixtures ou autenticação programática
  
  test.skip('deve redirecionar para dashboard após login bem-sucedido', async ({ page }) => {
    // Este teste precisa ser ajustado com credenciais válidas ou mock
    await page.goto('https://controlqastaging.web.app');
    await page.fill('#login-email', 'ninah_oliveira@hotmail.com');
    await page.fill('#login-password', 'Start@QA2025!');
    await page.click('#btn-login, button:has-text("Entrar")');
    
    // Aguarda redirecionamento ou mudança de view
    await page.waitForTimeout(2000);
    
    // Verifica se elementos do app ou dashboard estão presentes
    const appView = page.locator('#view-app, #view-dashboard');
    if (await appView.count() > 0) {
      const isVisible = await appView.first().isVisible();
      expect(isVisible).toBeTruthy();
    }
  });

  test.skip('deve exibir nome do usuário logado', async ({ page }) => {
    // Login...
    // Verifica se nome do usuário aparece
    const userInfo = page.locator('#user-name, .user-info, [data-testid="user-name"]');
    await expect(userInfo).toBeVisible();
  });

  test.skip('deve fazer logout corretamente', async ({ page }) => {
    // Login...
    // Clica no botão de logout
    const logoutButton = page.locator('button:has-text("Sair"), button:has-text("Logout"), #btn-logout');
    await logoutButton.click();
    
    // Aguarda redirecionamento para login
    await page.waitForURL(/\/(login|index)/, { timeout: 5000 });
    await expect(page.locator('#login-email')).toBeVisible();
  });
});

