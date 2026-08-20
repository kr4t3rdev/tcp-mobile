import { describe, expect, it } from 'vitest';
import { BUSINESS_TABS } from './definitions';
import type { BusinessTab } from './types';

describe('accounting tab navigation contract', () => {
  it('adds Contabilidad as a top-level business section', () => {
    expect(BUSINESS_TABS.map((tab) => tab.id)).toEqual([
      'dashboard',
      'products',
      'clients',
      'providers',
      'warehouses',
      'sales',
      'accounting',
      'profile',
    ]);
    expect(BUSINESS_TABS.map((tab) => tab.label)).toEqual([
      'Resumen',
      'Productos',
      'Clientes',
      'Proveedores',
      'Almacenes',
      'Ventas',
      'Contabilidad',
      'Perfil',
    ]);
  });

  it('keeps accounting as a valid tab state for navigation consumers', () => {
    const accountingTab: BusinessTab = 'accounting';

    expect(accountingTab).toBe('accounting');
    expect(BUSINESS_TABS.find((tab) => tab.id === accountingTab)?.symbol).toBe('banknote.fill');
  });
});
