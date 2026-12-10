export type UnitCode = 'IND-01' | 'HOSP-02' | 'ESC-03';
export type WasteCategory = 'pre_preparo' | 'sobra_limpa' | 'resto_ingesto';
export type KdsStation = 'quente' | 'fria' | 'confeitaria';

export interface TechnicalSheetMass {
  id: string;
  title: string;
  category: 'principal' | 'guarnicao' | 'salada' | 'sobremesa' | 'bebida' | 'molho' | 'lanche';
  yieldPortions: number;
  portionSizeGrams: number;
  grossWeightKg: number;
  netWeightKg: number;
  cookedWeightKg: number;
  unitCostPerKg: number;
  targetMarginPercent: number;
}

export interface RequisitionMass {
  id: string;
  code: string;
  unitCode: UnitCode;
  unitId: string;
  unitName: string;
  targetDateStr: string;
  requestedQuantityKg: number;
  deliveredQuantityKg: number;
}

export interface KdsOperationMass {
  unitId: string;
  unitCode: UnitCode;
  station: KdsStation;
  recipeTitle: string;
  plannedPax: number;
  gastronormCount: number;
  weightPerGastronormKg: number;
  wasteCategory: WasteCategory;
  wasteWeightKg: number;
  coldEquipment: string;
  coldTemperatureC: number;
  hotEquipment: string;
  hotTemperatureC: number;
}

export const UNIT_SEEDS: Record<
  UnitCode,
  { id: string; code: UnitCode; name: string; defaultPax: number; contractedPrice: number }
> = {
  'IND-01': {
    id: 'unit-industrial',
    code: 'IND-01',
    name: 'Fábrica Alpha',
    defaultPax: 550,
    contractedPrice: 14.5,
  },
  'HOSP-02': {
    id: 'unit-hospitalar',
    code: 'HOSP-02',
    name: 'Hospital São Lucas',
    defaultPax: 320,
    contractedPrice: 18.9,
  },
  'ESC-03': {
    id: 'unit-escolar',
    code: 'ESC-03',
    name: 'Colégio Monteiro Lobato',
    defaultPax: 420,
    contractedPrice: 12.8,
  },
};

export const createSprint2Mass = (runTag = `${Date.now()}-${Math.floor(Math.random() * 1000)}`) => {
  const technicalSheet: TechnicalSheetMass = {
    id: `rec-qa4-${runTag}`,
    title: `Strogonoff QA-4 ${runTag}`,
    category: 'principal',
    yieldPortions: 100,
    portionSizeGrams: 180,
    grossWeightKg: 12,
    netWeightKg: 10,
    cookedWeightKg: 8,
    unitCostPerKg: 38,
    targetMarginPercent: 60,
  };

  const requisition: RequisitionMass = {
    id: `req-qa4-${runTag}`,
    code: `REQ-D1-QA4-${runTag.slice(-4)}`,
    unitCode: 'IND-01',
    unitId: UNIT_SEEDS['IND-01'].id,
    unitName: UNIT_SEEDS['IND-01'].name,
    targetDateStr: '2026-12-08',
    requestedQuantityKg: 30,
    deliveredQuantityKg: 22.5,
  };

  const kdsOperation: KdsOperationMass = {
    unitId: UNIT_SEEDS['IND-01'].id,
    unitCode: 'IND-01',
    station: 'quente',
    recipeTitle: 'Estrogonofe de Carne',
    plannedPax: 550,
    gastronormCount: 4,
    weightPerGastronormKg: 4.5,
    wasteCategory: 'sobra_limpa',
    wasteWeightKg: 18,
    coldEquipment: 'Câmara Fria 02 (Hortifrúti & Lácteos)',
    coldTemperatureC: 4.0,
    hotEquipment: 'Balcão Térmico / Banho-Maria',
    hotTemperatureC: 62.0,
  };

  return {
    runTag,
    technicalSheet,
    requisition,
    kdsOperation,
  };
};
