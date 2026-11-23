import { defineConfig } from '@playwright/test';
import { delimiter, join } from 'node:path';
// Playwright uses taskkill to tear down process trees on Windows.
if (process.platform === 'win32' && process.env.SystemRoot)
  process.env.PATH = `${process.env.PATH}${delimiter}${join(process.env.SystemRoot, 'System32')}`;
export default defineConfig({
  testDir: './e2e',
  globalTeardown: './e2e/teardown.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  expect: { timeout: 15000 },
  use: {
    baseURL: 'http://localhost:4200',
    browserName: 'chromium',
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath:
        process.env.PLAYWRIGHT_CHROME_PATH ||
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    },
  },
  webServer: [
    {
      command: 'node scripts/e2e-backend.mjs',
      url: 'http://localhost:18080/v3/api-docs',
      timeout: 120000,
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev',
      url: 'http://localhost:4200',
      timeout: 60000,
      reuseExistingServer: false,
      env: { VITE_API_URL: 'http://localhost:18080/api' },
    },
  ],
});
