import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './tests/setup.js',
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/tests/e2e/**', // Excluir testes E2E do Playwright
      '**/*.spec.js' // Excluir arquivos .spec.js (Playwright)
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'tests/',
        '*.config.js',
        'firebase.json',
        'firestore.rules',
        'dist/',
        'docs/',
        'index.html',
        'script.js' // Arquivo legado em refatoração
      ],
      include: [
        'js/**/*.js'
      ],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60,
        statements: 70
      }
    }
  }
});

