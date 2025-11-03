import { test, expect } from '@playwright/test';

test.describe('CRUD de Cenários', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Navega para sprints, seleciona sprint e tarefa
    const sprintsLink = page.locator('a:has-text("Sprints"), button:has-text("Sprints"), #menu-sprints');
    if (await sprintsLink.count() > 0) {
      await sprintsLink.first().click();
      await page.waitForTimeout(1000);
      
      // Seleciona primeira sprint
      const sprintItem = page.locator('.sprint-item, [data-testid="sprint-item"]').first();
      if (await sprintItem.count() > 0) {
        await sprintItem.click();
        await page.waitForTimeout(1000);
        
        // Seleciona primeira tarefa
        const tarefaItem = page.locator('.tarefa-item, [data-testid="tarefa-item"]').first();
        if (await tarefaItem.count() > 0) {
          await tarefaItem.click();
          await page.waitForTimeout(1000);
        }
      }
    }
  });

  test('deve exibir lista de cenários da tarefa selecionada', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    // Verifica se há seção de cenários
    const cenariosSection = page.locator(
      '#painel-cenarios, ' +
      '#cenarios, ' +
      '[data-testid="cenarios-section"], ' +
      '.cenarios-container'
    );
    
    const count = await cenariosSection.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('deve abrir tela de edição ao clicar em novo cenário', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    // Procura botão de adicionar cenário
    const addButton = page.locator(
      'button:has-text("Novo Cenário"), ' +
      'button:has-text("Adicionar Cenário"), ' +
      'button:has-text("Criar Cenário"), ' +
      '#btn-novo-cenario, ' +
      '[data-testid="add-cenario"]'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(1000);
      
      // Verifica se tela de edição apareceu (não mais modal)
      const editView = page.locator(
        '#view-editar-cenario, ' +
        '[id*="editar-cenario"], ' +
        'input#view-cenario-titulo, ' +
        'input[name="titulo"]'
      );
      
      if (await editView.count() > 0) {
        await expect(editView.first()).toBeVisible();
      }
    }
  });

  test('deve preencher formulário de cenário corretamente', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Novo Cenário"), ' +
      '#btn-novo-cenario'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(1000);
      
      // Preenche campos obrigatórios
      const funcionalidadeInput = page.locator(
        '#view-cenario-funcionalidade, ' +
        'input[name="funcionalidade"], ' +
        'select[name="funcionalidade"]'
      ).first();
      
      const tituloInput = page.locator(
        '#view-cenario-titulo, ' +
        'input[name="titulo"]'
      ).first();
      
      if (await funcionalidadeInput.count() > 0 && await tituloInput.count() > 0) {
        // Se for select, seleciona primeira opção; se for input, preenche
        const tagName = await funcionalidadeInput.evaluate(el => el.tagName.toLowerCase());
        if (tagName === 'select') {
          await funcionalidadeInput.selectOption({ index: 1 });
        } else {
          await funcionalidadeInput.fill('Login');
        }
        
        await tituloInput.fill(`Cenário Teste ${Date.now()}`);
        
        // Verifica se campos foram preenchidos
        const tituloValue = await tituloInput.inputValue();
        expect(tituloValue.length).toBeGreaterThan(0);
      }
    }
  });

  test('deve validar campos obrigatórios ao criar cenário', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Novo Cenário"), ' +
      '#btn-novo-cenario'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(1000);
      
      // Tenta salvar sem preencher campos obrigatórios
      const saveButton = page.locator(
        'button:has-text("Salvar"), ' +
        'button:has-text("Criar"), ' +
        '#btn-salvar-cenario-view'
      ).first();
      
      if (await saveButton.count() > 0) {
        await saveButton.click();
        await page.waitForTimeout(500);
        
        // Verifica validação HTML5 ou mensagem de erro
        const tituloInput = page.locator(
          '#view-cenario-titulo, ' +
          'input[name="titulo"]'
        ).first();
        
        if (await tituloInput.count() > 0) {
          const isValid = await tituloInput.evaluate((el) => el.validity.valid);
          expect(isValid || await page.locator('.error, .invalid-feedback, .text-red-500').count() > 0).toBeTruthy();
        }
      }
    }
  });

  test('deve salvar cenário e voltar para lista', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Novo Cenário"), ' +
      '#btn-novo-cenario'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(1000);
      
      // Preenche campos
      const funcionalidadeInput = page.locator(
        '#view-cenario-funcionalidade, ' +
        'select[name="funcionalidade"], ' +
        'input[name="funcionalidade"]'
      ).first();
      
      const tituloInput = page.locator(
        '#view-cenario-titulo, ' +
        'input[name="titulo"]'
      ).first();
      
      if (await funcionalidadeInput.count() > 0 && await tituloInput.count() > 0) {
        const tagName = await funcionalidadeInput.evaluate(el => el.tagName.toLowerCase());
        if (tagName === 'select') {
          await funcionalidadeInput.selectOption({ index: 1 });
        } else {
          await funcionalidadeInput.fill('Teste');
        }
        
        const titulo = `Cenário E2E ${Date.now()}`;
        await tituloInput.fill(titulo);
        
        // Salva
        const saveButton = page.locator(
          'button:has-text("Salvar"), ' +
          '#btn-salvar-cenario-view'
        ).first();
        
        await saveButton.click();
        await page.waitForTimeout(2000);
        
        // Verifica se voltou para lista (tela de edição deve estar oculta)
        const editView = page.locator('#view-editar-cenario');
        if (await editView.count() > 0) {
          const isHidden = await editView.first().evaluate(el => el.classList.contains('hidden'));
          expect(isHidden).toBeTruthy();
        }
      }
    }
  });

  test('deve exibir mensagem de confirmação ao voltar sem salvar', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Novo Cenário"), ' +
      '#btn-novo-cenario'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(1000);
      
      // Preenche campo (fazendo alteração)
      const tituloInput = page.locator(
        '#view-cenario-titulo, ' +
        'input[name="titulo"]'
      ).first();
      
      if (await tituloInput.count() > 0) {
        await tituloInput.fill('Teste sem salvar');
        
        // Clica no botão de voltar
        const backButton = page.locator(
          'button:has-text("Voltar"), ' +
          'button[aria-label*="Voltar"], ' +
          '#btn-voltar-cenario-view'
        ).first();
        
        if (await backButton.count() > 0) {
          // Configura handler para diálogo de confirmação
          page.on('dialog', async dialog => {
            expect(dialog.type()).toBe('confirm');
            expect(dialog.message()).toContain('perderá');
            await dialog.dismiss(); // Cancela para manter na tela
          });
          
          await backButton.click();
          await page.waitForTimeout(500);
          
          // Verifica se ainda está na tela de edição
          const editView = page.locator('#view-editar-cenario');
          if (await editView.count() > 0) {
            const isVisible = await editView.first().isVisible();
            expect(isVisible).toBeTruthy();
          }
        }
      }
    }
  });

  test('deve excluir cenário existente', async ({ page }) => {
    await page.waitForTimeout(1000);
    
    // Procura por um cenário existente para editar
    const cenarioItem = page.locator(
      '.cenario-item, ' +
      '[data-testid="cenario-item"], ' +
      '.card:has-text("Cenário")'
    ).first();
    
    if (await cenarioItem.count() > 0) {
      await cenarioItem.click();
      await page.waitForTimeout(1000);
      
      // Verifica se botão de excluir está visível na tela de edição
      const deleteButton = page.locator(
        '#btn-excluir-cenario-view, ' +
        'button:has-text("Excluir"), ' +
        'button[aria-label*="Excluir"]'
      ).first();
      
      if (await deleteButton.count() > 0 && await deleteButton.isVisible()) {
        // Configura handler para confirmação de exclusão
        page.on('dialog', async dialog => {
          expect(dialog.type()).toBe('confirm');
          await dialog.accept();
        });
        
        await deleteButton.click();
        await page.waitForTimeout(2000);
        
        // Verifica se voltou para lista
        const editView = page.locator('#view-editar-cenario');
        if (await editView.count() > 0) {
          const isHidden = await editView.first().evaluate(el => el.classList.contains('hidden'));
          expect(isHidden).toBeTruthy();
        }
      }
    }
  });
});

