import { test, expect, type APIRequestContext } from '@playwright/test';
import { createEstoqueComprasMass } from '../masses/checkout.mass';

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
const REST_BASE = SUPABASE_URL ? `${SUPABASE_URL}/rest/v1` : '';

const buildHeaders = (prefer?: string): Record<string, string> => {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  };
  if (prefer) {
    headers.Prefer = prefer;
  }
  return headers;
};

async function runAarContract<TPayload extends Record<string, unknown>, TRow extends Record<string, unknown>>(
  request: APIRequestContext,
  options: {
    resource: string;
    selectQuery: string;
    payload: TPayload;
    idField?: string;
    preferHeader?: string;
    assertRow: (row: TRow) => void;
  }
): Promise<void> {
  const idField = options.idField || 'id';
  const recordId = String(options.payload[idField]);

  // ARRANGE: garante limpeza de eventual registro anterior com o mesmo ID sintético
  await request.delete(
    `${REST_BASE}/${options.resource}?${idField}=eq.${encodeURIComponent(recordId)}`,
    { headers: buildHeaders() }
  );

  // ACT: cria/persiste o registro via POST PostgREST e consulta via GET
  const postRes = await request.post(`${REST_BASE}/${options.resource}`, {
    headers: buildHeaders(options.preferHeader || 'return=representation'),
    data: options.payload,
  });

  // ASSERT: valida status HTTP e contrato JSON retornado
  expect([200, 201]).toContain(postRes.status());

  const getRes = await request.get(
    `${REST_BASE}/${options.resource}?select=${encodeURIComponent(options.selectQuery)}&${idField}=eq.${encodeURIComponent(recordId)}`,
    { headers: buildHeaders() }
  );
  expect(getRes.status()).toBe(200);

  const rows = await getRes.json();
  expect(Array.isArray(rows)).toBe(true);
  expect(rows.length).toBeGreaterThanOrEqual(1);
  options.assertRow(rows[0] as TRow);

  // TEARDOWN: remove o registro sintético ao final do ciclo AAR
  const delRes = await request.delete(
    `${REST_BASE}/${options.resource}?${idField}=eq.${encodeURIComponent(recordId)}`,
    { headers: buildHeaders() }
  );
  expect([200, 204]).toContain(delRes.status());
}

