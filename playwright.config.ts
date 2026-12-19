import { defineConfig } from '@playwright/test';

const siteBase = (process.env.SITE_BASE || '/').replace(/\/$/, '');
const baseURL = `http://127.0.0.1:4322${siteBase}/`;

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --port 4322',
    url: `${baseURL}es/`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
