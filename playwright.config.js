import { defineConfig, devices } from '@playwright/test';

/**
 * Configuração do Playwright para testes E2E
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests/e2e',
  
  /* Timeout para cada teste */
  timeout: 30 * 1000,
  
  /* Expect timeout */
  expect: {
    timeout: 10000
  },
  
  /* Rodar testes em paralelo */
  fullyParallel: true,
  
  /* Falhar o build se houver testes ignorados */
  forbidOnly: !!process.env.CI,
  
  /* Não retentar em CI */
  retries: process.env.CI ? 2 : 0,
  
  /* Número de workers em paralelo */
  workers: process.env.CI ? 1 : undefined,
  
  /* Configuração de reporter */
  reporter: [
    ['html'],
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }]
  ],
  
  /* Opções compartilhadas para todos os projetos */
  use: {
    /* Base URL para usar em ações como `await page.goto('/')` */
    baseURL: 'http://localhost:5500', // Ajuste se necessário
    // baseURL: 'http://127.0.0.1:3000',
    
    /* Coletar trace quando retentar o teste falho */
    trace: 'on-first-retry',
    
    /* Screenshots apenas em falhas */
    screenshot: 'only-on-failure',
    
    /* Vídeo apenas em falhas */
    video: 'retain-on-failure',
  },

  /* Configurar projetos para diferentes navegadores */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    /* Testes mobile */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },
  ],

  /* Rodar servidor local antes de iniciar os testes */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://127.0.0.1:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});

