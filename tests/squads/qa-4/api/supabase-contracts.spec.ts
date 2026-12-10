import { test, expect, type APIRequestContext } from '@playwright/test';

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

async function runAarContractCycle<TCreate, TResponse>(
  request: APIRequestContext,
  options: {
    resource: string;
    selectQuery: string;
    payload: TCreate;
    idField?: string;
    preferHeader?: string;
    validateItem: (item: TResponse) => void;
  }
): Promise<void> {
  const idField = options.idField || 'id';
  const createdId = (options.payload as Record<string, unknown>)[idField];

  // 1. ARRANGE: Prepara dados e limpa resíduo prévio caso exista
  if (createdId) {
    await request.delete(
      `${REST_BASE}/${options.resource}?${idField}=eq.${encodeURIComponent(String(createdId))}`,
      { headers: buildHeaders() }
    );
  }

  // 2. ACT: Executa POST de criação/upsert e GET de leitura filtrada
  const postRes = await request.post(`${REST_BASE}/${options.resource}`, {
    headers: buildHeaders(options.preferHeader || 'return=representation'),
    data: options.payload,
  });

  // 3. ASSERT: Valida status HTTP e estrutura/contrato JSON
  expect([200, 201]).toContain(postRes.status());

  const getRes = await request.get(
    `${REST_BASE}/${options.resource}?select=${encodeURIComponent(options.selectQuery)}&${idField}=eq.${encodeURIComponent(String(createdId))}`,
    { headers: buildHeaders() }
  );
  expect(getRes.status()).toBe(200);

  const body = await getRes.json();
  expect(Array.isArray(body)).toBe(true);
  expect(body.length).toBeGreaterThanOrEqual(1);
  options.validateItem(body[0] as TResponse);

  // 4. TEARDOWN: Remove o registro sintético criado no teste
  if (createdId) {
    const delRes = await request.delete(
      `${REST_BASE}/${options.resource}?${idField}=eq.${encodeURIComponent(String(createdId))}`,
      { headers: buildHeaders() }
    );
    expect([200, 204]).toContain(delRes.status());
  }
}

