import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  retries: 0,
  timeout: 45000,
  webServer: [
    {
      command: 'npm --prefix ../nextjs-consumer start',
      url: 'http://127.0.0.1:4321/access',
      env: { PRODUCT_API_ORIGIN: 'http://127.0.0.1:4330', SITE_ORIGIN: 'http://127.0.0.1:4321' },
    },
    {
      command: 'node ../angular-consumer/scripts/serve.mjs --sales-nest',
      url: 'http://127.0.0.1:4317',
    },
  ],
});
