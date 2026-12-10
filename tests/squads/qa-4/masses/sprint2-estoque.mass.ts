export type UnitCode = 'IND-01' | 'HOSP-02' | 'ESC-03';
export type StockUnitType = 'kg' | 'g' | 'l' | 'L' | 'ml' | 'un' | 'cx' | 'pct' | 'rolo';
export type StockMovementType = 'entrada' | 'saida' | 'perda' | 'ajuste';
export type RequisitionKind = 'requisicao_d1' | 'transferencia' | 'solicitacao_compra';

export interface UnitSeed {
  id: string;
  code: UnitCode;
  name: string;
  defaultPax: number;
}

export interface IngredientMass {
  id: string;
  unitId: string;
  name: string;
  itemType: 'alimento' | 'descartavel' | 'higiene' | 'utensilio' | 'equipamento';
  category: string;
  unit: StockUnitType;
  currentStock: number;
  minStock: number;
  unitCost: number;
  supplier: string;
  lotNumber: string;
  expirationDate: string;
  status: 'normal' | 'baixo' | 'vencendo' | 'vencido';
}

export interface StockMovementMass {
  id: string;
  ingredientId: string;
  ingredientName: string;
  lotNumber: string;
  type: StockMovementType;
  quantity: number;
  unit: StockUnitType;
  unitCost: number;
  previousStock: number;
  newStock: number;
  reason: string;
  userName: string;
}

export interface ProteinProcessingMass {
  id: string;
  unitId: string;
  unitName: string;
  dateStr: string;
  monthRef: string;
  category: 'bovino' | 'aves' | 'suino' | 'peixe' | 'embutidos' | 'miudos';
  itemName: string;
  grossWeightKg: number;
  trimLossKg: number;
  rejectLossKg: number;
  netWeightKg: number;
  totalLossKg: number;
  lossPercent: number;
  actualCorrectionFactor: number;
  maxAllowedLossPercent: number;
  status: 'dentro_da_meta' | 'acima_do_limite';
  operatorName: string;
}

export interface RequisitionMass {
  id: string;
  code: string;
  kind: RequisitionKind;
  status: 'pendente' | 'separada' | 'parcial_devolvida' | 'concluida';
  sourceUnitId: string;
  sourceUnitName: string;
  targetDateStr: string;
  requestedBy: string;
  totalEstimatedCost: number;
}

export const UNIT_SEEDS: Record<UnitCode, UnitSeed> = {
  'IND-01': {
    id: 'unit-industrial',
    code: 'IND-01',
    name: 'Fábrica Alpha',
    defaultPax: 550,
  },
  'HOSP-02': {
    id: 'unit-hospitalar',
    code: 'HOSP-02',
    name: 'Hospital São Lucas',
    defaultPax: 320,
  },
  'ESC-03': {
    id: 'unit-escolar',
    code: 'ESC-03',
    name: 'Colégio Monteiro Lobato',
    defaultPax: 420,
  },
};

export const createEstoqueComprasMass = (
  runTag = `${Date.now()}-${Math.floor(Math.random() * 1000)}`
) => {
  const shortTag = runTag.slice(-6);
  const unit = UNIT_SEEDS['IND-01'];

  const ingredient: IngredientMass = {
    id: `ing-qa4-${shortTag}`,
    unitId: unit.id,
    name: `Insumo PVPS QA-4 ${shortTag}`,
    itemType: 'alimento',
    category: 'carnes',
    unit: 'kg',
    currentStock: 80,
    minStock: 30,
    unitCost: 34.5,
    supplier: 'Frigorífico Lab QA-4',
    lotNumber: `LOTE-PVPS-${shortTag}`,
    expirationDate: '2027-02-15',
    status: 'normal',
  };

  const stockMovement: StockMovementMass = {
    id: `mov-qa4-${shortTag}`,
    ingredientId: ingredient.id,
    ingredientName: ingredient.name,
    lotNumber: ingredient.lotNumber,
    type: 'saida',
    quantity: 12,
    unit: ingredient.unit,
    unitCost: ingredient.unitCost,
    previousStock: ingredient.currentStock,
    newStock: ingredient.currentStock - 12,
    reason: `Saída PVPS caminho feliz Sprint 2 (${shortTag})`,
    userName: 'QA-4 Automatizado',
  };

  const proteinProcessing: ProteinProcessingMass = {
    id: `prot-qa4-${shortTag}`,
    unitId: unit.id,
    unitName: unit.name,
    dateStr: '2026-12-08',
    monthRef: '2026-12',
    category: 'bovino',
    itemName: `Alcatra Beneficiamento QA-4 ${shortTag}`,
    grossWeightKg: 40,
    trimLossKg: 3.5,
    rejectLossKg: 1.5,
    netWeightKg: 35,
    totalLossKg: 5,
    lossPercent: 12.5,
    actualCorrectionFactor: 1.14,
    maxAllowedLossPercent: 18,
    status: 'dentro_da_meta',
    operatorName: 'QA-4 Automatizado',
  };

  const requisitionD1: RequisitionMass = {
    id: `req-d1-qa4-${shortTag}`,
    code: `REQ-D1-${shortTag}`,
    kind: 'requisicao_d1',
    status: 'pendente',
    sourceUnitId: unit.id,
    sourceUnitName: unit.name,
    targetDateStr: '2026-12-09',
    requestedBy: 'QA-4 Automatizado',
    totalEstimatedCost: 1450.0,
  };

  const purchaseRequest: RequisitionMass = {
    id: `req-cmp-qa4-${shortTag}`,
    code: `CMP-D1-${shortTag}`,
    kind: 'solicitacao_compra',
    status: 'pendente',
    sourceUnitId: unit.id,
    sourceUnitName: unit.name,
    targetDateStr: '2026-12-10',
    requestedBy: 'QA-4 Automatizado',
    totalEstimatedCost: 2290.0,
  };

  return {
    runTag,
    shortTag,
    unit,
    ingredient,
    stockMovement,
    proteinProcessing,
    requisitionD1,
    purchaseRequest,
  };
};