test.describe('Sprint 2 — Contratos API PostgREST: Estoque e Compras (Padrão AAR)', () => {
  test.skip(
    !SUPABASE_URL || !SUPABASE_ANON_KEY,
    'Defina SUPABASE_URL e SUPABASE_ANON_KEY no .env.local (a partir de tests/squads/qa-4/.env.example) ou nos Secrets do CI'
  );

  test('GET /kitchen_units — contrato de unidades operacionais para Estoque e Compras', async ({
    request,
  }) => {
    // ARRANGE
    const endpoint = `${REST_BASE}/kitchen_units?select=id,code,name,type,status`;

    // ACT
    const res = await request.get(endpoint, { headers: buildHeaders() });

    // ASSERT
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);

    for (const unit of data) {
      expect(typeof unit.id).toBe('string');
      expect(typeof unit.code).toBe('string');
      expect(typeof unit.name).toBe('string');
      expect(['industrial', 'hospitalar', 'escolar']).toContain(unit.type);
    }
  });

  test('AAR em /ingredients — cadastro, consulta e limpeza de insumo/lote PVPS', async ({
    request,
  }) => {
    const mass = createEstoqueComprasMass();
    await runAarContract(request, {
      resource: 'ingredients',
      selectQuery: 'id,unit_id,name,category,unit,current_stock,min_stock,status',
      payload: {
        id: mass.ingredient.id,
        unit_id: mass.ingredient.unitId,
        name: mass.ingredient.name,
        item_type: mass.ingredient.itemType,
        category: mass.ingredient.category,
        unit: mass.ingredient.unit,
        current_stock: mass.ingredient.currentStock,
        min_stock: mass.ingredient.minStock,
        unit_cost: mass.ingredient.unitCost,
        supplier: mass.ingredient.supplier,
        lot_number: mass.ingredient.lotNumber,
        expiration_date: mass.ingredient.expirationDate,
        status: mass.ingredient.status,
      },
      assertRow: (row) => {
        expect(row.id).toBe(mass.ingredient.id);
        expect(row.unit_id).toBe(mass.ingredient.unitId);
        expect(row.unit).toBe('kg');
        expect(Number(row.current_stock)).toBe(mass.ingredient.currentStock);
      },
    });
  });

  test('AAR em /stock_movements — registro, consulta e limpeza de movimentação Kardex PVPS', async ({
    request,
  }) => {
    const mass = createEstoqueComprasMass();
    await runAarContract(request, {
      resource: 'stock_movements',
      selectQuery:
        'id,ingredient_id,ingredient_name,lot_number,type,quantity,unit,previous_stock,new_stock,user_name',
      payload: {
        id: mass.stockMovement.id,
        ingredient_id: mass.stockMovement.ingredientId,
        ingredient_name: mass.stockMovement.ingredientName,
        lot_number: mass.stockMovement.lotNumber,
        type: mass.stockMovement.type,
        quantity: mass.stockMovement.quantity,
        unit: mass.stockMovement.unit,
        unit_cost: mass.stockMovement.unitCost,
        total_cost: mass.stockMovement.quantity * mass.stockMovement.unitCost,
        previous_stock: mass.stockMovement.previousStock,
        new_stock: mass.stockMovement.newStock,
        reason: mass.stockMovement.reason,
        timestamp: new Date().toISOString(),
        user_name: mass.stockMovement.userName,
      },
      assertRow: (row) => {
        expect(row.id).toBe(mass.stockMovement.id);
        expect(row.type).toBe('saida');
        expect(Number(row.previous_stock)).toBe(mass.stockMovement.previousStock);
        expect(Number(row.new_stock)).toBe(mass.stockMovement.newStock);
      },
    });
  });

  test('AAR em /protein_processing_logs — beneficiamento de proteína e FC Real no estoque', async ({
    request,
  }) => {
    const mass = createEstoqueComprasMass();
    await runAarContract(request, {
      resource: 'protein_processing_logs',
      selectQuery:
        'id,unit_id,unit_name,category,item_name,gross_weight_kg,net_weight_kg,loss_percent,actual_correction_factor,status,operator_name',
      payload: {
        id: mass.proteinProcessing.id,
        unit_id: mass.proteinProcessing.unitId,
        unit_name: mass.proteinProcessing.unitName,
        date_str: mass.proteinProcessing.dateStr,
        month_ref: mass.proteinProcessing.monthRef,
        category: mass.proteinProcessing.category,
        item_name: mass.proteinProcessing.itemName,
        gross_weight_kg: mass.proteinProcessing.grossWeightKg,
        trim_loss_kg: mass.proteinProcessing.trimLossKg,
        reject_loss_kg: mass.proteinProcessing.rejectLossKg,
        net_weight_kg: mass.proteinProcessing.netWeightKg,
        total_loss_kg: mass.proteinProcessing.totalLossKg,
        loss_percent: mass.proteinProcessing.lossPercent,
        actual_correction_factor: mass.proteinProcessing.actualCorrectionFactor,
        max_allowed_loss_percent: mass.proteinProcessing.maxAllowedLossPercent,
        status: mass.proteinProcessing.status,
        operator_name: mass.proteinProcessing.operatorName,
      },
      assertRow: (row) => {
        expect(row.id).toBe(mass.proteinProcessing.id);
        expect(row.status).toBe('dentro_da_meta');
        expect(Number(row.net_weight_kg)).toBe(mass.proteinProcessing.netWeightKg);
      },
    });
  });

  test('AAR em /stock_requisitions — Requisição D-1 e Solicitação de Compra', async ({
    request,
  }) => {
    const mass = createEstoqueComprasMass();

    await runAarContract(request, {
      resource: 'stock_requisitions',
      selectQuery: 'id,code,kind,status,source_unit_id,source_unit_name,target_date_str,requested_by,total_estimated_cost',
      preferHeader: 'resolution=merge-duplicates,return=representation',
      payload: {
        id: mass.requisitionD1.id,
        code: mass.requisitionD1.code,
        kind: mass.requisitionD1.kind,
        status: mass.requisitionD1.status,
        source_unit_id: mass.requisitionD1.sourceUnitId,
        source_unit_name: mass.requisitionD1.sourceUnitName,
        target_date_str: mass.requisitionD1.targetDateStr,
        requested_by: mass.requisitionD1.requestedBy,
        items: [],
        total_estimated_cost: mass.requisitionD1.totalEstimatedCost,
      },
      assertRow: (row) => {
        expect(row.id).toBe(mass.requisitionD1.id);
        expect(row.kind).toBe('requisicao_d1');
        expect(row.status).toBe('pendente');
      },
    });

    await runAarContract(request, {
      resource: 'stock_requisitions',
      selectQuery: 'id,code,kind,status,source_unit_id,source_unit_name,target_date_str,requested_by,total_estimated_cost',
      preferHeader: 'resolution=merge-duplicates,return=representation',
      payload: {
        id: mass.purchaseRequest.id,
        code: mass.purchaseRequest.code,
        kind: mass.purchaseRequest.kind,
        status: mass.purchaseRequest.status,
        source_unit_id: mass.purchaseRequest.sourceUnitId,
        source_unit_name: mass.purchaseRequest.sourceUnitName,
        target_date_str: mass.purchaseRequest.targetDateStr,
        requested_by: mass.purchaseRequest.requestedBy,
        items: [],
        total_estimated_cost: mass.purchaseRequest.totalEstimatedCost,
      },
      assertRow: (row) => {
        expect(row.id).toBe(mass.purchaseRequest.id);
        expect(row.kind).toBe('solicitacao_compra');
        expect(row.status).toBe('pendente');
      },
    });
  });
});
