export type KdsDishTicketStatus = 'a_iniciar' | 'preparando' | 'pronto';
export type ThermalEquipmentKind = 'quente' | 'frio';
export type WasteScaleCategory = 'pre_preparo' | 'sobra_limpa' | 'resto_ingesto';

export interface ThermalScenarioCase {
  id: string;
  label: string;
  unitId: string;
  equipment: string;
  equipmentType: ThermalEquipmentKind;
  temperature: number;
  expectedCompliant: boolean;
  shift: string;
  timeStr: string;
}

export interface KdsTicketScenario {
  id: string;
  unitId: string;
  dateStr: string;
  shift: string;
  recipeId: string;
  initialStatus: KdsDishTicketStatus;
  nextStatus: KdsDishTicketStatus;
  finalStatus: KdsDishTicketStatus;
}

export interface WasteScaleScenario {
  id: string;
  unitId: string;
  unitName: string;
  period: string;
  operationType: string;
  category: WasteScaleCategory;
  itemOrRecipeName: string;
  weightKg: number;
  gastronormCount: number | null;
  weightPerGastronormKg: number | null;
  foodGroup: string | null;
  estimatedCostPerKg: number;
  totalLossBrl: number;
  reason: string;
  reportedBy: string;
}

export interface PinSecurityMass {
  invalidPinSequence: string[];
  maxFailedAttemptsBeforeCooldown: number;
  cooldownSeconds: number;
  restrictedNamesNotInQuickList: string[];
  forbiddenFinancialPatterns: RegExp;
}

export const SPRINT3_MASS = {
  defaultUnitId: 'unit-industrial',
  defaultUnitCode: 'IND-01',
  defaultUnitName: 'Unidade Industrial Metalmecânica (Fábrica Alpha)',
  mobileViewport: { width: 390, height: 844 },

  thermalCases: {
    coldChamberCompliant: {
      id: 'qa4-s3-temp-frio-ok',
      label: 'Camara Fria 02 a 4.0 C (Conforme RDC 216)',
      unitId: 'unit-industrial',
      equipment: 'Câmara Fria 02 (Hortifrúti & Lácteos)',
      equipmentType: 'frio',
      temperature: 4.0,
      expectedCompliant: true,
      shift: 'Almoço',
      timeStr: '09:30',
    } satisfies ThermalScenarioCase,

    coldChamberNonCompliant8C: {
      id: 'qa4-s3-temp-frio-8c',
      label: 'Camara Fria 02 a 8.0 C (Nao Conforme / Desvio)',
      unitId: 'unit-industrial',
      equipment: 'Câmara Fria 02 (Hortifrúti & Lácteos)',
      equipmentType: 'frio',
      temperature: 8.0,
      expectedCompliant: false,
      shift: 'Almoço',
      timeStr: '09:45',
    } satisfies ThermalScenarioCase,

    hotBoxCompliant66C: {
      id: 'qa4-s3-temp-quente-ok',
      label: 'Hot Box Saida 66.0 C (Conforme)',
      unitId: 'unit-industrial',
      equipment: 'Hot Box Transporte Principal',
      equipmentType: 'quente',
      temperature: 66.0,
      expectedCompliant: true,
      shift: 'Almoço',
      timeStr: '11:00',
    } satisfies ThermalScenarioCase,

    hotBoxNonCompliant59_9C: {
      id: 'qa4-s3-temp-quente-59-9c',
      label: 'Hot Box 59.9 C (Nao Conforme abaixo de 60 C)',
      unitId: 'unit-industrial',
      equipment: 'Hot Box Transporte Principal',
      equipmentType: 'quente',
      temperature: 59.9,
      expectedCompliant: false,
      shift: 'Almoço',
      timeStr: '11:15',
    } satisfies ThermalScenarioCase,
  },

  kdsTicketBump: {
    id: 'unit-industrial_2026-12-09_almoco_qa4-s3-ticket',
    unitId: 'unit-industrial',
    dateStr: '2026-12-09',
    shift: 'Almoço',
    recipeId: 'rec-qa4-s3-01',
    initialStatus: 'a_iniciar',
    nextStatus: 'preparando',
    finalStatus: 'pronto',
  } satisfies KdsTicketScenario,

  wasteCubasGn: {
    id: 'qa4-s3-waste-cubas-01',
    unitId: 'unit-industrial',
    unitName: 'Fábrica Alpha',
    period: 'Almoço',
    operationType: 'in_loco',
    category: 'sobra_limpa',
    itemOrRecipeName: 'Arroz Branco GN 1/1 (QA-4 Sprint 3)',
    weightKg: 9.0,
    gastronormCount: 3,
    weightPerGastronormKg: 3.0,
    foodGroup: 'Cereais e Grãos',
    estimatedCostPerKg: 14.5,
    totalLossBrl: 130.5,
    reason: 'Apontamento Modo Cubas GN (3 x 3.0 kg)',
    reportedBy: 'Operador QA-4',
  } satisfies WasteScaleScenario,

  pinSecurity: {
    invalidPinSequence: ['0000', '1111', '2222', '3333', '4444'],
    maxFailedAttemptsBeforeCooldown: 5,
    cooldownSeconds: 60,
    restrictedNamesNotInQuickList: ['Master Admin', 'isMasterAdmin', 'Super Admin'],
    forbiddenFinancialPatterns: /R\$\s*\d+|margem\s*bruta|cmv\s*%|faturamento/i,
  } satisfies PinSecurityMass,

  safeAppUsersProjection: 'id,email,full_name,role,unit_id,created_at,updated_at',
};
