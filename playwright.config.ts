import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  workers: 2,
  use: {
    baseURL: 'http://127.0.0.1:4387',
    viewport: { width: 1280, height: 860 },
    colorScheme: 'light',
    locale: 'fr-FR',
  },
  webServer: {
    command: 'pnpm preview:worker --port 4387',
    url: 'http://127.0.0.1:4387',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
