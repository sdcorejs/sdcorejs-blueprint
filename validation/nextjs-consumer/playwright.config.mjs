import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  retries: 0,
  use: { baseURL: 'http://127.0.0.1:4321', trace: 'retain-on-failure' },
  webServer: [
    { command: 'node e2e/api.mjs', url: 'http://127.0.0.1:4322/health' },
    {
      command: 'npm start',
      url: 'http://127.0.0.1:4321/access',
      env: {
        PRODUCT_API_ORIGIN: 'http://127.0.0.1:4322',
        CATALOG_API_ORIGIN: 'http://127.0.0.1:4322',
        SITE_ORIGIN: 'http://127.0.0.1:4321',
        CATALOG_WEBHOOK_SECRET: 'local-publish-only',
      },
    },
  ],
});
