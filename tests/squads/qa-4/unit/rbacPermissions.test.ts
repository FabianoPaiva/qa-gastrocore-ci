import { beforeEach, describe, expect, it } from 'vitest';
import { authService } from '@/src/services/authService';
import { defaultRolePermissions, getRoleCapabilities } from '@/src/data/permissionsData';
import { defaultUsers } from '@/src/data/defaultUsers';

describe('RBAC, Autenticação PIN e Cooldown de Segurança', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('Matriz de Capacidades RBAC (Dual-Shell)', () => {
    it('isola perfis de Chão de Fábrica (cozinheiro e atendente) com zero acesso financeiro', () => {
      const chef = defaultUsers.find((u) => u.role === 'cozinheiro');
      const atendente = defaultUsers.find((u) => u.role === 'atendente');

      expect(chef).toBeDefined();
      expect(atendente).toBeDefined();

      const chefCaps = getRoleCapabilities(chef!, 'cozinheiro', defaultRolePermissions);
      expect(chefCaps.isFloorOnlyRole).toBe(true);
      expect(chefCaps.canViewFinancials).toBe(false);
      expect(chefCaps.canExportReports).toBe(false);
      expect(chefCaps.canEditInventory).toBe(false);
      expect(chefCaps.canManageUnits).toBe(false);

      const atendCaps = getRoleCapabilities(atendente!, 'atendente', defaultRolePermissions);
      expect(atendCaps.isFloorOnlyRole).toBe(true);
      expect(atendCaps.canViewFinancials).toBe(false);
      expect(atendCaps.canExportReports).toBe(false);
    });

    it('garante segregação entre estoquista, nutricionista, financeiro e admin', () => {
      const estoqueCaps = getRoleCapabilities(null, 'estoquista', defaultRolePermissions);
      expect(estoqueCaps.canEditInventory).toBe(true);
      expect(estoqueCaps.canViewFinancials).toBe(false);

      const nutriCaps = getRoleCapabilities(null, 'nutricionista', defaultRolePermissions);
      expect(nutriCaps.canEditRecipes).toBe(true);
      expect(nutriCaps.canEditMenu).toBe(true);
      expect(nutriCaps.canViewFinancials).toBe(true);
      expect(nutriCaps.canManageUnits).toBe(false);

      const adminCaps = getRoleCapabilities(null, 'admin', defaultRolePermissions);
      expect(adminCaps.canManageUnits).toBe(true);
      expect(adminCaps.canManageSettings).toBe(true);
      expect(adminCaps.canAccessMasterPortal).toBe(false);

      const masterCaps = getRoleCapabilities(
        { id: 'm1', email: 'master@cesic.com.br', name: 'Master', role: 'admin', isMasterAdmin: true },
        'admin',
        defaultRolePermissions
      );
      expect(masterCaps.canAccessMasterPortal).toBe(true);
    });
  });

  describe('authService.loginWithPin — Autenticação KDS, Bloqueio de Master Admin e Cooldown 60s', () => {
    it('autentica todos os perfis operacionais configurados em defaultUsers pelos respectivos PINs', async () => {
      const usersWithPin = defaultUsers.filter((u) => Boolean(u.pin));
      expect(usersWithPin.length).toBeGreaterThan(0);

      for (const expectedUser of usersWithPin) {
        sessionStorage.clear();
        const authenticatedUser = await authService.loginWithPin(expectedUser.pin!);
        expect(authenticatedUser.id).toBe(expectedUser.id);
        expect(authenticatedUser.role).toBe(expectedUser.role);
        authService.logout();
      }
    });

    it('rejeita PIN vazio ou com comprimento inválido', async () => {
      const shortestPin = defaultUsers
        .map((u) => u.pin ?? '')
        .filter(Boolean)
        .sort((a, b) => a.length - b.length)[0];

      await expect(authService.loginWithPin('')).rejects.toThrow(/4 dígitos/i);
      if (shortestPin && shortestPin.length > 1) {
        await expect(authService.loginWithPin(shortestPin.slice(0, -1))).rejects.toThrow(/4 dígitos/i);
      }
    });

    it('ativa cooldown de 60 segundos após 5 tentativas consecutivas de PIN inválido', async () => {
      const knownPins = new Set(defaultUsers.map((u) => u.pin).filter(Boolean));
      const candidateInvalidPins = ['9999', '0000', '9876', '1111', '2222', '3333'];
      const invalidPin = candidateInvalidPins.find((p) => !knownPins.has(p)) ?? '9999';

      const floorUser = defaultUsers.find((u) => u.role === 'cozinheiro' && Boolean(u.pin));
      expect(floorUser?.pin).toBeTruthy();

      for (let attempt = 1; attempt <= 4; attempt++) {
        await expect(authService.loginWithPin(invalidPin)).rejects.toThrow(/não reconhecido/i);
      }

      await expect(authService.loginWithPin(invalidPin)).rejects.toThrow(/não reconhecido/i);
      await expect(authService.loginWithPin(floorUser!.pin!)).rejects.toThrow(/Aguarde \d+s/i);
    });
  });
});
