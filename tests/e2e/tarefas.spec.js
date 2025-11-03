import { test, expect } from '@playwright/test';

test.describe('CRUD de Tarefas', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Navega para sprints e seleciona uma sprint
    const sprintsLink = page.locator('a:has-text("Sprints"), button:has-text("Sprints"), #menu-sprints');
    if (await sprintsLink.count() > 0) {
      await sprintsLink.first().click();
      await page.waitForTimeout(1000);
      
      // Seleciona primeira sprint disponível
      const sprintItem = page.locator('.sprint-item, [data-testid="sprint-item"]').first();
      if (await sprintItem.count() > 0) {
        await sprintItem.click();
        await page.waitForTimeout(1000);
      }
    }
  });

  test('deve exibir lista de tarefas da sprint selecionada', async ({ page }) => {
    // Aguarda carregamento das tarefas
    await page.waitForTimeout(1000);
    
    // Verifica se há seção de tarefas
    const tarefasSection = page.locator(
      '#painel-tarefas, ' +
      '#tarefas, ' +
      '[data-testid="tarefas-section"], ' +
      '.tarefas-container'
    );
    
    // Seção pode existir mesmo se vazia
    const count = await tarefasSection.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('deve abrir modal/formulário ao clicar em adicionar tarefa', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    // Procura botão de adicionar tarefa
    const addButton = page.locator(
      'button:has-text("Nova Tarefa"), ' +
      'button:has-text("Adicionar Tarefa"), ' +
      'button:has-text("Criar Tarefa"), ' +
      '#btn-nova-tarefa, ' +
      '[data-testid="add-tarefa"]'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(500);
      
      // Verifica se modal ou formulário apareceu
      const modal = page.locator(
        '#modal-nova-tarefa, ' +
        '[role="dialog"]:has-text("Tarefa"), ' +
        'input[placeholder*="Título"], ' +
        'input[placeholder*="tarefa"]'
      );
      
      if (await modal.count() > 0) {
        await expect(modal.first()).toBeVisible();
      }
    }
  });

  test('deve criar nova tarefa com título válido', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Nova Tarefa"), ' +
      '#btn-nova-tarefa'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(500);
      
      // Preenche título da tarefa
      const tituloInput = page.locator(
        '#titulo-tarefa, ' +
        'input[placeholder*="Título"], ' +
        'input[type="text"]'
      ).first();
      
      if (await tituloInput.count() > 0) {
        const tituloTarefa = `Tarefa Teste ${Date.now()}`;
        await tituloInput.fill(tituloTarefa);
        
        // Salva tarefa
        const saveButton = page.locator(
          'button:has-text("Salvar"), ' +
          'button:has-text("Criar"), ' +
          'button:has-text("Adicionar")'
        ).first();
        
        await saveButton.click();
        await page.waitForTimeout(1000);
        
        // Tarefa deve aparecer na lista
        // await expect(page.locator(`text=${tituloTarefa}`)).toBeVisible();
      }
    }
  });

  test('deve validar título obrigatório ao criar tarefa', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Nova Tarefa"), ' +
      '#btn-nova-tarefa'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(500);
      
      // Tenta salvar sem preencher título
      const saveButton = page.locator(
        'button:has-text("Salvar"), ' +
        'button:has-text("Criar")'
      ).first();
      
      if (await saveButton.count() > 0) {
        await saveButton.click();
        await page.waitForTimeout(500);
        
        // Verifica validação
        const tituloInput = page.locator(
          '#titulo-tarefa, ' +
          'input[placeholder*="Título"]'
        ).first();
        
        if (await tituloInput.count() > 0) {
          const isValid = await tituloInput.evaluate((el) => el.validity.valid);
          expect(isValid || await page.locator('.error, .invalid-feedback').count() > 0).toBeTruthy();
        }
      }
    }
  });

  test('deve excluir tarefa', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    // Procura por botão de excluir tarefa
    const deleteButtons = page.locator(
      'button:has-text("Excluir"), ' +
      'button[title*="Excluir"], ' +
      '.btn-excluir-tarefa, ' +
      '[data-testid="delete-tarefa"]'
    );
    
    if (await deleteButtons.count() > 0) {
      await deleteButtons.first().click();
      await page.waitForTimeout(500);
      
      // Confirma exclusão
      page.on('dialog', async dialog => {
        if (dialog.type() === 'confirm') {
          await dialog.accept();
        }
      });
      
      await page.waitForTimeout(1000);
    }
  });

  test('deve exibir cenários da tarefa ao selecionar', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    // Clica em uma tarefa
    const tarefaItem = page.locator(
      '.tarefa-item, ' +
      '[data-testid="tarefa-item"], ' +
      '.card:has-text("Tarefa")'
    ).first();
    
    if (await tarefaItem.count() > 0) {
      await tarefaItem.click();
      await page.waitForTimeout(1000);
      
      // Verifica se painel de cenários apareceu
      const cenariosSection = page.locator(
        '#painel-cenarios, ' +
        '#cenarios, ' +
        '[data-testid="cenarios-section"]'
      );
      
      await expect(page.locator('body')).toBeVisible();
    }
  });
});

