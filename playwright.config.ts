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
    command:
      'node e2e/build-fixtures.ts && pnpm preview:worker --port 4387 --assets .wrangler/e2e-dist --persist-to .wrangler/e2e-state',
    url: 'http://127.0.0.1:4387',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
