import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './probe', testMatch: 'catalog.spec.ts', outputDir: 'probe-results',
  retries: 0, workers: 2, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4317' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'pixel7', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'node scripts/serve.mjs --sales-fixture', url: 'http://127.0.0.1:4317', reuseExistingServer: false },
});
