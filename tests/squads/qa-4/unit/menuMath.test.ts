import { describe, expect, it } from 'vitest';
import {
  calculateDayCost,
  getCmvColor,
  getMarginColor,
  syncRecipeCostsWithIngredients,
} from '@/src/utils/menuMath';
import type { DailyMenuPlan, Ingredient, TechnicalSheet } from '@/src/types';

const makeRecipe = (overrides: Partial<TechnicalSheet>): TechnicalSheet => ({
  id: 'rec-1',
  title: 'Receita Teste',
  category: 'principal',
  targetAudience: ['in_loco'],
  dietaryTags: ['padrao'],
  yieldPortions: 100,
  portionSizeGrams: 150,
  preparationTimeMin: 40,
  preparationMethod: 'Preparo padrão',
  cookingFactor: 0.85,
  ingredients: [],
  totalCost: 300,
  costPerPortion: 3.0,
  suggestedSellingPrice: 7.5,
  marginPercent: 60,
  allergensSummary: [],
  ...overrides,
});

const makePlan = (overrides: Partial<DailyMenuPlan>): DailyMenuPlan => ({
  id: 'plan-1',
  unitId: 'unit-industrial',
  dateStr: '2026-12-07',
  dayOfWeek: 'Segunda-feira',
  shift: 'Almoço',
  plannedPax: 550,
  pricePerPaxContracted: 14.5,
  principaisIds: [],
  guarnicoesIds: [],
  basesIds: [],
  saladasIds: [],
  molhosIds: [],
  sobremesasIds: [],
  bebidasIds: [],
  dietasIds: [],
  ...overrides,
});

describe('menuMath — Custos de Cardápio, Semáforos RCD e Sincronização', () => {
  describe('getMarginColor — Semáforo de Margem (>55% Verde | 30-55% Âmbar | <30% Vermelho)', () => {
    it('retorna "emerald" estritamente acima de 55%', () => {
      expect(getMarginColor(55.01)).toBe('emerald');
      expect(getMarginColor(72)).toBe('emerald');
    });

    it('retorna "amber" nos limites inclusivos de 30% a 55%', () => {
      expect(getMarginColor(55)).toBe('amber');
      expect(getMarginColor(42.5)).toBe('amber');
      expect(getMarginColor(30)).toBe('amber');
    });

    it('retorna "rose" estritamente abaixo de 30% (incluindo 0% e margem negativa)', () => {
      expect(getMarginColor(29.99)).toBe('rose');
      expect(getMarginColor(0)).toBe('rose');
      expect(getMarginColor(-15)).toBe('rose');
    });
  });

  describe('getCmvColor — Semáforo de CMV (<=32% Verde | 32.1-36% Âmbar | >36% Vermelho)', () => {
    it('retorna "emerald" até o limite inclusivo de 32%', () => {
      expect(getCmvColor(25)).toBe('emerald');
      expect(getCmvColor(32)).toBe('emerald');
    });

    it('retorna "amber" acima de 32% até o limite inclusivo de 36%', () => {
      expect(getCmvColor(32.01)).toBe('amber');
      expect(getCmvColor(36)).toBe('amber');
    });

    it('retorna "rose" estritamente acima de 36%', () => {
      expect(getCmvColor(36.01)).toBe('rose');
      expect(getCmvColor(48)).toBe('rose');
    });
  });

  describe('calculateDayCost — Cálculo diário e deduplicação de IDs', () => {
    const recipes: TechnicalSheet[] = [
      makeRecipe({ id: 'rec-1', costPerPortion: 4.0 }),
      makeRecipe({ id: 'rec-2', costPerPortion: 1.5 }),
      makeRecipe({ id: 'rec-12', costPerPortion: 2.5 }),
    ];

    it('calcula corretamente custo/PAX, custo total, receita total e margem', () => {
      const plan = makePlan({
        plannedPax: 100,
        pricePerPaxContracted: 16.0,
        principaisIds: ['rec-1'],
        guarnicoesIds: ['rec-2'],
        basesIds: ['rec-12'],
      });

      const result = calculateDayCost(plan, recipes);
      expect(result.costPerPax).toBe(8.0);
      expect(result.totalDayCost).toBe(800);
      expect(result.totalDayRevenue).toBe(1600);
      expect(result.marginPercent).toBe(50);
    });

    it('deduplica IDs repetidos entre categorias (ex: rec-12 em principaisIds e dietasIds)', () => {
      const plan = makePlan({
        plannedPax: 200,
        pricePerPaxContracted: 15.0,
        principaisIds: ['rec-1', 'rec-12'],
        dietasIds: ['rec-12'],
      });

      const result = calculateDayCost(plan, recipes);
      expect(result.costPerPax).toBe(6.5);
      expect(result.totalDayCost).toBe(1300);
    });

    it('lida com receitas inexistentes e receita total zerada sem gerar NaN', () => {
      const plan = makePlan({
        plannedPax: 0,
        pricePerPaxContracted: 0,
        principaisIds: ['rec-inexistente'],
      });

      const result = calculateDayCost(plan, recipes);
      expect(result.costPerPax).toBe(0);
      expect(result.totalDayCost).toBe(0);
      expect(result.totalDayRevenue).toBe(0);
      expect(result.marginPercent).toBe(0);
    });
  });

  describe('syncRecipeCostsWithIngredients — Atualização dinâmica de preços', () => {
    it('recalcula totalCost, costPerPortion e suggestedSellingPrice quando ingrediente muda de preço', () => {
      const recipe = makeRecipe({
        id: 'rec-sync',
        yieldPortions: 10,
        marginPercent: 60,
        totalCost: 100,
        costPerPortion: 10,
        suggestedSellingPrice: 25,
        ingredients: [
          {
            ingredientId: 'ing-1',
            grossWeight: 5,
            netWeight: 4.5,
            correctionFactor: 1.11,
            unitCost: 20,
            totalCost: 100,
          },
        ],
      });

      const ingredients: Ingredient[] = [
        {
          id: 'ing-1',
          name: 'Alcatra',
          category: 'carnes',
          unit: 'kg',
          currentStock: 50,
          minStock: 10,
          unitCost: 24,
          supplier: 'Fornecedor A',
          lotNumber: 'L1',
          expirationDate: '2026-12-30',
          allergens: [],
        },
      ];

      const [updated] = syncRecipeCostsWithIngredients([recipe], ingredients);
      expect(updated.totalCost).toBe(120);
      expect(updated.costPerPortion).toBe(12);
      expect(updated.suggestedSellingPrice).toBe(30);
    });

    it('mantém a referência original da receita quando não houve alteração de preço', () => {
      const recipe = makeRecipe({ id: 'rec-unchanged', ingredients: [] });
      const result = syncRecipeCostsWithIngredients([recipe], []);
      expect(result[0]).toBe(recipe);
    });
  });
});
