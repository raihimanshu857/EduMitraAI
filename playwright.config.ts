import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/browser',
  workers: 1,
  timeout: 90000,
  use: { headless: true, launchOptions: { executablePath: process.env.CHROMIUM_BIN } },
});
