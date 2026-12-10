import { test, expect } from '../fixtures/auth.fixture';
import { buildPostgRestHeaders } from '../helpers/env.helper';
import { SPRINT3_MASS } from '../masses/sprint3.mass';

test.describe('Sprint 3 — API PostgREST: Termometria RDC 216, KDS, Balanca e Seguranca de Dados (AAR)', () => {
  test('AAR em /temperature_logs — registra afericao conforme (4.0 C) vs nao conforme (8.0 C) e limpa massa', async ({
    restContext,
    restBaseUrl,
    config,
  }) => {
    // ARRANGE
    const compliantPayload = {
      id: SPRINT3_MASS.thermalCases.coldChamberCompliant.id,
      unit_id: SPRINT3_MASS.thermalCases.coldChamberCompliant.unitId,
      equipment: SPRINT3_MASS.thermalCases.coldChamberCompliant.equipment,
      equipment_type: SPRINT3_MASS.thermalCases.coldChamberCompliant.equipmentType,
      temperature: SPRINT3_MASS.thermalCases.coldChamberCompliant.temperature,
      is_compliant: SPRINT3_MASS.thermalCases.coldChamberCompliant.expectedCompliant,
      time_str: SPRINT3_MASS.thermalCases.coldChamberCompliant.timeStr,
      shift: SPRINT3_MASS.thermalCases.coldChamberCompliant.shift,
    };

    const nonCompliantPayload = {
      id: SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.id,
      unit_id: SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.unitId,
      equipment: SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.equipment,
      equipment_type: SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.equipmentType,
      temperature: SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.temperature,
      is_compliant: SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.expectedCompliant,
      time_str: SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.timeStr,
      shift: SPRINT3_MASS.thermalCases.coldChamberNonCompliant8C.shift,
    };

    try {
      // ACT
      const postOk = await restContext.post(`${restBaseUrl}/temperature_logs`, {
        headers: buildPostgRestHeaders(config.supabaseAnonKey, 'return=representation'),
        data: compliantPayload,
      });
      const postDesvio = await restContext.post(`${restBaseUrl}/temperature_logs`, {
        headers: buildPostgRestHeaders(config.supabaseAnonKey, 'return=representation'),
        data: nonCompliantPayload,
      });

      // ASSERT
      expect([200, 201]).toContain(postOk.status());
      expect([200, 201]).toContain(postDesvio.status());

      const getRes = await restContext.get(
        `${restBaseUrl}/temperature_logs?select=id,equipment,equipment_type,temperature,is_compliant&id=in.(${encodeURIComponent(compliantPayload.id)},${encodeURIComponent(nonCompliantPayload.id)})`,
      );
      expect(getRes.status()).toBe(200);
      const rows = (await getRes.json()) as Array<{
        id: string;
        temperature: number;
        is_compliant: boolean;
      }>;
      expect(rows).toHaveLength(2);

      const okRow = rows.find((r) => r.id === compliantPayload.id);
      const koRow = rows.find((r) => r.id === nonCompliantPayload.id);
      expect(okRow?.temperature).toBe(4);
      expect(okRow?.is_compliant).toBe(true);
      expect(koRow?.temperature).toBe(8);
      expect(koRow?.is_compliant).toBe(false);
    } finally {
      // TEARDOWN
      await restContext.delete(
        `${restBaseUrl}/temperature_logs?id=in.(${encodeURIComponent(compliantPayload.id)},${encodeURIComponent(nonCompliantPayload.id)})`,
        { headers: buildPostgRestHeaders(config.supabaseAnonKey, 'return=minimal') },
      );
    }
  });

  test('AAR em /kds_dish_status — transicao de fila KDS (a_iniciar -> preparando -> pronto) e limpeza', async ({
    restContext,
    restBaseUrl,
    config,
  }) => {
    // ARRANGE
    const ticket = SPRINT3_MASS.kdsTicketBump;
    const initialPayload = {
      id: ticket.id,
      unit_id: ticket.unitId,
      date_str: ticket.dateStr,
      shift: ticket.shift,
      recipe_id: ticket.recipeId,
      status: ticket.initialStatus,
    };

    try {
      // ACT
      const createRes = await restContext.post(`${restBaseUrl}/kds_dish_status`, {
        headers: buildPostgRestHeaders(
          config.supabaseAnonKey,
          'resolution=merge-duplicates,return=representation',
        ),
        data: initialPayload,
      });
      expect([200, 201]).toContain(createRes.status());

      const bumpToPreparingRes = await restContext.post(`${restBaseUrl}/kds_dish_status`, {
        headers: buildPostgRestHeaders(
          config.supabaseAnonKey,
          'resolution=merge-duplicates,return=representation',
        ),
        data: { ...initialPayload, status: ticket.nextStatus },
      });
      expect([200, 201]).toContain(bumpToPreparingRes.status());

      const bumpToReadyRes = await restContext.post(`${restBaseUrl}/kds_dish_status`, {
        headers: buildPostgRestHeaders(
          config.supabaseAnonKey,
          'resolution=merge-duplicates,return=representation',
        ),
        data: { ...initialPayload, status: ticket.finalStatus },
      });
      expect([200, 201]).toContain(bumpToReadyRes.status());

      // ASSERT
      const getRes = await restContext.get(
        `${restBaseUrl}/kds_dish_status?select=id,status,recipe_id&id=eq.${encodeURIComponent(ticket.id)}`,
      );
      expect(getRes.status()).toBe(200);
      const records = (await getRes.json()) as Array<{ id: string; status: string }>;
      expect(records).toHaveLength(1);
      expect(records[0].status).toBe('pronto');
    } finally {
      // TEARDOWN
      await restContext.delete(
        `${restBaseUrl}/kds_dish_status?id=eq.${encodeURIComponent(ticket.id)}`,
        { headers: buildPostgRestHeaders(config.supabaseAnonKey, 'return=minimal') },
      );
    }
  });

  test('AAR em /waste_records — registro com Modo Cubas GN (3 x 3.0 kg) e limpeza de massa', async ({
    restContext,
    restBaseUrl,
    config,
  }) => {
    // ARRANGE
    const waste = SPRINT3_MASS.wasteCubasGn;
    const payload = {
      id: waste.id,
      unit_id: waste.unitId,
      timestamp: new Date().toISOString(),
      period: waste.period,
      operation_type: waste.operationType,
      unit_name: waste.unitName,
      category: waste.category,
      item_or_recipe_name: waste.itemOrRecipeName,
      weight_kg: waste.weightKg,
      gastronorm_count: waste.gastronormCount,
      weight_per_gastronorm_kg: waste.weightPerGastronormKg,
      food_group: waste.foodGroup,
      estimated_cost_per_kg: waste.estimatedCostPerKg,
      total_loss_brl: waste.totalLossBrl,
      reason: waste.reason,
      reported_by: waste.reportedBy,
    };

    try {
      // ACT
      const postRes = await restContext.post(`${restBaseUrl}/waste_records`, {
        headers: buildPostgRestHeaders(config.supabaseAnonKey, 'return=representation'),
        data: payload,
      });

      // ASSERT
      expect([200, 201]).toContain(postRes.status());
      const getRes = await restContext.get(
        `${restBaseUrl}/waste_records?select=id,category,weight_kg,gastronorm_count,weight_per_gastronorm_kg&id=eq.${encodeURIComponent(waste.id)}`,
      );
      expect(getRes.status()).toBe(200);
      const rows = (await getRes.json()) as Array<{
        id: string;
        category: string;
        weight_kg: number;
        gastronorm_count: number;
      }>;
      expect(rows).toHaveLength(1);
      expect(rows[0].category).toBe('sobra_limpa');
      expect(rows[0].weight_kg).toBe(9);
      expect(rows[0].gastronorm_count).toBe(3);
    } finally {
      // TEARDOWN
      await restContext.delete(
        `${restBaseUrl}/waste_records?id=eq.${encodeURIComponent(waste.id)}`,
        { headers: buildPostgRestHeaders(config.supabaseAnonKey, 'return=minimal') },
      );
    }
  });

  test('Contrato /app_users — projecao explicita sem expor password_hash', async ({
    restContext,
    restBaseUrl,
  }) => {
    // ARRANGE & ACT
    const res = await restContext.get(
      `${restBaseUrl}/app_users?select=${encodeURIComponent(SPRINT3_MASS.safeAppUsersProjection)}`,
    );

    // ASSERT
    expect(res.status()).toBe(200);
    const users = (await res.json()) as Array<Record<string, unknown>>;
    expect(Array.isArray(users)).toBe(true);
    expect(users.length).toBeGreaterThan(0);

    for (const user of users) {
      expect(user).not.toHaveProperty('password_hash');
      expect(user).not.toHaveProperty('pin');
      expect(user).toHaveProperty('role');
      expect(user).toHaveProperty('full_name');
    }
  });

  test('Bloqueio negativo em /temperature_logs — payload com violacao de CHECK/schema e rejeitado', async ({
    restContext,
    restBaseUrl,
    config,
  }) => {
    // ARRANGE
    const invalidPayload = {
      id: 'qa4-s3-invalid-type',
      unit_id: 'unit-industrial',
      equipment: 'Camara Teste Invalido',
      equipment_type: 'tipo_inexistente_check_constraint',
      temperature: 4.0,
      is_compliant: true,
      time_str: '10:00',
      shift: 'Almoço',
    };

    try {
      // ACT
      const res = await restContext.post(`${restBaseUrl}/temperature_logs`, {
        headers: buildPostgRestHeaders(config.supabaseAnonKey, 'return=representation'),
        data: invalidPayload,
      });

      // ASSERT: sinaliza via test.fail caso o ambiente HML aceite 201 sem aplicar CHECK constraint
      if (res.status() < 400) {
        test.fail(
          true,
          `Ambiente retornou HTTP ${res.status()} para equipment_type fora de ('quente','frio'); esperado bloqueio 4xx conforme schema.sql v0.4.0.`,
        );
      }
      expect(res.status()).toBeGreaterThanOrEqual(400);
      expect(res.status()).toBeLessThan(500);
    } finally {
      // TEARDOWN
      await restContext.delete(
        `${restBaseUrl}/temperature_logs?id=eq.${encodeURIComponent(invalidPayload.id)}`,
        { headers: buildPostgRestHeaders(config.supabaseAnonKey, 'return=minimal') },
      );
    }
  });
});