test.describe('Sprint 2 — Contratos Supabase PostgREST (/rest/v1/*) — Padrão AAR', () => {
  test.skip(
    !SUPABASE_URL || !SUPABASE_ANON_KEY,
    'Defina SUPABASE_URL e SUPABASE_ANON_KEY no .env.local (a partir de tests/squads/qa-4/.env.example) ou nos Secrets do CI'
  );

  test('GET /kitchen_units retorna unidades operacionais com contrato JSON válido', async ({ request }) => {
    // ARRANGE
    const url = `${REST_BASE}/kitchen_units?select=id,code,name,type,average_pax_per_day,contract_price_per_pax,status`;

    // ACT
    const res = await request.get(url, { headers: buildHeaders() });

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

  test('GET /app_users aplica projeção explícita segura sem vazar password_hash', async ({ request }) => {
    // ARRANGE
    const safeSelect = 'id,email,full_name,role,unit_id,created_at,updated_at';

    // ACT
    const res = await request.get(`${REST_BASE}/app_users?select=${encodeURIComponent(safeSelect)}`, {
      headers: buildHeaders(),
    });

    // ASSERT
    expect(res.status()).toBe(200);
    const users = await res.json();
    expect(Array.isArray(users)).toBe(true);
    for (const user of users) {
      expect(user).not.toHaveProperty('password_hash');
      expect(typeof user.id).toBe('string');
      expect(typeof user.role).toBe('string');
    }
  });

  test('AAR em /waste_records (Balança RDC 216)', async ({ request }) => {
    const id = `waste-qa4-${Date.now()}`;
    await runAarContractCycle(request, {
      resource: 'waste_records',
      selectQuery: 'id,unit_id,category,weight_kg,total_loss_brl,reported_by',
      payload: {
        id,
        unit_id: 'unit-industrial',
        timestamp: new Date().toISOString(),
        period: 'Almoço',
        operation_type: 'in_loco',
        unit_name: 'Fábrica Alpha',
        category: 'sobra_limpa',
        item_or_recipe_name: 'Arroz Branco QA-4',
        weight_kg: 4.5,
        estimated_cost_per_kg: 18.2,
        total_loss_brl: 81.9,
        reason: 'Validação contrato Sprint 2 QA-4',
        reported_by: 'QA-4 Automatizado',
      },
      validateItem: (row: Record<string, unknown>) => {
        expect(row.id).toBe(id);
        expect(row.category).toBe('sobra_limpa');
        expect(Number(row.weight_kg)).toBe(4.5);
      },
    });
  });

  test('AAR em /temperature_logs (Termometria RDC 216)', async ({ request }) => {
    const id = `temp-qa4-${Date.now()}`;
    await runAarContractCycle(request, {
      resource: 'temperature_logs',
      selectQuery: 'id,unit_id,equipment,equipment_type,temperature,is_compliant,time_str,shift',
      payload: {
        id,
        unit_id: 'unit-industrial',
        equipment: 'Câmara Fria 02 (Hortifrúti & Lácteos)',
        equipment_type: 'frio',
        temperature: 4.0,
        is_compliant: true,
        time_str: '10:15',
        shift: 'Almoço',
      },
      validateItem: (row: Record<string, unknown>) => {
        expect(row.id).toBe(id);
        expect(row.equipment_type).toBe('frio');
        expect(row.is_compliant).toBe(true);
      },
    });
  });

  test('AAR em /stock_movements (Kardex PVPS)', async ({ request }) => {
    const id = `mov-qa4-${Date.now()}`;
    await runAarContractCycle(request, {
      resource: 'stock_movements',
      selectQuery: 'id,ingredient_id,ingredient_name,type,quantity,unit,previous_stock,new_stock,user_name',
      payload: {
        id,
        ingredient_id: 'ing-alcatra-01',
        ingredient_name: 'Alcatra Bovina Resfriada',
        type: 'saida',
        quantity: 2,
        unit: 'kg',
        previous_stock: 85,
        new_stock: 83,
        reason: 'Validação contrato Kardex Sprint 2 QA-4',
        timestamp: new Date().toISOString(),
        user_name: 'QA-4 Automatizado',
      },
      validateItem: (row: Record<string, unknown>) => {
        expect(row.id).toBe(id);
        expect(row.type).toBe('saida');
      },
    });
  });

  test('AAR em /protein_processing_logs (Beneficiamento Açougue)', async ({ request }) => {
    const id = `prot-qa4-${Date.now()}`;
    await runAarContractCycle(request, {
      resource: 'protein_processing_logs',
      selectQuery: 'id,unit_name,category,item_name,gross_weight_kg,net_weight_kg,loss_percent,status,operator_name',
      payload: {
        id,
        unit_id: 'unit-industrial',
        unit_name: 'Fábrica Alpha',
        date_str: '2026-12-07',
        month_ref: '2026-12',
        category: 'bovino',
        item_name: 'Alcatra Bovina QA-4',
        gross_weight_kg: 40,
        trim_loss_kg: 3.5,
        reject_loss_kg: 1.5,
        net_weight_kg: 35,
        total_loss_kg: 5,
        loss_percent: 12.5,
        actual_correction_factor: 1.14,
        max_allowed_loss_percent: 18,
        status: 'dentro_da_meta',
        operator_name: 'QA-4 Automatizado',
      },
      validateItem: (row: Record<string, unknown>) => {
        expect(row.id).toBe(id);
        expect(row.status).toBe('dentro_da_meta');
      },
    });
  });

  test('AAR em /stock_requisitions (Requisição D-1)', async ({ request }) => {
    const id = `req-qa4-${Date.now()}`;
    await runAarContractCycle(request, {
      resource: 'stock_requisitions',
      selectQuery: 'id,code,kind,status,source_unit_name,target_date_str,requested_by',
      payload: {
        id,
        code: `REQ-QA4-${Date.now().toString().slice(-4)}`,
        kind: 'requisicao_d1',
        status: 'pendente',
        source_unit_id: 'unit-industrial',
        source_unit_name: 'Fábrica Alpha',
        target_date_str: '2026-12-08',
        requested_by: 'QA-4 Automatizado',
        items: [],
        total_estimated_cost: 0,
      },
      validateItem: (row: Record<string, unknown>) => {
        expect(row.id).toBe(id);
        expect(row.kind).toBe('requisicao_d1');
      },
    });
  });

  test('AAR em /kds_dish_status e /system_heartbeat com UPSERT (Prefer: merge-duplicates)', async ({ request }) => {
    const kdsId = `unit-industrial_2026-12-07_almoco_rec-qa4-${Date.now()}`;
    await runAarContractCycle(request, {
      resource: 'kds_dish_status',
      selectQuery: 'id,unit_id,date_str,shift,recipe_id,status',
      preferHeader: 'resolution=merge-duplicates,return=representation',
      payload: {
        id: kdsId,
        unit_id: 'unit-industrial',
        date_str: '2026-12-07',
        shift: 'Almoço',
        recipe_id: 'rec-01',
        status: 'preparando',
      },
      validateItem: (row: Record<string, unknown>) => {
        expect(row.id).toBe(kdsId);
        expect(['a_iniciar', 'preparando', 'pronto']).toContain(row.status);
      },
    });

    const hbId = `qa4-heartbeat-${Date.now()}`;
    await runAarContractCycle(request, {
      resource: 'system_heartbeat',
      selectQuery: 'id,environment,source',
      preferHeader: 'resolution=merge-duplicates,return=representation',
      payload: {
        id: hbId,
        environment: 'homologacao',
        last_ping_at: new Date().toISOString(),
        source: 'playwright-qa4',
      },
      validateItem: (row: Record<string, unknown>) => {
        expect(row.id).toBe(hbId);
        expect(row.environment).toBe('homologacao');
      },
    });
  });
});
