/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./script.js",
    "./js/**/*.js"
  ],
  darkMode: 'class', // Usa classe para dark mode
  theme: {
    extend: {
      colors: {
        // Cores de tema usando variáveis CSS
        'theme-bg': 'var(--color-bg)',
        'theme-bg-secondary': 'var(--color-bg-secondary)',
        'theme-bg-hover': 'var(--color-bg-hover)',
        'theme-text': 'var(--color-text)',
        'theme-text-secondary': 'var(--color-text-secondary)',
        'theme-text-tertiary': 'var(--color-text-tertiary)',
        'theme-text-heading': 'var(--color-text-heading)',
        'theme-border': 'var(--color-border)',
        'theme-border-hover': 'var(--color-border-hover)',
        'theme-action-primary': 'var(--color-action-primary)',
        'theme-action-danger': 'var(--color-action-danger)',
        'theme-action-success': 'var(--color-action-success)',
        'theme-status-pendente': 'var(--color-status-pendente)',
        'theme-status-aprovado': 'var(--color-status-aprovado)',
        'theme-status-falhou': 'var(--color-status-falhou)',
      },
    },
  },
  plugins: [],
}

