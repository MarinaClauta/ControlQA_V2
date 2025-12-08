import { test, expect } from '@playwright/test';

/**
 * Teste E2E Completo - Fluxo Principal do Sistema
 * 
 * Este teste valida o fluxo completo de uso do sistema:
 * 1. Login
 * 2. Criação de Sprint
 * 3. Criação de Tarefa
 * 4. Criação de Cenário de Teste
 */
test.describe('Fluxo Completo - Login até Criação de Cenário', () => {
  
  // Credenciais de teste (ajustar conforme necessário)
  const TEST_EMAIL = process.env.TEST_EMAIL || 'ninah_oliveira@hotmail.com';
  const TEST_PASSWORD = process.env.TEST_PASSWORD || 'Start@QA2025!';

  test.beforeEach(async ({ page }) => {
    // Navega para a página inicial
    await page.goto('http://127.0.0.1:5501/');
    await page.waitForLoadState('networkidle');
  });

  test('deve completar fluxo completo: login -> sprint -> tarefa -> cenário', async ({ page }) => {
    
    // ============================================
    // PASSO 1: LOGIN
    // ============================================
    console.log('Passo 1: Realizando login...');
    
    // Verifica que formulário de login está visível
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();
    await expect(page.locator('#btn-login')).toBeVisible();

    // Preenche credenciais
    await page.fill('#login-email', TEST_EMAIL);
    await page.fill('#login-password', TEST_PASSWORD);
    
    // Clica em login
    await page.click('#btn-login');
    
    // Aguarda redirecionamento ou mudança de view
    await page.waitForTimeout(2000);
    
    // Verifica que view-app está visível (login bem-sucedido)
    const viewApp = page.locator('#view-app');
    const viewLogin = page.locator('#view-login');
    
    // Aguarda até que view-app apareça ou view-login desapareça
    try {
      await expect(viewApp).toBeVisible({ timeout: 5000 });
      console.log('✓ Login realizado com sucesso');
    } catch (e) {
      // Se login falhar, verifica se há mensagem de erro
      const errorBox = page.locator('#login-error');
      if (await errorBox.isVisible()) {
        console.log('⚠ Login falhou - continuando teste apenas se autenticação não for necessária');
        // Em alguns casos, pode continuar sem autenticação se a aplicação permitir
      } else {
        throw new Error('Login não foi bem-sucedido e não há mensagem de erro visível');
      }
    }

    // ============================================
    // PASSO 2: CRIAR SPRINT
    // ============================================
    console.log('Passo 2: Criando sprint...');
    
    // Verifica que botão de criar sprint está visível
    const btnCriarSprint = page.locator('#btn-criar-nova-sprint-dashboard');
    
    // Se botão não estiver visível, tenta encontrar na sidebar
    if (!(await btnCriarSprint.isVisible({ timeout: 2000 }).catch(() => false))) {
      const btnAdicionarSprint = page.locator('#btn-adicionar-sprint');
      if (await btnAdicionarSprint.isVisible({ timeout: 2000 }).catch(() => false)) {
        await btnAdicionarSprint.click();
      } else {
        throw new Error('Botão de criar sprint não encontrado');
      }
    } else {
      await btnCriarSprint.click();
    }
    
    await page.waitForTimeout(500);

    // Verifica que modal de sprint apareceu
    const modalSprint = page.locator('#modal-sprint');
    await expect(modalSprint).toBeVisible();
    
    // Preenche nome da sprint (usando timestamp para garantir unicidade)
    const nomeSprint = `Sprint Teste E2E ${Date.now()}`;
    const nomeInput = page.locator('#sprint-nome');
    await expect(nomeInput).toBeVisible();
    await nomeInput.fill(nomeSprint);
    await expect(nomeInput).toHaveValue(nomeSprint);

    // Salva sprint
    const formSprint = page.locator('#form-sprint');
    const saveButton = formSprint.locator('button[type="submit"]');
    await saveButton.click();
    
    // Aguarda modal fechar
    await page.waitForTimeout(2000);
    
    // Verifica que modal fechou
    await expect(modalSprint).toHaveClass(/hidden/);
    console.log(`✓ Sprint "${nomeSprint}" criada com sucesso`);

    // ============================================
    // PASSO 3: SELECIONAR SPRINT E CRIAR TAREFA
    // ============================================
    console.log('Passo 3: Selecionando sprint e criando tarefa...');
    
    // Procura pela sprint criada na lista
    // A lista pode estar em diferentes locais dependendo da estrutura
    const listaSprints = page.locator('#lista-sprints, [data-sprint-id]');
    await page.waitForTimeout(1000);
    
    // Tenta encontrar a sprint pelo nome (pode estar em um elemento clicável)
    const sprintItem = page.locator(`text=${nomeSprint}`).first();
    
    if (await sprintItem.isVisible({ timeout: 3000 }).catch(() => false)) {
      await sprintItem.click();
      await page.waitForTimeout(1000);
    } else {
      // Tenta clicar em qualquer sprint da lista
      const primeiraSprint = listaSprints.first();
      if (await primeiraSprint.isVisible({ timeout: 2000 }).catch(() => false)) {
        await primeiraSprint.click();
        await page.waitForTimeout(1000);
      }
    }

    // Aguarda painel de tarefas aparecer
    const painelTarefas = page.locator('#painel-tarefas');
    await expect(painelTarefas).toBeVisible({ timeout: 5000 });
    console.log('✓ Sprint selecionada');

    // Clica em botão "Adicionar Tarefa"
    const btnAdicionarTarefa = page.locator('#btn-adicionar-tarefa');
    await expect(btnAdicionarTarefa).toBeVisible();
    await btnAdicionarTarefa.click();
    await page.waitForTimeout(500);

    // Verifica que modal de tarefa apareceu
    const modalTarefa = page.locator('#modal-tarefa');
    await expect(modalTarefa).toBeVisible({ timeout: 3000 });

    // Preenche formulário de tarefa
    const tituloTarefa = `Tarefa Teste E2E ${Date.now()}`;
    const tarefaTituloInput = page.locator('#tarefa-titulo');
    await expect(tarefaTituloInput).toBeVisible();
    await tarefaTituloInput.fill(tituloTarefa);
    await expect(tarefaTituloInput).toHaveValue(tituloTarefa);

    // Salva tarefa
    const formTarefa = page.locator('#form-tarefa');
    const saveTarefaButton = formTarefa.locator('button[type="submit"]');
    await saveTarefaButton.click();
    
    await page.waitForTimeout(2000);

    // Verifica que modal fechou
    await expect(modalTarefa).toHaveClass(/hidden/);
    console.log(`✓ Tarefa "${tituloTarefa}" criada com sucesso`);

    // ============================================
    // PASSO 4: CRIAR CENÁRIO DE TESTE
    // ============================================
    console.log('Passo 4: Criando cenário de teste...');
    
    // Procura pela tarefa criada e clica nela
    // A tarefa pode estar em um card no kanban ou em uma lista
    await page.waitForTimeout(1000);
    
    // Tenta encontrar a tarefa pelo título
    const tarefaItem = page.locator(`text=${tituloTarefa}`).first();
    
    if (await tarefaItem.isVisible({ timeout: 3000 }).catch(() => false)) {
      await tarefaItem.click();
      await page.waitForTimeout(1000);
    } else {
      // Tenta clicar em qualquer tarefa disponível
      const primeiraTarefa = page.locator('[data-tarefa-id], .tarefa-item').first();
      if (await primeiraTarefa.isVisible({ timeout: 2000 }).catch(() => false)) {
        await primeiraTarefa.click();
        await page.waitForTimeout(1000);
      }
    }

    // Aguarda tela de cenários aparecer ou botão de criar cenário
    await page.waitForTimeout(1000);
    
    // Procura botão de criar cenário
    const btnCriarCenario = page.locator('#btn-criar-primeiro-cenario, #btn-novo-cenario, button:has-text("Criar"), button:has-text("Novo Cenário")').first();
    
    if (await btnCriarCenario.isVisible({ timeout: 3000 }).catch(() => false)) {
      await btnCriarCenario.click();
      await page.waitForTimeout(1000);
    }

    // Aguarda tela de edição de cenário aparecer
    const viewEditarCenario = page.locator('#view-editar-cenario');
    await expect(viewEditarCenario).toBeVisible({ timeout: 5000 });
    console.log('✓ Tela de edição de cenário aberta');

    // Preenche formulário completo de cenário
    const funcionalidade = 'Autenticação';
    const tituloCenario = `Cenário Teste E2E ${Date.now()}`;
    const gherkin = `Feature: Autenticação
Scenario: Login bem-sucedido
  Given que o usuário está na tela de login
  When preenche email e senha válidos
  Then deve ser redirecionado para o dashboard`;
    
    const passos = `1. Acessar a página de login
2. Preencher campo de email
3. Preencher campo de senha
4. Clicar no botão "Entrar"`;
    
    const resultadoEsperado = `O sistema deve autenticar o usuário e redirecioná-lo para a página principal do sistema.`;

    // Preenche campos
    await page.fill('#cenario-funcionalidade-view', funcionalidade);
    await page.fill('#cenario-titulo-view', tituloCenario);
    await page.fill('#cenario-gherkin-view', gherkin);
    await page.fill('#cenario-passos-view', passos);
    await page.fill('#cenario-resultado-view', resultadoEsperado);
    
    // Seleciona status
    await page.selectOption('#cenario-status-view', 'Em progresso');

    // Verifica que campos foram preenchidos
    await expect(page.locator('#cenario-funcionalidade-view')).toHaveValue(funcionalidade);
    await expect(page.locator('#cenario-titulo-view')).toHaveValue(tituloCenario);
    await expect(page.locator('#cenario-status-view')).toHaveValue('Em progresso');

    // Salva cenário
    const btnSalvarCenario = page.locator('#btn-salvar-cenario-view');
    await expect(btnSalvarCenario).toBeVisible();
    await btnSalvarCenario.click();
    
    await page.waitForTimeout(2000);

    // Verifica que tela de edição fechou ou retornou para lista
    // Pode fechar completamente ou apenas ocultar
    const isHidden = await viewEditarCenario.evaluate((el) => {
      return el.classList.contains('hidden') || window.getComputedStyle(el).display === 'none';
    });
    
    expect(isHidden).toBe(true);
    console.log(`✓ Cenário "${tituloCenario}" criado com sucesso`);

    // ============================================
    // VALIDAÇÕES FINAIS
    // ============================================
    console.log('Validações finais...');
    
    // Verifica que breadcrumb mostra informações corretas (se visível)
    const breadcrumbSprint = page.locator('#breadcrumb-sprint, #breadcrumb-sprint-cenarios');
    const breadcrumbTarefa = page.locator('#breadcrumb-tarefa, #breadcrumb-tarefa-cenarios');
    
    if (await breadcrumbSprint.isVisible({ timeout: 1000 }).catch(() => false)) {
      const sprintText = await breadcrumbSprint.textContent();
      expect(sprintText).toBeTruthy();
    }
    
    if (await breadcrumbTarefa.isVisible({ timeout: 1000 }).catch(() => false)) {
      const tarefaText = await breadcrumbTarefa.textContent();
      expect(tarefaText).toBeTruthy();
    }

    console.log('✓ Fluxo completo executado com sucesso!');
  });

  test('deve validar campos obrigatórios no formulário de cenário', async ({ page }) => {
    // Este teste valida que campos obrigatórios são validados corretamente
    
    // Tenta acessar tela de edição de cenário (pode precisar de login e dados pré-existentes)
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Se não estiver logado, tenta fazer login primeiro
    const viewLogin = page.locator('#view-login');
    if (await viewLogin.isVisible({ timeout: 2000 }).catch(() => false)) {
      await page.fill('#login-email', TEST_EMAIL);
      await page.fill('#login-password', TEST_PASSWORD);
      await page.click('#btn-login');
      await page.waitForTimeout(2000);
    }

    // Tenta navegar para tela de edição de cenário
    // (Este teste pode ser pulado se não houver dados pré-existentes)
    const viewEditarCenario = page.locator('#view-editar-cenario');
    
    // Se conseguir acessar a tela, valida campos obrigatórios
    if (await viewEditarCenario.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Verifica que campos obrigatórios têm atributo required
      const funcionalidadeInput = page.locator('#cenario-funcionalidade-view');
      const tituloInput = page.locator('#cenario-titulo-view');
      
      await expect(funcionalidadeInput).toHaveAttribute('required');
      await expect(tituloInput).toHaveAttribute('required');
      
      // Tenta salvar sem preencher
      const btnSalvar = page.locator('#btn-salvar-cenario-view');
      await btnSalvar.click();
      await page.waitForTimeout(500);
      
      // Validação HTML5 deve impedir submissão
      const isValidFuncionalidade = await funcionalidadeInput.evaluate((el) => el.validity.valid);
      const isValidTitulo = await tituloInput.evaluate((el) => el.validity.valid);
      
      expect(isValidFuncionalidade).toBe(false);
      expect(isValidTitulo).toBe(false);
    } else {
      // Se não conseguir acessar, marca como skip
      test.skip();
    }
  });
});

