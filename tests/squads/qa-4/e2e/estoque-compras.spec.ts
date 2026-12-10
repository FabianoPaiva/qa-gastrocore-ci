import { test, expect } from '../fixtures/auth.fixture';

test.describe('Sprint 2 — Caminhos Felizes E2E: Estoque e Compras', () => {
  test('acessa Estoque, lotes PVPS e Kardex na unidade operacional', async ({
    authenticatedStockPage,
    mass,
  }) => {
    await authenticatedStockPage.selectUnit(mass.unit.code);
    await authenticatedStockPage.openStockAndKardex();

    const text = await authenticatedStockPage.getScreenText();
    expect(text.trim().length).toBeGreaterThan(0);
    await expect(authenticatedStockPage.page.locator('#root')).toBeVisible();
  });

  test('navega pelos fluxos de Requisição D-1, Compras/Devolução e Beneficiamento de Proteínas', async ({
    authenticatedStockPage,
    mass,
  }) => {
    await authenticatedStockPage.selectUnit(mass.unit.code);
    await authenticatedStockPage.openStockAndKardex();
    await authenticatedStockPage.openRequisitionsAndPurchases();

    const reqText = await authenticatedStockPage.getScreenText();
    expect(reqText.trim().length).toBeGreaterThan(0);

    await authenticatedStockPage.openProteinProcessing();
    const protText = await authenticatedStockPage.getScreenText();
    expect(protText.trim().length).toBeGreaterThan(0);
  });

  test('valida acesso operacional à Despensa no KDS sem exposição financeira em R$', async ({
    authenticatedKdsPantryPage,
  }) => {
    test.fail(
      process.env.EXPECT_PANTRY_R_FAILURE === '1',
      'Marcado estrategicamente com test.fail() para sinalizar falha conhecida no isolamento financeiro da Despensa'
    );

    await authenticatedKdsPantryPage.openQuickPantry();
    const pantryText = await authenticatedKdsPantryPage.getScreenText();
    expect(pantryText.trim().length).toBeGreaterThan(0);
    expect(pantryText).not.toMatch(/R\$\s*\d+/);
  });
});
