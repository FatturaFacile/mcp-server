import { ExecutionContext } from '../../src/types/context.js';
import { RbacPermissionContext } from '../../src/permissions/rbac.js';

export function createContext(): ExecutionContext {
  const tenantId = `tenant_${crypto.randomUUID()}`;
  return {
    correlationId: crypto.randomUUID(),
    timestamp: new Date(),
    tenant: {
      tenantId,
      partitionKey: `part_${tenantId}`,
      isolationLevel: 'strict',
      features: ['invoicing'],
    },
    user: {
      userId: 'usr_admin',
      email: 'admin@fatturafacile.eu',
      role: 'SuperAdministrator',
      groups: ['admins'],
    },
    company: {
      companyId: 'comp_main',
      legalName: 'Fattura Facile S.r.l.',
      taxId: 'IT12345678901',
      country: 'IT',
      currency: 'EUR',
    },
    permissions: new RbacPermissionContext('SuperAdministrator'),
  };
}
