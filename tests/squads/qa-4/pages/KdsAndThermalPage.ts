import { Locator, Page } from '@playwright/test';

export class KdsAndThermalPage {
  readonly page: Page;
  readonly bodyLocator: Locator;
  readonly kdsQueueNav: Locator;
  readonly wasteStationNav: Locator;
  readonly thermalStationNav: Locator;
  readonly pantryStationNav: Locator;
  readonly equipmentInput: Locator;
  readonly temperatureInput: Locator;
  readonly submitTemperatureButton: Locator;
  readonly advanceTicketButtons: Locator;

  constructor(page: Page) {
    this.page = page;
    this.bodyLocator = page.locator('body');

    this.kdsQueueNav = page
      .getByRole('button', { name: /fila\s*kds/i })
      .first();

    this.wasteStationNav = page
      .getByRole('button', { name: /balan[cç]a\s*desperd[ií]cio/i })
      .first();

    this.thermalStationNav = page
      .getByRole('button', { name: /temperatura\s*rdc|termometria/i })
      .first();

    this.pantryStationNav = page
      .getByRole('button', { name: /despensa\s*r[aá]pida/i })
      .first();

    this.equipmentInput = page
      .locator(
        'input[name*="equipment" i], input[placeholder*="equipamento" i], input[placeholder*="câmara" i], input[placeholder*="camara" i], select[name*="equipment" i]',
      )
      .first();

    this.temperatureInput = page
      .locator(
        'input[name*="temperature" i], input[type="number"], input[placeholder*="temperatura" i], input[placeholder*="°C" i], input[placeholder*="graus" i]',
      )
      .first();

    this.submitTemperatureButton = page
      .getByRole('button', {
        name: /registrar|salvar|confirmar|lan[cç]ar|aferir|enviar/i,
      })
      .first();

    this.advanceTicketButtons = page.getByRole('button', {
      name: /iniciar\s*preparo|finalizar|pronto|avan[cç]ar|entregar/i,
    });
  }

  async openThermalStation(): Promise<void> {
    await this.thermalStationNav.waitFor({ state: 'visible', timeout: 10_000 });
    await this.thermalStationNav.click({ force: true });
    await this.page.waitForTimeout(400);
  }

  async openPantryStation(): Promise<void> {
    await this.pantryStationNav.waitFor({ state: 'visible', timeout: 10_000 });
    await this.pantryStationNav.click({ force: true });
    await this.page.waitForTimeout(400);
  }

  async submitTemperatureReading(
    equipment: string,
    temperature: number | string,
  ): Promise<void> {
    if ((await this.equipmentInput.count()) > 0) {
      const tagName = await this.equipmentInput.evaluate((el) =>
        el.tagName.toLowerCase(),
      );
      if (tagName === 'select') {
        await this.equipmentInput.selectOption({ label: equipment }).catch(async () => {
          await this.equipmentInput.selectOption({ index: 1 }).catch(() => {});
        });
      } else if (await this.equipmentInput.isVisible()) {
        await this.equipmentInput.fill(equipment);
      }
    }

    if ((await this.temperatureInput.count()) > 0 && (await this.temperatureInput.isVisible())) {
      await this.temperatureInput.fill(String(temperature));
    }

    if (
      (await this.submitTemperatureButton.count()) > 0 &&
      (await this.submitTemperatureButton.isVisible())
    ) {
      await this.submitTemperatureButton.click();
    }
  }

  async advanceTicketStatus(index = 0): Promise<void> {
    const count = await this.advanceTicketButtons.count();
    if (count > index) {
      await this.advanceTicketButtons.nth(index).click();
    }
  }
}
