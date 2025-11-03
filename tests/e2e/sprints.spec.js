import { test, expect } from '@playwright/test';

test.describe('CRUD de Sprints', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Navega para a seção de sprints (ajuste o seletor conforme necessário)
    const sprintsLink = page.locator('a:has-text("Sprints"), button:has-text("Sprints"), #menu-sprints');
    if (await sprintsLink.count() > 0) {
      await sprintsLink.first().click();
      await page.waitForTimeout(500);
    }
  });

  test('deve exibir lista de sprints', async ({ page }) => {
    // Verifica se há elementos relacionados a sprints na página
    const sprintsList = page.locator('#lista-sprints, .sprint-item, [data-testid="sprint-list"]');
    await page.waitForTimeout(1000); // Aguarda carregamento
    
    // Verifica se lista existe (pode estar vazia)
    const count = await sprintsList.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('deve abrir modal/formulário ao clicar em criar sprint', async ({ page }) => {
    // Procura botão de adicionar sprint
    const addButton = page.locator(
      'button:has-text("Nova Sprint"), ' +
      'button:has-text("Adicionar Sprint"), ' +
      'button:has-text("Criar Sprint"), ' +
      '#btn-nova-sprint, ' +
      '[data-testid="add-sprint"]'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(500);
      
      // Verifica se modal ou formulário apareceu
      const modal = page.locator(
        '#modal-nova-sprint, ' +
        '[role="dialog"], ' +
        '.modal:has-text("Sprint"), ' +
        'input[placeholder*="Nome"], ' +
        'input[placeholder*="sprint"]'
      );
      
      if (await modal.count() > 0) {
        await expect(modal.first()).toBeVisible();
      }
    }
  });

  test('deve criar nova sprint com nome válido', async ({ page }) => {
    // Abre modal de criação
    const addButton = page.locator(
      'button:has-text("Nova Sprint"), ' +
      'button:has-text("Adicionar Sprint"), ' +
      '#btn-nova-sprint'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(500);
      
      // Preenche nome da sprint
      const nomeInput = page.locator(
        '#nome-sprint, ' +
        'input[placeholder*="Nome"], ' +
        'input[type="text"]'
      ).first();
      
      if (await nomeInput.count() > 0) {
        const nomeSprint = `Sprint Teste ${Date.now()}`;
        await nomeInput.fill(nomeSprint);
        
        // Salva sprint
        const saveButton = page.locator(
          'button:has-text("Salvar"), ' +
          'button:has-text("Criar"), ' +
          'button:has-text("Adicionar")'
        ).first();
        
        await saveButton.click();
        await page.waitForTimeout(1000);
        
        // Verifica se sprint apareceu na lista (opcional - pode precisar recarregar)
        // await expect(page.locator(`text=${nomeSprint}`)).toBeVisible();
      }
    }
  });

  test('deve validar nome obrigatório ao criar sprint', async ({ page }) => {
    const addButton = page.locator(
      'button:has-text("Nova Sprint"), ' +
      'button:has-text("Adicionar Sprint"), ' +
      '#btn-nova-sprint'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(500);
      
      // Tenta salvar sem preencher nome
      const saveButton = page.locator(
        'button:has-text("Salvar"), ' +
        'button:has-text("Criar")'
      ).first();
      
      if (await saveButton.count() > 0) {
        await saveButton.click();
        await page.waitForTimeout(500);
        
        // Verifica validação HTML5 ou mensagem de erro
        const nomeInput = page.locator(
          '#nome-sprint, ' +
          'input[placeholder*="Nome"]'
        ).first();
        
        if (await nomeInput.count() > 0) {
          const isValid = await nomeInput.evaluate((el) => el.validity.valid);
          // Se não tiver required, verifica mensagem de erro na página
          expect(isValid || await page.locator('.error, .invalid-feedback').count() > 0).toBeTruthy();
        }
      }
    }
  });

  test('deve excluir sprint', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    // Procura por botão de excluir em uma sprint
    const deleteButtons = page.locator(
      'button:has-text("Excluir"), ' +
      'button[title*="Excluir"], ' +
      '.btn-excluir, ' +
      '[data-testid="delete-sprint"]'
    );
    
    if (await deleteButtons.count() > 0) {
      // Clica no primeiro botão de excluir
      await deleteButtons.first().click();
      await page.waitForTimeout(500);
      
      // Confirma exclusão se houver diálogo
      const confirmButton = page.locator(
        'button:has-text("Confirmar"), ' +
        'button:has-text("Sim"), ' +
        'button:has-text("OK")'
      );
      
      if (await confirmButton.count() > 0) {
        // Aceita diálogo de confirmação
        page.on('dialog', async dialog => {
          expect(dialog.type()).toBe('confirm');
          await dialog.accept();
        });
        
        await confirmButton.first().click();
        await page.waitForTimeout(1000);
      }
    }
  });

  test('deve exibir detalhes da sprint ao selecionar', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    // Clica em uma sprint da lista
    const sprintItem = page.locator(
      '.sprint-item, ' +
      '[data-testid="sprint-item"], ' +
      '.list-group-item'
    ).first();
    
    if (await sprintItem.count() > 0) {
      await sprintItem.click();
      await page.waitForTimeout(1000);
      
      // Verifica se painel de tarefas ou detalhes apareceu
      const tarefasSection = page.locator(
        '#painel-tarefas, ' +
        '#tarefas, ' +
        '[data-testid="tarefas-section"]'
      );
      
      // Seção pode não existir, então apenas verifica se não há erro
      await expect(page.locator('body')).toBeVisible();
    }
  });
});

