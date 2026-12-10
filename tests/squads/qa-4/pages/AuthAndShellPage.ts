import { Locator, Page } from '@playwright/test';

export class AuthAndShellPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitLoginButton: Locator;
  readonly pinTabButton: Locator;
  readonly pinInput: Locator;
  readonly pinSubmitButton: Locator;
  readonly backofficeHoldButton: Locator;
  readonly auditLockBadge: Locator;
  readonly drawerContainer: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page
      .locator(
        'input[type="email"], input[name*="email" i], input[placeholder*="email" i], input[placeholder*="e-mail" i]',
      )
      .first();
    this.passwordInput = page
      .locator('input[type="password"], input[name*="password" i], input[placeholder*="senha" i]')
      .first();
    this.submitLoginButton = page
      .locator('button[type="submit"], button:has-text("Entrar"), button:has-text("Acessar")')
      .first();
    this.pinTabButton = page
      .locator(
        'button:has-text("Cozinha PIN"), button:has-text("PIN"), [role="tab"]:has-text("PIN")',
      )
      .first();
    this.pinInput = page
      .locator('input[inputmode="numeric"], input[maxlength="4"], input[placeholder*="PIN" i], input[name*="pin" i]')
      .first();
    this.pinSubmitButton = page
      .locator('button:has-text("Confirmar"), button:has-text("Entrar com PIN"), button[type="submit"]')
      .last();
    this.backofficeHoldButton = page.locator(
      'button:has-text("Segure p/ Backoffice"), button:has-text("Backoffice")',
    );
    this.auditLockBadge = page.locator(
      ':text-matches("Auditoria:\\s*Bloqueada|Auditoria\\s*Bloqueada", "i")',
    );
    this.drawerContainer = page.locator(
      '[role="dialog"], aside[data-state="open"], [class*="drawer" i][class*="open" i], [data-testid*="drawer" i]',
    );
  }

  async openApp(url = '/'): Promise<void> {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async resetClientSession(): Promise<void> {
    await this.page.context().clearCookies();
    await this.page
      .evaluate(() => {
        try {
          window.localStorage.clear();
          window.sessionStorage.clear();
        } catch {
          // ignora caso origin ainda seja about:blank
        }
      })
      .catch(() => {});
  }

  async loginWithEmail(email: string, password: string): Promise<void> {
    if (!email || !password) {
      throw new Error('Credenciais de e-mail/senha nao configuradas nas variaveis de ambiente.');
    }
    if (await this.emailInput.isVisible()) {
      await this.emailInput.fill(email);
      await this.passwordInput.fill(password);
      await this.submitLoginButton.click();
    }
  }

  async openPinMode(): Promise<void> {
    if (await this.pinTabButton.isVisible()) {
      await this.pinTabButton.click();
    }
  }

  async enterPin(pin: string): Promise<void> {
    if (!pin) {
      throw new Error('PIN operacional nao configurado nas variaveis de ambiente.');
    }
    await this.openPinMode();
    if (await this.pinInput.isVisible()) {
      await this.pinInput.fill(pin);
      if (await this.pinSubmitButton.isVisible()) {
        await this.pinSubmitButton.click();
      } else {
        await this.pinInput.press('Enter');
      }
    } else {
      for (const digit of pin) {
        const digitBtn = this.page.getByRole('button', { name: digit, exact: true });
        if (await digitBtn.isVisible()) {
          await digitBtn.click();
        } else {
          await this.page.keyboard.press(digit);
        }
      }
    }
  }

  async pressEscapeKey(): Promise<void> {
    await this.page.keyboard.press('Escape');
  }

  async getBodyText(): Promise<string> {
    return (await this.page.locator('body').textContent()) ?? '';
  }
}
