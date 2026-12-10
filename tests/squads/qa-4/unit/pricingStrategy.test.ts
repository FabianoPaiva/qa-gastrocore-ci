import { describe, expect, it } from 'vitest';
import {
  FixedContractPriceStrategy,
  MarkupMultiplierStrategy,
  PricingEngine,
  RealGrossMarginStrategy,
} from '@/src/domain/pricingStrategy';

describe('pricingStrategy — Padrão Strategy de Precificação UAN', () => {
  describe('RealGrossMarginStrategy (Margem Bruta Comercial Real)', () => {
    const strategy = new RealGrossMarginStrategy();

    it('calcula preço de venda corretamente pela fórmula Custo / (1 - Margem%)', () => {
      expect(strategy.calculatePrice(10, 60)).toBe(25);
      expect(strategy.calculatePrice(14.5, 50)).toBe(29);
    });

    it('limita margem máxima em 99% para impedir divisão por zero quando informado >= 100%', () => {
      expect(strategy.calculatePrice(10, 100)).toBe(1000);
      expect(strategy.calculatePrice(10, 150)).toBe(1000);
    });

    it('limita margem mínima em 0% quando informada margem negativa', () => {
      expect(strategy.calculatePrice(10, -20)).toBe(10);
    });

    it('retorna 0 quando o custo é zero ou negativo', () => {
      expect(strategy.calculatePrice(0, 60)).toBe(0);
      expect(strategy.calculatePrice(-12, 60)).toBe(0);
    });

    it('calcula margem bruta real corretamente e protege contra preço/custo inválidos', () => {
      expect(strategy.calculateMargin(10, 25)).toBe(60);
      expect(strategy.calculateMargin(10, 0)).toBe(0);
      expect(strategy.calculateMargin(0, 25)).toBe(0);
    });
  });

  describe('MarkupMultiplierStrategy & FixedContractPriceStrategy', () => {
    it('aplica fator multiplicador mínimo de 1x no MarkupMultiplierStrategy', () => {
      const markup = new MarkupMultiplierStrategy();
      expect(markup.calculatePrice(10, 2.5)).toBe(25);
      expect(markup.calculatePrice(10, 0.5)).toBe(10);
      expect(markup.calculatePrice(0, 2.5)).toBe(0);
    });

    it('mantém preço fixo contratual e apura margem residual no FixedContractPriceStrategy', () => {
      const fixed = new FixedContractPriceStrategy();
      expect(fixed.calculatePrice(8.5, 14.5)).toBe(14.5);
      expect(fixed.calculatePrice(8.5, -10)).toBe(0);
      expect(fixed.calculateMargin(7.25, 14.5)).toBe(50);
      expect(fixed.calculateMargin(10, 0)).toBe(0);
    });
  });

  describe('PricingEngine (Contexto GoF)', () => {
    it('inicia com RealGrossMarginStrategy por padrão e permite troca dinâmica de estratégia', () => {
      const engine = new PricingEngine();
      expect(engine.getStrategy().id).toBe('real-gross-margin');
      expect(engine.executePriceCalculation(10, 60)).toBe(25);

      engine.setStrategy(new MarkupMultiplierStrategy());
      expect(engine.getStrategy().id).toBe('markup-multiplier');
      expect(engine.executePriceCalculation(10, 2.5)).toBe(25);
      expect(engine.executeMarginCalculation(10, 25)).toBe(60);
    });
  });
});
