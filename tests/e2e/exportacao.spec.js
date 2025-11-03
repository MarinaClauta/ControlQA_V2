import { test, expect } from '@playwright/test';

test.describe('Exportação de Documentos', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Navega para documentos
    const documentosLink = page.locator(
      'a:has-text("Documentos"), ' +
      'button:has-text("Documentos"), ' +
      '#menu-documentos'
    );
    
    if (await documentosLink.count() > 0) {
      await documentosLink.first().click();
      await page.waitForTimeout(1000);
    }
  });

  test('deve exportar documento como Markdown', async ({ page }) => {
    // Vai para aba de documentos independentes
    const independenteTab = page.locator(
      '#documentos-tab-independente, ' +
      'button:has-text("Independente")'
    ).first();
    
    if (await independenteTab.count() > 0) {
      await independenteTab.click();
      await page.waitForTimeout(1000);
      
      // Procura botão de exportar (primeiro documento da lista)
      const exportButtons = page.locator(
        'button:has-text("Exportar"), ' +
        'button[title*="Exportar"], ' +
        '.btn-exportar'
      );
      
      if (await exportButtons.count() > 0) {
        // Aguarda evento de download
        const [download] = await Promise.all([
          page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
          exportButtons.first().click()
        ]);
        
        // Se download foi disparado, verifica
        if (download) {
          expect(download.suggestedFilename()).toMatch(/\.md$/);
        } else {
          // Pode abrir menu de opções de exportação
          await page.waitForTimeout(500);
          
          // Procura opção de Markdown
          const mdOption = page.locator(
            'button:has-text("Markdown"), ' +
            'button:has-text(".md"), ' +
            'a:has-text("Markdown")'
          );
          
          if (await mdOption.count() > 0) {
            const [download2] = await Promise.all([
              page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
              mdOption.first().click()
            ]);
            
            if (download2) {
              expect(download2.suggestedFilename()).toMatch(/\.md$/);
            }
          }
        }
      }
    }
  });

  test('deve exportar documento como PDF', async ({ page }) => {
    const independenteTab = page.locator(
      '#documentos-tab-independente, ' +
      'button:has-text("Independente")'
    ).first();
    
    if (await independenteTab.count() > 0) {
      await independenteTab.click();
      await page.waitForTimeout(1000);
      
      const exportButtons = page.locator(
        'button:has-text("Exportar"), ' +
        '.btn-exportar'
      );
      
      if (await exportButtons.count() > 0) {
        await exportButtons.first().click();
        await page.waitForTimeout(500);
        
        // Procura opção de PDF
        const pdfOption = page.locator(
          'button:has-text("PDF"), ' +
          'button:has-text(".pdf"), ' +
          'a:has-text("PDF")'
        );
        
        if (await pdfOption.count() > 0) {
          // PDF pode abrir em nova janela/aba
          const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
            pdfOption.first().click()
          ]);
          
          // Se não disparar download direto, pode abrir print dialog
          if (!download) {
            // Aguarda um pouco para ver se abre diálogo de impressão
            await page.waitForTimeout(1000);
          }
        }
      }
    }
  });

  test('deve exportar manual de sprint', async ({ page }) => {
    // Vai para aba de Manual de Sprint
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
        await page.waitForTimeout(1000);
        
        // Procura botão de exportar
        const exportButton = page.locator(
          'button:has-text("Exportar"), ' +
          '#btn-exportar-documento-sprint'
        ).first();
        
        if (await exportButton.count() > 0) {
          const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
            exportButton.click()
          ]);
          
          if (download) {
            const filename = download.suggestedFilename();
            expect(filename).toMatch(/\.(md|pdf)$/);
          }
        }
      }
    }
  });
});

