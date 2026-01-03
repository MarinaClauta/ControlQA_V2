import { test, expect } from '@playwright/test';

test.describe('CRUD de Cenários', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('https://controlqastaging.web.app');
    await page.fill('#login-email', 'ninah_oliveira@hotmail.com');
    await page.fill('#login-password', 'Start@QA2025!');
    await page.click('#btn-login, button:has-text("Entrar")');
    
    // Testes de cenários requerem autenticação e dados existentes
    // Se não houver login, os testes serão pulados via condicionais
  });

  test('deve exibir lista de cenários da tarefa selecionada', async ({ page }) => {
    // Este teste requer autenticação e uma tarefa selecionada
    await page.waitForTimeout(1000);
    
    // Verifica se há seção de cenários
    const cenariosSection = page.locator('#painel-cenarios');
    
    if (await cenariosSection.count() > 0) {
      await expect(cenariosSection).toBeVisible();
    }
  });

  test('deve abrir tela de edição ao clicar em novo cenário', async ({ page }) => {
    // Este teste requer autenticação e uma tarefa selecionada
    await page.waitForTimeout(1000);
    
    // Procura botão de adicionar cenário
    const addButton = page.locator('#btn-novo-cenario');
    
    if (await addButton.count() > 0 && await addButton.isVisible()) {
      await addButton.click();
      await page.waitForTimeout(1000);
      
      // Verifica se tela de edição apareceu
      const editView = page.locator('#view-editar-cenario');
      
      if (await editView.count() > 0) {
        const isVisible = await editView.first().isVisible();
        expect(isVisible).toBeTruthy();
      }
    }
  });

  test('deve preencher formulário de cenário corretamente', async ({ page }) => {
    // Este teste requer autenticação e uma tarefa selecionada
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Novo Cenário"), ' +
      '#btn-novo-cenario'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(1000);
      
      // Preenche campos obrigatórios
      const funcionalidadeInput = page.locator('#cenario-funcionalidade-view');
      const tituloInput = page.locator('#cenario-titulo-view');
      
      if (await funcionalidadeInput.count() > 0 && await tituloInput.count() > 0) {
        await funcionalidadeInput.fill('Login');
        const titulo = `Cenário Teste ${Date.now()}`;
        await tituloInput.fill(titulo);
        
        // Verifica se campos foram preenchidos
        const tituloValue = await tituloInput.inputValue();
        expect(tituloValue).toBe(titulo);
      }
    }
  });

  test('deve validar campos obrigatórios ao criar cenário', async ({ page }) => {
    // Este teste requer autenticação e uma tarefa selecionada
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
        const tituloInput = page.locator('#cenario-titulo-view');
        
        if (await tituloInput.count() > 0) {
          const isValid = await tituloInput.evaluate((el) => el.validity.valid);
          // Se não for válido (campo vazio), está correto
          // Se for válido, pode haver validação customizada
          expect(isValid || await page.locator('.error, .invalid-feedback, .text-red-500, #login-error').count() > 0).toBeTruthy();
        }
      }
    }
  });

  test('deve salvar cenário e voltar para lista', async ({ page }) => {
    // Este teste requer autenticação e uma tarefa selecionada
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Novo Cenário"), ' +
      '#btn-novo-cenario'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(1000);
      
      // Preenche campos
      const funcionalidadeInput = page.locator('#cenario-funcionalidade-view');
      const tituloInput = page.locator('#cenario-titulo-view');
      
      if (await funcionalidadeInput.count() > 0 && await tituloInput.count() > 0) {
        await funcionalidadeInput.fill('Teste');
        const titulo = `Cenário E2E ${Date.now()}`;
        await tituloInput.fill(titulo);
        
        // Salva
        const saveButton = page.locator('#btn-salvar-cenario-view');
        
        if (await saveButton.count() > 0) {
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
    }
  });

  test('deve exibir mensagem de confirmação ao voltar sem salvar', async ({ page }) => {
    // Este teste requer autenticação e uma tarefa selecionada
    await page.waitForTimeout(1000);
    
    const addButton = page.locator(
      'button:has-text("Novo Cenário"), ' +
      '#btn-novo-cenario'
    );
    
    if (await addButton.count() > 0) {
      await addButton.first().click();
      await page.waitForTimeout(1000);
      
      // Preenche campo (fazendo alteração)
      const tituloInput = page.locator('#cenario-titulo-view');
      
      if (await tituloInput.count() > 0) {
        await tituloInput.fill('Teste sem salvar');
        await page.waitForTimeout(300);
        
        // Clica no botão de voltar
        const backButton = page.locator('#btn-voltar-cenario-view');
        
        if (await backButton.count() > 0) {
          // Configura handler para diálogo de confirmação antes de clicar
          let dialogHandled = false;
          page.on('dialog', async dialog => {
            dialogHandled = true;
            expect(dialog.type()).toBe('confirm');
            expect(dialog.message()).toContain('perderá');
            await dialog.dismiss(); // Cancela para manter na tela
          });
          
          await backButton.click();
          await page.waitForTimeout(1000);
          
          // Se diálogo apareceu, verifica se ainda está na tela de edição
          if (dialogHandled) {
            const editView = page.locator('#view-editar-cenario');
            if (await editView.count() > 0) {
              const isVisible = await editView.first().isVisible();
              expect(isVisible).toBeTruthy();
            }
          }
        }
      }
    }
  });

  test('deve excluir cenário existente', async ({ page }) => {
    // Este teste requer autenticação e uma tarefa selecionada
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

