import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4329', trace: 'off' },
  webServer: { command: 'node scripts/serve-dist.mjs 4329', port: 4329, reuseExistingServer: true, timeout: 60_000 },
  reporter: 'list',
});
