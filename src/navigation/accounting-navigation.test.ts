import { describe, expect, it } from 'vitest';
import { BUSINESS_TABS } from './definitions';
import type { BusinessTab } from './types';

describe('new tab navigation contract', () => {
  it('defines five business sections with the correct order', () => {
    expect(BUSINESS_TABS.map((tab) => tab.id)).toEqual([
      'dashboard',
      'gestion',
      'acciones',
      'contabilidad',
      'configuracion',
    ]);
    expect(BUSINESS_TABS.map((tab) => tab.label)).toEqual([
      'Dashboard',
      'Gestión',
      'Acciones',
      'Contabilidad',
      'Config',
    ]);
  });

  it('validates each tab has a valid SF Symbol', () => {
    for (const tab of BUSINESS_TABS) {
      expect(tab.symbol).toMatch(/^[a-z0-9.]+$/);
      expect(tab.symbol.length).toBeGreaterThan(0);
    }
  });
});
