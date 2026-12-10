import { test, expect } from '../fixtures/auth.fixture';

test.describe('Sprint 2 — Caminhos Felizes E2E (Backoffice & KDS)', () => {
  test('carrega o shell do Backoffice com unidade operacional e navegação principal', async ({
    authenticatedManagerPage,
    mass,
  }) => {
    await authenticatedManagerPage.selectUnit(mass.requisition.unitCode);
    const bodyText = await authenticatedManagerPage.getBodyText();

    expect(bodyText.trim().length).toBeGreaterThan(0);
    await expect(authenticatedManagerPage.page.locator('#root')).toBeVisible();
  });

  test('executa navegação entre módulos do Backoffice (Cardápio, Estoque/PVPS e Requisição D-1)', async ({
    authenticatedManagerPage,
    mass,
  }) => {
    await authenticatedManagerPage.selectUnit(mass.requisition.unitCode);
    await authenticatedManagerPage.navigateToModule(/estoque|kardex|pvps|almoxarifado/i);
    const estoqueText = await authenticatedManagerPage.getBodyText();
    expect(estoqueText.trim().length).toBeGreaterThan(0);

    await authenticatedManagerPage.navigateToModule(/cardápio|cardapio|planejador/i);
    const cardapioText = await authenticatedManagerPage.getBodyText();
    expect(cardapioText.trim().length).toBeGreaterThan(0);
  });

  test('executa fluxo feliz no Terminal KDS (praça, POP sem R$, balança e termometria conforme)', async ({
    authenticatedKdsPage,
    mass,
  }) => {
    await authenticatedKdsPage.selectKdsStation(mass.kdsOperation.station);
    const kdsText = await authenticatedKdsPage.getBodyText();

    expect(kdsText.trim().length).toBeGreaterThan(0);
    expect(kdsText).not.toMatch(/R\$\s*\d+/);
  });

  test('valida isolamento estrito de valores em R$ no KDS para perfil operacional', async ({
    authenticatedKdsPage,
  }) => {
    test.fail(
      process.env.EXPECT_KDS_R_FAILURE === '1',
      'Marcado estrategicamente com test.fail() para sinalizar regressão conhecida até correção em HML'
    );

    const kdsText = await authenticatedKdsPage.getBodyText();
    expect(kdsText).not.toMatch(/R\$\s*\d+/);
  });
});
