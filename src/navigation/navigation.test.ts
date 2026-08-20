import { describe, expect, it } from 'vitest';
import { BUSINESS_TABS } from './definitions';
import { handleMobileBack } from './navigation-back';
import type { BusinessTab } from './types';

describe('business tab definitions', () => {
  it('defines the eight business sections in order', () => {
    expect(BUSINESS_TABS.map((tab) => tab.id)).toEqual(['dashboard', 'products', 'clients', 'providers', 'warehouses', 'sales', 'accounting', 'profile']);
  });

  it('labels every tab in neutral Spanish', () => {
    expect(BUSINESS_TABS.map((tab) => tab.label)).toEqual(['Resumen', 'Productos', 'Clientes', 'Proveedores', 'Almacenes', 'Ventas', 'Contabilidad', 'Perfil']);
  });

  it('provides an SF Symbol name per tab', () => {
    for (const tab of BUSINESS_TABS) {
      expect(tab.symbol).toMatch(/^[a-z0-9.]+$/);
      expect(tab.symbol.length).toBeGreaterThan(0);
    }
  });
});

describe('mobile navigation back', () => {
  const tabs: BusinessTab[] = ['dashboard', 'products', 'clients', 'providers', 'warehouses', 'sales', 'accounting', 'profile'];

  it('returns to the dashboard from sales and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('sales', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to the dashboard from products and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('products', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to the dashboard from profile and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('profile', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to the dashboard from accounting and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('accounting', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to the dashboard from clients and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('clients', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to the dashboard from providers and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('providers', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to the dashboard from warehouses and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('warehouses', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('leaves the dashboard back event to the operating system', () => {
    expect(handleMobileBack('dashboard', (target) => tabs.includes(target))).toBe(false);
  });
});
