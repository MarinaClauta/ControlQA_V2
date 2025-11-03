import { test as base } from '@playwright/test';

// Fixtures para testes E2E
// Permitem reutilizar código comum entre testes

/**
 * Fixture que faz login automaticamente antes dos testes
 * Nota: Ajuste conforme sua implementação de autenticação
 */
export const test = base.extend({
  // Autenticado: página com login já realizado
  authenticatedPage: async ({ page }, use) => {
    // Ajuste estas credenciais conforme necessário
    // Para testes, você pode usar um usuário de teste ou mock
    await page.goto('/');
    
    // Faz login
    // await page.fill('#login-email', 'teste@example.com');
    // await page.fill('#login-senha', 'senha123');
    // await page.click('button:has-text("Entrar")');
    // await page.waitForURL(/\/(dashboard|painel)/);
    
    await use(page);
  },
  
  // Sprint selecionada: navega e seleciona uma sprint
  sprintSelectedPage: async ({ authenticatedPage }, use) => {
    const page = authenticatedPage;
    
    // Navega para sprints
    const sprintsLink = page.locator(
      'a:has-text("Sprints"), ' +
      'button:has-text("Sprints"), ' +
      '#menu-sprints'
    );
    
    if (await sprintsLink.count() > 0) {
      await sprintsLink.first().click();
      await page.waitForTimeout(1000);
      
      // Seleciona primeira sprint disponível
      const sprintItem = page.locator(
        '.sprint-item, ' +
        '[data-testid="sprint-item"]'
      ).first();
      
      if (await sprintItem.count() > 0) {
        await sprintItem.click();
        await page.waitForTimeout(1000);
      }
    }
    
    await use(page);
  },
  
  // Tarefa selecionada: navega e seleciona uma tarefa
  tarefaSelectedPage: async ({ sprintSelectedPage }, use) => {
    const page = sprintSelectedPage;
    
    // Seleciona primeira tarefa disponível
    const tarefaItem = page.locator(
      '.tarefa-item, ' +
      '[data-testid="tarefa-item"]'
    ).first();
    
    if (await tarefaItem.count() > 0) {
      await tarefaItem.click();
      await page.waitForTimeout(1000);
    }
    
    await use(page);
  },
});

export { expect } from '@playwright/test';

