// Setup global para testes
import { vi } from 'vitest';
import { JSDOM } from 'jsdom';

// Configura DOM global para testes
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  url: 'http://localhost',
  pretendToBeVisual: true,
  resources: 'usable'
});

global.window = dom.window;
global.document = dom.window.document;
global.navigator = dom.window.navigator;
global.HTMLElement = dom.window.HTMLElement;
global.Blob = dom.window.Blob;
global.URL = dom.window.URL;
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

// Mock de alert e confirm
global.alert = vi.fn();
global.confirm = vi.fn(() => true);
global.prompt = vi.fn(() => '1');

// Mock de window.open
global.window.open = vi.fn(() => ({
  document: {
    write: vi.fn(),
    close: vi.fn()
  },
  focus: vi.fn(),
  print: vi.fn()
}));

// Mock de console para evitar poluição nos testes
global.console.error = vi.fn();
global.console.log = vi.fn();
global.console.warn = vi.fn();

