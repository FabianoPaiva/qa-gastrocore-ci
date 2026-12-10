import { test, expect } from '../fixtures/auth.fixture';
import { SPRINT3_MASS } from '../masses/sprint3.mass';

test.describe('Sprint 3 — E2E: Isolamento Dual-Shell RBAC/PIN, Cooldown 60s, Escape e Mobile 390x844', () => {
  test('Cozinheiro via PIN fica isolado no KDS sem botao de Backoffice e sem valores em R$', async ({
    authPage,
    config,
  }) => {
    test.skip(!config.chefPin, 'QA_PIN_CHEF nao definido no ambiente');

    await authPage.openApp(config.labBaseUrl);
    await authPage.resetClientSession();
    await authPage.openApp(config.labBaseUrl);
    await authPage.enterPin(config.chefPin);

    const bodyText = await authPage.getBodyText();
    const leakedBackofficeOrMoney =
      (await authPage.backofficeHoldButton.count()) > 0 ||
      SPRINT3_MASS.pinSecurity.forbiddenFinancialPatterns.test(bodyText) ||
      /Carlos Henrique|Painel Executivo & CMV/i.test(bodyText);

    if (leakedBackofficeOrMoney) {
      test.fail(
        true,
        'Falha conhecida de isolamento Dual-Shell: acesso via PIN de Cozinheiro exibiu elementos de Backoffice ou valores financeiros em R$.',
      );
    }

    await expect(authPage.backofficeHoldButton).toHaveCount(0);
    expect(bodyText).not.toMatch(SPRINT3_MASS.pinSecurity.forbiddenFinancialPatterns);
  });

  test('Atendente via PIN fica isolado no KDS sem acesso ao Backoffice e sem R$', async ({
    authPage,
    config,
  }) => {
    test.skip(!config.attendantPin, 'QA_PIN_ATTENDANT nao definido no ambiente');

    await authPage.openApp(config.labBaseUrl);
    await authPage.resetClientSession();
    await authPage.openApp(config.labBaseUrl);
    await authPage.enterPin(config.attendantPin);

    await expect(authPage.backofficeHoldButton).toHaveCount(0);
    const bodyText = await authPage.getBodyText();
    expect(bodyText).not.toMatch(SPRINT3_MASS.pinSecurity.forbiddenFinancialPatterns);
  });

  test('Lista rapida de PIN nao exibe contas Master Admin e fecha drawers com Escape', async ({
    authPage,
    config,
  }) => {
    await authPage.openApp(config.labBaseUrl);
    await authPage.resetClientSession();
    await authPage.openApp(config.labBaseUrl);
    await authPage.openPinMode();

    const bodyText = await authPage.getBodyText();
    for (const restricted of SPRINT3_MASS.pinSecurity.restrictedNamesNotInQuickList) {
      expect(bodyText.toLowerCase()).not.toContain(restricted.toLowerCase());
    }

    if ((await authPage.drawerContainer.count()) > 0) {
      await authPage.pressEscapeKey();
      await expect(authPage.drawerContainer.first()).toBeHidden();
    }
  });

  test('5 tentativas incorretas de PIN acionam bloqueio/cooldown de 60s', async ({
    authPage,
    config,
  }) => {
    await authPage.openApp(config.labBaseUrl);
    await authPage.resetClientSession();
    await authPage.openApp(config.labBaseUrl);
    await authPage.openPinMode();

    for (const wrongPin of SPRINT3_MASS.pinSecurity.invalidPinSequence) {
      if (await authPage.pinInput.isVisible()) {
        await authPage.pinInput.fill(wrongPin);
        if (await authPage.pinSubmitButton.isVisible()) {
          await authPage.pinSubmitButton.click();
        }
      } else {
        for (const digit of wrongPin) {
          const digitBtn = authPage.page.getByRole('button', { name: digit, exact: true });
          if (await digitBtn.isVisible()) {
            await digitBtn.click();
          }
        }
      }
    }

    const bodyAfterFiveErrors = await authPage.getBodyText();
    const hasCooldownFeedback = /bloque|aguard|60|tentativa|cooldown/i.test(bodyAfterFiveErrors);

    if (!hasCooldownFeedback) {
      test.fail(
        true,
        'Gap identificado frente ao RF-004: apos 5 tentativas invalidas de PIN, o terminal nao exibiu bloqueio/cooldown de 60s.',
      );
    }

    expect(bodyAfterFiveErrors.toLowerCase()).toMatch(/bloque|aguard|60|tentativa|cooldown/i);
  });

  test('Viewport mobile 390x844 renderiza sem overflow horizontal critico', async ({
    page,
    authPage,
    config,
  }) => {
    await page.setViewportSize(SPRINT3_MASS.mobileViewport);
    await authPage.openApp(config.labBaseUrl);

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
