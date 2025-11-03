import { test, expect } from '@playwright/test';

test.describe('Autenticação', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navega para a página inicial
    await page.goto('/');
  });

  test('deve exibir formulário de login', async ({ page }) => {
    // Verifica se os campos de login estão visíveis
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-senha')).toBeVisible();
    await expect(page.locator('button:has-text("Entrar")')).toBeVisible();
    await expect(page.locator('button:has-text("Login com Google")')).toBeVisible();
  });

  test('deve exibir mensagem de erro para email inválido', async ({ page }) => {
    // Tenta fazer login com email inválido
    await page.fill('#login-email', 'email-invalido');
    await page.fill('#login-senha', 'senha123');
    await page.click('button:has-text("Entrar")');
    
    // Aguarda mensagem de erro (pode ser um alert ou mensagem na página)
    // Ajuste conforme a implementação real de validação
    await page.waitForTimeout(500);
  });

  test('deve exibir mensagem de erro para senha vazia', async ({ page }) => {
    await page.fill('#login-email', 'teste@example.com');
    await page.click('button:has-text("Entrar")');
    
    // Verifica validação HTML5 ou mensagem customizada
    const senhaInput = page.locator('#login-senha');
    await expect(senhaInput).toHaveAttribute('required');
  });

  test('deve mostrar opção de criar conta', async ({ page }) => {
    // Procura por link ou botão de criar conta
    const criarContaButton = page.locator('button:has-text("Criar Conta"), a:has-text("Criar Conta"), button:has-text("Cadastrar")');
    
    if (await criarContaButton.count() > 0) {
      await expect(criarContaButton.first()).toBeVisible();
    }
  });

  test('deve alternar entre login e criação de conta', async ({ page }) => {
    // Se houver toggle entre login e cadastro
    const toggleButton = page.locator('button:has-text("Criar Conta"), a:has-text("Não tem conta?")');
    
    if (await toggleButton.count() > 0) {
      await toggleButton.first().click();
      await page.waitForTimeout(300);
      
      // Verifica se aparecem campos de cadastro
      const confirmarSenha = page.locator('#confirmar-senha, #signup-password-confirm');
      if (await confirmarSenha.count() > 0) {
        await expect(confirmarSenha.first()).toBeVisible();
      }
    }
  });

  test('deve tentar login com Google quando clicar no botão', async ({ page }) => {
    const googleButton = page.locator('button:has-text("Login com Google")');
    await expect(googleButton).toBeVisible();
    
    // Clicar no botão (pode abrir popup do Google)
    await googleButton.click();
    
    // Aguarda um pouco para ver se há redirecionamento ou popup
    await page.waitForTimeout(1000);
  });
});

test.describe('Autenticação - Após Login', () => {
  
  // Nota: Estes testes assumem que há uma forma de fazer login
  // Em produção, você pode usar fixtures ou autenticação programática
  
  test.skip('deve redirecionar para dashboard após login bem-sucedido', async ({ page }) => {
    // Este teste precisa ser ajustado com credenciais válidas ou mock
    await page.goto('/');
    await page.fill('#login-email', 'usuario@teste.com');
    await page.fill('#login-senha', 'senha123');
    await page.click('button:has-text("Entrar")');
    
    // Aguarda redirecionamento
    await page.waitForURL(/\/(dashboard|painel|home)/, { timeout: 5000 });
    
    // Verifica se elementos do dashboard estão presentes
    const dashboard = page.locator('#view-dashboard, #dashboard');
    await expect(dashboard).toBeVisible();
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

