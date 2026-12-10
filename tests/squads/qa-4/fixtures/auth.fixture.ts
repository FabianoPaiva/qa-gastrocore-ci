import { test as base, expect, APIRequestContext } from '@playwright/test';
import {
  buildPostgRestHeaders,
  getSprint3Config,
  Sprint3RuntimeConfig,
} from '../helpers/env.helper';
import { AuthAndShellPage } from '../pages/AuthAndShellPage';
import { KdsAndThermalPage } from '../pages/KdsAndThermalPage';

export interface Sprint3Fixtures {
  config: Sprint3RuntimeConfig;
  restContext: APIRequestContext;
  restBaseUrl: string;
  authPage: AuthAndShellPage;
  kdsPage: KdsAndThermalPage;
  loginAsManager: () => Promise<void>;
  loginAsChefPin: () => Promise<void>;
  loginAsAttendantPin: () => Promise<void>;
}

export const test = base.extend<Sprint3Fixtures>({
  config: async ({}, use) => {
    await use(getSprint3Config());
  },

  restBaseUrl: async ({ config }, use) => {
    expect(config.supabaseUrl, 'SUPABASE_URL deve estar configurada no ambiente').toBeTruthy();
    await use(`${config.supabaseUrl}/rest/v1`);
  },

  restContext: async ({ playwright, config }, use) => {
    expect(
      config.supabaseAnonKey,
      'SUPABASE_ANON_KEY deve estar configurada no ambiente',
    ).toBeTruthy();
    const ctx = await playwright.request.newContext({
      extraHTTPHeaders: buildPostgRestHeaders(config.supabaseAnonKey),
    });
    await use(ctx);
    await ctx.dispose();
  },

  authPage: async ({ page }, use) => {
    await use(new AuthAndShellPage(page));
  },

  kdsPage: async ({ page }, use) => {
    await use(new KdsAndThermalPage(page));
  },

  loginAsManager: async ({ authPage, config }, use) => {
    await use(async () => {
      await authPage.openApp('/');
      await authPage.loginWithEmail(config.managerEmail, config.managerPassword);
    });
  },

  loginAsChefPin: async ({ authPage, config }, use) => {
    await use(async () => {
      await authPage.openApp(config.labBaseUrl);
      await authPage.enterPin(config.chefPin);
    });
  },

  loginAsAttendantPin: async ({ authPage, config }, use) => {
    await use(async () => {
      await authPage.openApp(config.labBaseUrl);
      await authPage.enterPin(config.attendantPin);
    });
  },
});

export { expect };
