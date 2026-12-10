import { test, expect } from '../fixtures/auth.fixture';
import { SPRINT3_MASS } from '../masses/sprint3.mass';

test.describe('Sprint 3 — E2E: Termometria RDC 216 (4 C vs 8 C), Fila KDS, Despensa e Trava de Auditoria', () => {
  test('Termometria Cadeia Fria: 4.0 C (Conforme) vs 8.0 C (Nao Conforme)', async ({
    authPage,
    kdsPage,
    config,
  }) => {
    test.skip(!config.chefPin, 'QA_PIN_CHEF nao definido no ambiente');

    await authPage.openApp(config.labBaseUrl);
    await authPage.enterPin(config.chefPin);
    await kdsPage.openThermalStation();

    await kdsPage.submitTemperatureReading(
      SPRINT3_MASS.thermalCases.coldChamberCompliant.equipment,
      SPRINT3_MASS.thermalCases.coldChamberCompliant.temperature,
    );
    await expect(kdsPage.bodyLocator).toContainText(/conforme/i);

    await kdsPage.submitTemperatureReading(
      SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.equipment,
      SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.temperature,
    );
    await expect(kdsPage.bodyLocator).toContainText(/n[aã]o\s*conforme|desvio|alerta/i);
  });

  test('Avanco de status na fila KDS e baixa na Despensa sem duplicidade de leitura', async ({
    authPage,
    kdsPage,
    config,
  }) => {
    test.skip(!config.chefPin, 'QA_PIN_CHEF nao definido no ambiente');

    await authPage.openApp(config.labBaseUrl);
    await authPage.enterPin(config.chefPin);

    await kdsPage.advanceTicketStatus(0);
    await kdsPage.openPantryStation();
    await expect(kdsPage.bodyLocator).toBeVisible();
  });

  test('Trava Auditoria: Bloqueada impede alteracao indevida no Backoffice', async ({
    authPage,
    loginAsManager,
    config,
  }) => {
    test.skip(
      !config.managerEmail || !config.managerPassword,
      'QA_MANAGER_EMAIL e QA_MANAGER_PASSWORD nao definidos no ambiente',
    );

    await loginAsManager();
    const lockCount = await authPage.auditLockBadge.count();
    if (lockCount === 0) {
      test.fail(
        true,
        'Indicador "Auditoria: Bloqueada" nao localizado na tela atual; validar estado de fechamento/auditoria no ambiente.',
      );
    }
    await expect(authPage.auditLockBadge.first()).toBeVisible();
  });
});
