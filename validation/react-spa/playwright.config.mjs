import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4325', trace: 'retain-on-failure' },
  webServer: { command: 'node e2e/host.mjs', url: 'http://127.0.0.1:4325/mdm/product' },
});
