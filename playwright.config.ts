import { defineConfig, devices } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carrega .env.local e .env em execução local sem sobrescrever variáveis injetadas no CI
for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.join(__dirname, envFile);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf-8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex > 0) {
        const key = trimmed.slice(0, eqIndex).trim();
        const rawVal = trimmed.slice(eqIndex + 1).trim();
        const value = rawVal.replace(/^['"]|['"]$/g, '');
        if (value && !(key in process.env)) {
          process.env[key] = value;
        }
      }
    }
  }
}

const baseURL = process.env.BASE_URL || 'https://lab.gastrocore.cesic.com.br';

export default defineConfig({
  testDir: './tests/squads/qa-4',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'chromium',
      testMatch: ['e2e/gastrocore-lab-ci.spec.ts'],
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'firefox',
      testMatch: ['e2e/gastrocore-lab-ci.spec.ts'],
      use: {
        ...devices['Desktop Firefox'],
      },
    },
    {
      name: 'webkit',
      testMatch: ['e2e/gastrocore-lab-ci.spec.ts'],
      use: {
        ...devices['Desktop Safari'],
      },
    },
    {
      name: 'e2e-sprint3-rbac-pin-rdc216',
      testMatch: ['e2e/rbac-pin-responsividade.spec.ts', 'e2e/rdc216-auditoria-despensa.spec.ts'],
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1366, height: 820 },
      },
    },
    {
      name: 'e2e-sprint3-mobile-390x844',
      testMatch: ['e2e/rbac-pin-responsividade.spec.ts'],
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'api-sprint3-negativos-contratos',
      testMatch: ['api/sprint3-negativos-contratos.spec.ts'],
    },
  ],
});
