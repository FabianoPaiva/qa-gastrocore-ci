import { describe, expect, it } from 'vitest';
import {
  AverageCostValuationStrategy,
  calculateExpirationDiffDays,
  calculateGastronormWeight,
  calculateProteinYield,
  calculateWeightedAverageCost,
  computePendingQuantity,
  consumeStockPVPS,
  determineStockStatus,
  enrichIngredientsWithStockRules,
  isExpired,
  isExpiringSoon,
  isFoodItem,
  isStockBelowSafetyLevel,
} from '@/src/domain/stockRules';
import type { Ingredient, StockBatch } from '@/src/types';

describe('stockRules — PVPS, Validade, Açougue, Requisição D-1 e Cubas GN', () => {
  describe('Validade, PVPS e Status Sanitário', () => {
    const baseDate = new Date('2026-12-07T12:00:00Z');

    it('calcula diferença de dias corretamente (futuro, hoje e vencido)', () => {
      expect(calculateExpirationDiffDays('2026-12-14', baseDate)).toBe(7);
      expect(calculateExpirationDiffDays('2026-12-07', baseDate)).toBe(0);
      expect(calculateExpirationDiffDays('2026-12-06', baseDate)).toBe(-1);
      expect(calculateExpirationDiffDays('', baseDate)).toBe(999);
    });

    it('valida janela de alerta de vencimento <= 7 dias (isExpiringSoon) e vencido (isExpired)', () => {
      expect(isExpiringSoon(7)).toBe(true);
      expect(isExpiringSoon(0)).toBe(true);
      expect(isExpiringSoon(8)).toBe(false);
      expect(isExpiringSoon(-1)).toBe(false);

      expect(isExpired(-1)).toBe(true);
      expect(isExpired(0)).toBe(false);
    });

    it('respeita a hierarquia de risco no determineStockStatus (vencido > baixo > vencendo > normal)', () => {
      expect(determineStockStatus(true, true, true)).toBe('vencido');
      expect(determineStockStatus(true, true, false)).toBe('baixo');
      expect(determineStockStatus(false, true, false)).toBe('vencendo');
      expect(determineStockStatus(false, false, false)).toBe('normal');
      expect(isStockBelowSafetyLevel(10, 10)).toBe(true);
      expect(isStockBelowSafetyLevel(10.01, 10)).toBe(false);
    });
  });

  describe('consumeStockPVPS — Baixa ordenada por data de vencimento', () => {
    const batches: StockBatch[] = [
      {
        id: 'b-late',
        ingredientId: 'ing-1',
        lotNumber: 'L-2027',
        brand: 'Marca C',
        quantity: 20,
        initialQuantity: 20,
        unitCost: 22,
        expirationDate: '2027-01-10',
        receivedDate: '2026-12-01',
        supplier: 'Forn C',
      },
      {
        id: 'b-early',
        ingredientId: 'ing-1',
        lotNumber: 'L-EARLY',
        brand: 'Marca A',
        quantity: 10,
        initialQuantity: 10,
        unitCost: 18,
        expirationDate: '2026-12-09',
        receivedDate: '2026-11-28',
        supplier: 'Forn A',
      },
      {
        id: 'b-mid',
        ingredientId: 'ing-1',
        lotNumber: 'L-MID',
        brand: 'Marca B',
        quantity: 15,
        initialQuantity: 15,
        unitCost: 20,
        expirationDate: '2026-12-18',
        receivedDate: '2026-11-30',
        supplier: 'Forn B',
      },
    ];

    it('consome primeiro o lote que vence mais cedo sem mutar o array original', () => {
      const snapshot = JSON.stringify(batches);
      const result = consumeStockPVPS(batches, 18);

      expect(JSON.stringify(batches)).toBe(snapshot);
      expect(result.totalConsumed).toBe(18);
      expect(result.remainingShortage).toBe(0);
      expect(result.consumedBatches).toHaveLength(2);
      expect(result.consumedBatches[0]).toMatchObject({ lotNumber: 'L-EARLY', quantityConsumed: 10 });
      expect(result.consumedBatches[1]).toMatchObject({ lotNumber: 'L-MID', quantityConsumed: 8 });

      const earlyAfter = result.updatedBatches.find((b) => b.id === 'b-early');
      const midAfter = result.updatedBatches.find((b) => b.id === 'b-mid');
      expect(earlyAfter?.quantity).toBe(0);
      expect(earlyAfter?.status).toBe('esgotado');
      expect(midAfter?.quantity).toBe(7);
    });

    it('registra falta remanescente quando o pedido supera o saldo total dos lotes', () => {
      const result = consumeStockPVPS(batches, 60);
      expect(result.totalConsumed).toBe(45);
      expect(result.remainingShortage).toBe(15);
    });

    it('retorna consumo zero quando lista de lotes está vazia ou quantidade é zero', () => {
      expect(consumeStockPVPS([], 10)).toEqual({
        updatedBatches: [],
        consumedBatches: [],
        totalConsumed: 0,
        remainingShortage: 10,
      });
      expect(consumeStockPVPS(batches, 0).totalConsumed).toBe(0);
    });
  });

  describe('Custo Médio Ponderado, Valoração e Enriquecimento de Insumos', () => {
    it('calcula custo médio ponderado e valoração patrimonial ignorando lotes zerados', () => {
      const batches: StockBatch[] = [
        {
          id: '1',
          ingredientId: 'i1',
          lotNumber: 'L1',
          brand: 'A',
          quantity: 10,
          initialQuantity: 10,
          unitCost: 20,
          expirationDate: '2026-12-20',
          receivedDate: '2026-12-01',
          supplier: 'S1',
        },
        {
          id: '2',
          ingredientId: 'i1',
          lotNumber: 'L2',
          brand: 'B',
          quantity: 30,
          initialQuantity: 30,
          unitCost: 24,
          expirationDate: '2026-12-25',
          receivedDate: '2026-12-02',
          supplier: 'S1',
        },
        {
          id: '3',
          ingredientId: 'i1',
          lotNumber: 'L3',
          brand: 'C',
          quantity: 0,
          initialQuantity: 50,
          unitCost: 99,
          expirationDate: '2026-12-01',
          receivedDate: '2026-11-01',
          supplier: 'S1',
        },
      ];

      expect(calculateWeightedAverageCost(batches, 15)).toBe(23);
      expect(calculateWeightedAverageCost([], 15)).toBe(15);

      const valuation = new AverageCostValuationStrategy();
      expect(valuation.calculateItemValue(40, 23)).toBe(920);
      expect(valuation.calculateItemValue(-5, 23)).toBe(0);
      expect(
        valuation.calculateTotalInventoryValue([
          { currentStock: 10, unitCost: 20 },
          { currentStock: 30, unitCost: 24 },
        ])
      ).toBe(920);
    });

    it('identifica itens alimentícios vs não-alimentícios e enriquece validade pelo lote PVPS ativo', () => {
      const item: Ingredient = {
        id: 'ing-frango',
        name: 'Frango',
        category: 'carnes',
        unit: 'kg',
        currentStock: 5,
        minStock: 10,
        unitCost: 18,
        supplier: 'Forn',
        lotNumber: 'OLD',
        expirationDate: '2027-05-01',
        allergens: [],
        batches: [
          {
            id: 'b1',
            ingredientId: 'ing-frango',
            lotNumber: 'L-PVPS',
            brand: 'Natto',
            quantity: 25,
            initialQuantity: 25,
            unitCost: 18,
            expirationDate: '2026-12-10',
            receivedDate: '2026-12-01',
            supplier: 'Forn',
          },
        ],
      };

      expect(isFoodItem(item)).toBe(true);
      expect(isFoodItem({ ...item, itemType: 'descartavel', category: 'descartaveis' })).toBe(false);

      const [enriched] = enrichIngredientsWithStockRules([item], new Date('2026-12-07T00:00:00Z'));
      expect(enriched.currentStock).toBe(25);
      expect(enriched.expirationDate).toBe('2026-12-10');
      expect(enriched.status).toBe('vencendo');
      expect(enriched.isExpiring).toBe(true);
      expect(enriched.isLow).toBe(false);
    });
  });

  describe('Regras UAN v0.4.0 — Açougue, Requisição D-1 e Cubas GN', () => {
    it('calcula rendimento de proteína no açougue dentro e acima da meta', () => {
      const ok = calculateProteinYield({
        grossWeightKg: 50,
        trimLossKg: 5,
        rejectLossKg: 2,
        category: 'bovino',
      });
      expect(ok.netWeightKg).toBe(43);
      expect(ok.totalLossKg).toBe(7);
      expect(ok.lossPercent).toBe(14);
      expect(ok.actualCorrectionFactor).toBe(1.16);
      expect(ok.status).toBe('dentro_da_meta');

      const exceeded = calculateProteinYield({
        grossWeightKg: 40,
        thawedWeightKg: 36,
        trimLossKg: 2.5,
        rejectLossKg: 1.0,
        category: 'aves',
      });
      expect(exceeded.netWeightKg).toBe(32.5);
      expect(exceeded.totalLossKg).toBe(7.5);
      expect(exceeded.lossPercent).toBe(18.75);
      expect(exceeded.status).toBe('acima_do_limite');
    });

    it('protege calculateProteinYield contra entradas zeradas ou negativas', () => {
      const empty = calculateProteinYield({
        grossWeightKg: 0,
        trimLossKg: 5,
        rejectLossKg: 2,
      });
      expect(empty.netWeightKg).toBe(0);
      expect(empty.lossPercent).toBe(0);
      expect(empty.actualCorrectionFactor).toBe(1);
    });

    it('calcula pendência de Requisição D-1 (computePendingQuantity) sem valores negativos', () => {
      expect(computePendingQuantity(30, 22.5)).toBe(7.5);
      expect(computePendingQuantity(30, 30)).toBe(0);
      expect(computePendingQuantity(30, 35)).toBe(0);
      expect(computePendingQuantity(-10, 5)).toBe(0);
    });

    it('calcula peso total por Cubas Gastronorm (calculateGastronormWeight)', () => {
      expect(calculateGastronormWeight(4, 4.5)).toBe(18);
      expect(calculateGastronormWeight(0, 4.5)).toBe(0);
      expect(calculateGastronormWeight(-2, 4.5)).toBe(0);
    });
  });
});
