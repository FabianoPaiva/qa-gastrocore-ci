import { test, expect } from '../fixtures/auth.fixture';
import { SPRINT3_MASS } from '../masses/sprint3.mass';

test.describe('GastroCore Lab — Suíte E2E Principal (Esteira CI)', () => {
  test('CT-CI-01: Carrega a aplicação pública GastroCore Lab sem erros críticos e exibe tela de acesso', async ({
    page,
    authPage,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await authPage.openApp('/');
    await expect(page.locator('body')).toBeVisible();

    const bodyText = await authPage.getBodyText();
    expect(bodyText.trim().length).toBeGreaterThan(20);
    expect(pageErrors).toEqual([]);
  });

  test('CT-CI-02: Alterna para modo de acesso operacional via PIN e garante que contas Master Admin não estão expostas', async ({
    authPage,
  }) => {
    await authPage.openApp('/');
    await authPage.resetClientSession();
    await authPage.openApp('/');
    await authPage.openPinMode();

    const bodyText = await authPage.getBodyText();
    for (const restricted of SPRINT3_MASS.pinSecurity.restrictedNamesNotInQuickList) {
      expect(bodyText.toLowerCase()).not.toContain(restricted.toLowerCase());
    }
  });

  test('CT-CI-03: Garante que nenhuma credencial sensível ou valor financeiro em R$ vaza na tela pública inicial', async ({
    authPage,
  }) => {
    await authPage.openApp('/');
    const bodyText = await authPage.getBodyText();

    expect(bodyText).not.toMatch(SPRINT3_MASS.pinSecurity.forbiddenFinancialPatterns);
    expect(bodyText).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/);
  });

  test('CT-CI-04: Valida responsividade Mobile (390x844) do GastroCore Lab sem overflow horizontal', async ({
    page,
    authPage,
  }) => {
    await page.setViewportSize(SPRINT3_MASS.mobileViewport);
    await authPage.openApp('/');

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });

    expect(hasHorizontalOverflow).toBe(false);
  });
});
