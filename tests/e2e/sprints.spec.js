import { test, expect } from '@playwright/test';

test.describe('CRUD de Sprints', () => {
  
  test.skip('deve exibir lista de sprints', async ({ page }) => {
    // Este teste requer autenticação
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Verifica se há elementos relacionados a sprints na página
    const sprintsList = page.locator('#lista-sprints');
    await page.waitForTimeout(1000);
    
    // Verifica se lista existe (pode estar vazia)
    await expect(sprintsList).toBeVisible();
  });

  test.skip('deve abrir modal/formulário ao clicar em criar sprint', async ({ page }) => {
    // Este teste requer autenticação
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Procura botão de adicionar sprint
    const addButton = page.locator('#btn-adicionar-sprint');
    
    await expect(addButton).toBeVisible();
    await addButton.click();
    await page.waitForTimeout(500);
    
    // Verifica se modal apareceu
    const modal = page.locator('#modal-sprint');
    await expect(modal).toBeVisible();
    
    // Verifica se campo de nome está visível
    const nomeInput = page.locator('#sprint-nome');
    await expect(nomeInput).toBeVisible();
  });

  test.skip('deve criar nova sprint com nome válido', async ({ page }) => {
    // Este teste requer autenticação
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Abre modal de criação
    const addButton = page.locator('#btn-adicionar-sprint');
    await addButton.click();
    await page.waitForTimeout(500);
    
    // Preenche nome da sprint
    const nomeInput = page.locator('#sprint-nome');
    const nomeSprint = `Sprint Teste ${Date.now()}`;
    await nomeInput.fill(nomeSprint);
    
    // Salva sprint
    const saveButton = page.locator('#form-sprint button[type="submit"]');
    await saveButton.click();
    await page.waitForTimeout(2000);
    
    // Verifica se modal fechou
    const modal = page.locator('#modal-sprint');
    await expect(modal).toHaveClass(/hidden/);
  });

  test.skip('deve validar nome obrigatório ao criar sprint', async ({ page }) => {
    // Este teste requer autenticação
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const addButton = page.locator('#btn-adicionar-sprint');
    await addButton.click();
    await page.waitForTimeout(500);
    
    // Tenta salvar sem preencher nome
    const saveButton = page.locator('#form-sprint button[type="submit"]');
    
    // Verifica validação HTML5
    const nomeInput = page.locator('#sprint-nome');
    await expect(nomeInput).toHaveAttribute('required');
    
    // Tenta submeter
    await saveButton.click();
    await page.waitForTimeout(500);
    
    // Validação HTML5 deve impedir submissão
    const isValid = await nomeInput.evaluate((el) => el.validity.valid);
    expect(isValid).toBe(false);
  });

  test.skip('deve excluir sprint', async ({ page }) => {
    // Este teste requer autenticação
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Procura por botão de excluir em uma sprint
    const deleteButtons = page.locator('#btn-excluir-sprint');
    
    if (await deleteButtons.count() > 0) {
      // Configura handler para diálogo de confirmação
      page.on('dialog', async dialog => {
        expect(dialog.type()).toBe('confirm');
        await dialog.accept();
      });
      
      await deleteButtons.first().click();
      await page.waitForTimeout(1000);
    }
  });

  test.skip('deve exibir detalhes da sprint ao selecionar', async ({ page }) => {
    // Este teste requer autenticação
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Clica em uma sprint da lista
    const sprintItem = page.locator('#lista-sprints li').first();
    
    if (await sprintItem.count() > 0) {
      await sprintItem.click();
      await page.waitForTimeout(1000);
      
      // Verifica se painel de tarefas apareceu
      const tarefasSection = page.locator('#painel-tarefas');
      await expect(tarefasSection).toBeVisible();
    }
  });
});
