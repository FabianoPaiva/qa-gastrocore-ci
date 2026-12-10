import { describe, expect, it } from 'vitest';
import {
  computeCookingFactor,
  computeCostPerPortion,
  computeFC,
  computePriceFromMargin,
} from '@/src/utils/recipeMath';

describe('recipeMath — Fórmulas Puras de Ficha Técnica', () => {
  describe('computeFC (Fator de Correção = Peso Bruto / Peso Líquido)', () => {
    it('calcula corretamente o FC em cenário padrão (12kg bruto / 10kg líquido = 1.2)', () => {
      expect(computeFC(12, 10)).toBeCloseTo(1.2, 4);
    });

    it('retorna 1 quando não há perda de pré-preparo (peso bruto igual ao líquido)', () => {
      expect(computeFC(5, 5)).toBe(1);
    });

    it('retorna fallback seguro (1) quando peso líquido é zero ou negativo', () => {
      expect(computeFC(10, 0)).toBe(1);
      expect(computeFC(10, -4)).toBe(1);
    });

    it('retorna 0 quando peso bruto é zero e peso líquido é positivo', () => {
      expect(computeFC(0, 5)).toBe(0);
    });
  });

  describe('computeCookingFactor (FCoc = Peso Cozido / Peso Cru Limpo)', () => {
    it('calcula fator de cocção < 1 para carnes com perda de água/gordura (8kg / 10kg = 0.8)', () => {
      expect(computeCookingFactor(8, 10)).toBeCloseTo(0.8, 4);
    });

    it('calcula fator de cocção > 1 para grãos com absorção de água (2.5kg / 1kg = 2.5)', () => {
      expect(computeCookingFactor(2.5, 1)).toBeCloseTo(2.5, 4);
    });

    it('retorna fallback seguro (1) quando peso cru é zero ou negativo', () => {
      expect(computeCookingFactor(5, 0)).toBe(1);
      expect(computeCookingFactor(5, -2)).toBe(1);
    });
  });

  describe('computeCostPerPortion (Custo Total / Rendimento em Porções)', () => {
    it('calcula corretamente o custo por porção para rendimento positivo', () => {
      expect(computeCostPerPortion(456, 100)).toBeCloseTo(4.56, 4);
    });

    it('retorna 0 quando o rendimento de porções é zero ou negativo (evita Infinity/NaN)', () => {
      expect(computeCostPerPortion(150, 0)).toBe(0);
      expect(computeCostPerPortion(150, -10)).toBe(0);
    });

    it('retorna 0 quando o custo total é zero', () => {
      expect(computeCostPerPortion(0, 50)).toBe(0);
    });
  });

  describe('computePriceFromMargin (Integração com PricingEngine)', () => {
    it('calcula preço sugerido pela margem bruta real (R$ 10 com 60% => R$ 25,00)', () => {
      expect(computePriceFromMargin(10, 60)).toBe(25);
    });

    it('retorna 0 quando o custo informado é zero ou negativo', () => {
      expect(computePriceFromMargin(0, 60)).toBe(0);
      expect(computePriceFromMargin(-5, 60)).toBe(0);
    });
  });
});
