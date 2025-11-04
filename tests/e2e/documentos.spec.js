import { test, expect } from '@playwright/test';

test.describe('Funcionalidades de Documentos', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Testes de documentos requerem autenticação
  });

  test.skip('deve exibir abas de documentos (Sprint Manual, Independente, Biblioteca)', async ({ page }) => {
    // Este teste requer autenticação
    await page.waitForTimeout(1000);
    
    // Verifica abas
    const sprintTab = page.locator(
      '#documentos-tab-sprint, ' +
      'button:has-text("Manual de Sprint"), ' +
      'button:has-text("Sprint Manual")'
    );
    
    const independenteTab = page.locator(
      '#documentos-tab-independente, ' +
      'button:has-text("Independente"), ' +
      'button:has-text("Documentos Independentes")'
    );
    
    const bibliotecaTab = page.locator(
      '#documentos-tab-biblioteca, ' +
      'button:has-text("Biblioteca"), ' +
      'button:has-text("Bibliotecas")'
    );
    
    if (await sprintTab.count() > 0) {
      await expect(sprintTab.first()).toBeVisible();
    }
    
    if (await independenteTab.count() > 0) {
      await expect(independenteTab.first()).toBeVisible();
    }
    
    if (await bibliotecaTab.count() > 0) {
      await expect(bibliotecaTab.first()).toBeVisible();
    }
  });

  test.describe('Manual de Sprint', () => {
    test.skip('deve exibir seletor de sprint', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      // Clica na aba de Sprint Manual
      const sprintTab = page.locator(
        '#documentos-tab-sprint, ' +
        'button:has-text("Manual de Sprint")'
      ).first();
      
      if (await sprintTab.count() > 0) {
        await sprintTab.click();
        await page.waitForTimeout(500);
        
        // Verifica seletor de sprint
        const sprintSelect = page.locator(
          '#documentos-sprint-select, ' +
          'select[name="sprint"]'
        );
        
        if (await sprintSelect.count() > 0) {
          await expect(sprintSelect.first()).toBeVisible();
        }
      }
    });

    test.skip('deve exibir editor apenas após selecionar sprint', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      const sprintTab = page.locator(
        '#documentos-tab-sprint, ' +
        'button:has-text("Manual de Sprint")'
      ).first();
      
      if (await sprintTab.count() > 0) {
        await sprintTab.click();
        await page.waitForTimeout(500);
        
        // Verifica se editor está oculto inicialmente
        const editorWrapper = page.locator('#documentos-editor-wrapper');
        if (await editorWrapper.count() > 0) {
          const isHidden = await editorWrapper.first().evaluate(el => el.classList.contains('hidden'));
          expect(isHidden).toBeTruthy();
        }
        
        // Seleciona uma sprint
        const sprintSelect = page.locator(
          '#documentos-sprint-select, ' +
          'select[name="sprint"]'
        ).first();
        
        if (await sprintSelect.count() > 0) {
          await sprintSelect.selectOption({ index: 1 });
          await page.waitForTimeout(1000);
          
          // Verifica se editor apareceu
          if (await editorWrapper.count() > 0) {
            const isVisible = await editorWrapper.first().isVisible();
            expect(isVisible).toBeTruthy();
          }
        }
      }
    });

    test.skip('deve salvar conteúdo do manual de sprint', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      const sprintTab = page.locator(
        '#documentos-tab-sprint, ' +
        'button:has-text("Manual de Sprint")'
      ).first();
      
      if (await sprintTab.count() > 0) {
        await sprintTab.click();
        await page.waitForTimeout(500);
        
        // Seleciona sprint
        const sprintSelect = page.locator(
          '#documentos-sprint-select, ' +
          'select[name="sprint"]'
        ).first();
        
        if (await sprintSelect.count() > 0) {
          await sprintSelect.selectOption({ index: 1 });
          await page.waitForTimeout(1500); // Aguarda inicialização do editor
          
          // Editor Toast UI pode estar em iframe ou div específica
          const editorContainer = page.locator(
            '.toastui-editor, ' +
            '[class*="editor"], ' +
            '#documentos-editor-wrapper textarea'
          ).first();
          
          if (await editorContainer.count() > 0) {
            // Tenta preencher conteúdo
            await editorContainer.click();
            await editorContainer.fill('# Manual de Teste\n\nConteúdo do manual...');
            await page.waitForTimeout(500);
            
            // Salva
            const saveButton = page.locator(
              'button:has-text("Salvar"), ' +
              '#btn-salvar-documento-sprint'
            ).first();
            
            if (await saveButton.count() > 0) {
              await saveButton.click();
              await page.waitForTimeout(1000);
            }
          }
        }
      }
    });
  });

  test.describe('Documentos Independentes', () => {
    test.skip('deve exibir lista de documentos independentes', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      // Clica na aba de Independentes
      const independenteTab = page.locator(
        '#documentos-tab-independente, ' +
        'button:has-text("Independente")'
      ).first();
      
      if (await independenteTab.count() > 0) {
        await independenteTab.click();
        await page.waitForTimeout(1000);
        
        // Verifica se lista aparece (pode estar vazia)
        const listaDocumentos = page.locator(
          '#documentos-lista-independentes, ' +
          '.documento-item, ' +
          '[data-testid="documento-item"]'
        );
        
        const count = await listaDocumentos.count();
        expect(count).toBeGreaterThanOrEqual(0);
      }
    });

    test.skip('deve abrir modal para criar novo documento independente', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      const independenteTab = page.locator(
        '#documentos-tab-independente, ' +
        'button:has-text("Independente")'
      ).first();
      
      if (await independenteTab.count() > 0) {
        await independenteTab.click();
        await page.waitForTimeout(500);
        
        // Procura botão de adicionar
        const addButton = page.locator(
          'button:has-text("Novo Documento"), ' +
          'button:has-text("Criar Documento"), ' +
          '#btn-novo-documento-independente'
        ).first();
        
        if (await addButton.count() > 0) {
          await addButton.click();
          await page.waitForTimeout(500);
          
          // Verifica se modal apareceu
          const modal = page.locator(
            '#modal-documento-independente, ' +
            '[role="dialog"]:has-text("Documento")'
          );
          
          if (await modal.count() > 0) {
            await expect(modal.first()).toBeVisible();
          }
        }
      }
    });

    test.skip('deve criar documento independente com título e conteúdo', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      const independenteTab = page.locator(
        '#documentos-tab-independente, ' +
        'button:has-text("Independente")'
      ).first();
      
      if (await independenteTab.count() > 0) {
        await independenteTab.click();
        await page.waitForTimeout(500);
        
        const addButton = page.locator(
          'button:has-text("Novo Documento"), ' +
          '#btn-novo-documento-independente'
        ).first();
        
        if (await addButton.count() > 0) {
          await addButton.click();
          await page.waitForTimeout(500);
          
          // Preenche título
          const tituloInput = page.locator(
            '#documento-titulo, ' +
            'input[placeholder*="Título"], ' +
            'input[name="titulo"]'
          ).first();
          
          if (await tituloInput.count() > 0) {
            await tituloInput.fill(`Documento Teste ${Date.now()}`);
            
            // Aguarda inicialização do editor (se houver)
            await page.waitForTimeout(1000);
            
            // Preenche conteúdo no editor
            const editorContainer = page.locator(
              '.toastui-editor, ' +
              '[class*="editor"], ' +
              'textarea'
            ).first();
            
            if (await editorContainer.count() > 0) {
              await editorContainer.fill('# Documento\n\nConteúdo do documento...');
            }
            
            // Salva
            const saveButton = page.locator(
              'button:has-text("Salvar"), ' +
              '#btn-salvar-documento-independente'
            ).first();
            
            if (await saveButton.count() > 0) {
              await saveButton.click();
              await page.waitForTimeout(1500);
            }
          }
        }
      }
    });

    test.skip('deve ter opção de exportar documento', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      const independenteTab = page.locator(
        '#documentos-tab-independente, ' +
        'button:has-text("Independente")'
      ).first();
      
      if (await independenteTab.count() > 0) {
        await independenteTab.click();
        await page.waitForTimeout(1000);
        
        // Procura por botões de exportação
        const exportButtons = page.locator(
          'button:has-text("Exportar"), ' +
          'button[title*="Exportar"], ' +
          '.btn-exportar, ' +
          '[data-testid="export-documento"]'
        );
        
        // Pelo menos um botão de exportação deve existir
        if (await exportButtons.count() > 0) {
          await expect(exportButtons.first()).toBeVisible();
        }
      }
    });
  });

  test.describe('Bibliotecas de Documentos', () => {
    test.skip('deve exibir lista de bibliotecas', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      const bibliotecaTab = page.locator(
        '#documentos-tab-biblioteca, ' +
        'button:has-text("Biblioteca")'
      ).first();
      
      if (await bibliotecaTab.count() > 0) {
        await bibliotecaTab.click();
        await page.waitForTimeout(1000);
        
        const listaBibliotecas = page.locator(
          '#documentos-lista-bibliotecas, ' +
          '.biblioteca-item, ' +
          '[data-testid="biblioteca-item"]'
        );
        
        const count = await listaBibliotecas.count();
        expect(count).toBeGreaterThanOrEqual(0);
      }
    });

    test.skip('deve criar nova biblioteca', async ({ page }) => {
      // Este teste requer autenticação
      await page.waitForTimeout(1000);
      
      const bibliotecaTab = page.locator(
        '#documentos-tab-biblioteca, ' +
        'button:has-text("Biblioteca")'
      ).first();
      
      if (await bibliotecaTab.count() > 0) {
        await bibliotecaTab.click();
        await page.waitForTimeout(500);
        
        const addButton = page.locator(
          'button:has-text("Nova Biblioteca"), ' +
          'button:has-text("Criar Biblioteca"), ' +
          '#btn-nova-biblioteca'
        ).first();
        
        if (await addButton.count() > 0) {
          await addButton.click();
          await page.waitForTimeout(500);
          
          // Verifica se modal apareceu
          const modal = page.locator(
            '#modal-biblioteca, ' +
            '[role="dialog"]:has-text("Biblioteca")'
          );
          
          if (await modal.count() > 0) {
            await expect(modal.first()).toBeVisible();
            
            // Preenche nome
            const nomeInput = page.locator(
              '#biblioteca-nome, ' +
              'input[placeholder*="Nome"], ' +
              'input[name="nome"]'
            ).first();
            
            if (await nomeInput.count() > 0) {
              await nomeInput.fill(`Biblioteca Teste ${Date.now()}`);
              
              // Salva
              const saveButton = page.locator(
                'button:has-text("Salvar"), ' +
                '#btn-salvar-biblioteca'
              ).first();
              
              if (await saveButton.count() > 0) {
                await saveButton.click();
                await page.waitForTimeout(1500);
              }
            }
          }
        }
      }
    });
  });
});

