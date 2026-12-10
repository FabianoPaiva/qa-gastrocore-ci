import { describe, expect, it } from 'vitest';
import {
  calculateBatchProduction,
  estimateMealsLost,
  estimateRecipeCostPerKg,
  extractPlanDishEntries,
  formatElapsedClock,
  getElapsedMinutes,
  getRecipeStation,
  isTemperatureCompliant,
} from '@/src/components/kiosk/kioskUtils';
import type { DailyMenuPlan, Ingredient, TechnicalSheet } from '@/src/types';

describe('kioskUtils — Termometria RDC 216, POP KDS e Balança', () => {
  describe('isTemperatureCompliant — Cadeia Fria (<=4°C / <=5°C) vs Cadeia Quente (>=60°C / >=65°C)', () => {
    it('valida Câmara Fria de Proteínas (limite estrito <= 4.0°C)', () => {
      expect(isTemperatureCompliant('Câmara Fria 01 (Proteínas)', 3.5).compliant).toBe(true);
      expect(isTemperatureCompliant('Câmara Fria 01 (Proteínas)', 4.0).compliant).toBe(true);
      expect(isTemperatureCompliant('Câmara Fria 01 (Proteínas)', 4.1).compliant).toBe(false);
      expect(isTemperatureCompliant('Câmara Fria 01 (Proteínas)', 8.0).compliant).toBe(false);
    });

    it('valida Câmara Fria Hortifrúti e Balcão de Saladas (limite <= 5.0°C)', () => {
      expect(isTemperatureCompliant('Câmara Fria 02 (Hortifrúti & Lácteos)', 5.0).compliant).toBe(true);
      expect(isTemperatureCompliant('Câmara Fria 02 (Hortifrúti & Lácteos)', 5.1).compliant).toBe(false);
      expect(isTemperatureCompliant('Balcão Refrigerado Saladas', 4.5).compliant).toBe(true);
      expect(isTemperatureCompliant('Balcão Refrigerado Saladas', 6.2).compliant).toBe(false);
    });

    it('valida Cadeia Quente (Banho-Maria >= 60°C e Hot Box Expedição >= 65°C)', () => {
      expect(isTemperatureCompliant('Balcão Térmico / Banho-Maria', 60.0).compliant).toBe(true);
      expect(isTemperatureCompliant('Balcão Térmico / Banho-Maria', 59.9).compliant).toBe(false);
      expect(isTemperatureCompliant('Expedição Hot Box Transportada', 65.0).compliant).toBe(true);
      expect(isTemperatureCompliant('Expedição Hot Box Transportada', 64.9).compliant).toBe(false);
    });

    it('infere corretamente equipamentos customizados pelo nome ou tipo explícito', () => {
      expect(isTemperatureCompliant('Geladeira Auxiliar Copa', 4.8).equipmentType).toBe('frio');
      expect(isTemperatureCompliant('Geladeira Auxiliar Copa', 4.8).compliant).toBe(true);
      expect(isTemperatureCompliant('Estufa Customizada', 62, 'quente').compliant).toBe(true);
    });
  });

  describe('calculateBatchProduction — Escalonamento POP e Modo Cubas GN', () => {
    const recipe: TechnicalSheet = {
      id: 'rec-strog',
      title: 'Estrogonofe de Carne',
      category: 'principal',
      targetAudience: ['in_loco'],
      dietaryTags: ['padrao'],
      yieldPortions: 100,
      portionSizeGrams: 180,
      preparationTimeMin: 45,
      preparationMethod: 'Refogar e finalizar',
      cookingFactor: 0.85,
      ingredients: [
        {
          ingredientId: 'ing-carne',
          ingredientName: 'Alcatra em Tiras',
          grossWeight: 15,
          netWeight: 13.5,
          correctionFactor: 1.11,
          unitCost: 35,
          totalCost: 525,
        },
      ],
      totalCost: 525,
      costPerPortion: 5.25,
      suggestedSellingPrice: 13.13,
      marginPercent: 60,
      allergensSummary: ['lactose'],
    };

    const catalog: Ingredient[] = [
      {
        id: 'ing-carne',
        name: 'Alcatra em Tiras',
        category: 'carnes',
        unit: 'kg',
        currentStock: 50,
        minStock: 10,
        unitCost: 35,
        supplier: 'Boi Bom',
        lotNumber: 'L1',
        expirationDate: '2026-12-20',
        allergens: [],
      },
    ];

    it('escalona insumos por PAX, calcula cubas GN 1/1 e sinaliza alerta de estoque', () => {
      const plan = calculateBatchProduction(recipe, 550, catalog);

      expect(plan.scaleFactor).toBe(5.5);
      expect(plan.totalKg).toBe(99);
      expect(plan.gnPansCount).toBe(22);
      expect(plan.gnLabel).toBe('22 GN 1/1');
      expect(plan.scaledIngredients[0].grossKg).toBe(82.5);
      expect(plan.scaledIngredients[0].hasStockAlert).toBe(true);
    });

    it('garante mínimo de 1 PAX e 1 GN mesmo quando informado PAX <= 0', () => {
      const plan = calculateBatchProduction(recipe, 0, catalog);
      expect(plan.plannedPax).toBe(1);
      expect(plan.gnPansCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Utilitários de Estação, Desperdício e Cronômetro KDS', () => {
    it('classifica receitas nas praças correta (quente, fria, confeitaria)', () => {
      const base: TechnicalSheet = {
        id: 'r1',
        title: 'Item',
        category: 'principal',
        targetAudience: ['in_loco'],
        dietaryTags: ['padrao'],
        yieldPortions: 10,
        portionSizeGrams: 100,
        preparationTimeMin: 10,
        preparationMethod: '',
        cookingFactor: 1,
        ingredients: [],
        totalCost: 10,
        costPerPortion: 1,
        suggestedSellingPrice: 2.5,
        marginPercent: 60,
        allergensSummary: [],
      };

      expect(getRecipeStation(base)).toBe('quente');
      expect(getRecipeStation({ ...base, category: 'salada' })).toBe('fria');
      expect(getRecipeStation({ ...base, category: 'sobremesa' })).toBe('confeitaria');
      expect(getRecipeStation(base, 'saladasIds')).toBe('fria');
    });

    it('estima refeições perdidas e custo/kg com fallbacks seguros', () => {
      expect(estimateMealsLost(12, 400)).toBe(30);
      expect(estimateMealsLost(0, 400)).toBe(0);
      expect(estimateMealsLost(-2, 400)).toBe(0);
      expect(estimateRecipeCostPerKg(undefined, [])).toBe(22.5);
    });

    it('extrai entradas do plano diário sem duplicar receitas', () => {
      const r1: TechnicalSheet = {
        id: 'rec-1',
        title: 'Arroz',
        category: 'guarnicao',
        targetAudience: ['in_loco'],
        dietaryTags: ['padrao'],
        yieldPortions: 10,
        portionSizeGrams: 100,
        preparationTimeMin: 20,
        preparationMethod: '',
        cookingFactor: 1,
        ingredients: [],
        totalCost: 10,
        costPerPortion: 1,
        suggestedSellingPrice: 2.5,
        marginPercent: 60,
        allergensSummary: [],
      };

      const plan: DailyMenuPlan = {
        id: 'p1',
        unitId: 'u1',
        dateStr: '2026-12-07',
        dayOfWeek: 'Segunda',
        shift: 'Almoço',
        plannedPax: 100,
        pricePerPaxContracted: 15,
        principaisIds: ['rec-1'],
        guarnicoesIds: [],
        basesIds: ['rec-1'],
        saladasIds: [],
        molhosIds: [],
        sobremesasIds: [],
        bebidasIds: [],
      };

      expect(extractPlanDishEntries(plan, [r1])).toHaveLength(1);
      expect(extractPlanDishEntries(undefined, [r1])).toHaveLength(0);
    });

    it('formata cronômetro decorrido e lida com timestamps inválidos/ausentes', () => {
      const startIso = '2026-12-07T10:00:00.000Z';
      const nowMs = Date.parse('2026-12-07T10:05:32.000Z');
      expect(formatElapsedClock(startIso, nowMs)).toBe('05:32');
      expect(getElapsedMinutes(startIso, nowMs)).toBeCloseTo(5.533, 2);
      expect(formatElapsedClock(undefined, nowMs)).toBe('00:00');
      expect(formatElapsedClock('data-invalida', nowMs)).toBe('00:00');
      expect(getElapsedMinutes('data-invalida', nowMs)).toBe(0);
    });
  });
});
