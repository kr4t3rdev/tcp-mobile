import { describe, expect, it } from 'vitest';
import { BUSINESS_TABS } from './definitions';
import { handleMobileBack } from './navigation-back';
import type { BusinessTab } from './types';

describe('business tab definitions', () => {
  it('defines the seven business sections in order', () => {
    expect(BUSINESS_TABS.map((tab) => tab.id)).toEqual(['products', 'providers', 'clients', 'warehouses', 'priceList', 'pos', 'categories']);
  });

  it('labels every tab in neutral Spanish', () => {
    expect(BUSINESS_TABS.map((tab) => tab.label)).toEqual(['Productos', 'Proveedores', 'Clientes', 'Almacenes', 'Listado de Precio', 'Puntos de Venta', 'Categorias']);
  });

  it('provides an SF Symbol name per tab', () => {
    for (const tab of BUSINESS_TABS) {
      expect(tab.symbol).toMatch(/^[a-z0-9.]+$/);
      expect(tab.symbol.length).toBeGreaterThan(0);
    }
  });
});

describe('mobile navigation back', () => {
  const tabs: BusinessTab[] = ['products', 'providers', 'clients', 'warehouses', 'priceList', 'pos', 'categories'];

  it('returns to products from providers and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('providers', navigate)).toBe(true);
    expect(targets).toEqual(['products']);
  });

  it('returns to products from clients and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('clients', navigate)).toBe(true);
    expect(targets).toEqual(['products']);
  });

  it('returns to products from warehouses and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('warehouses', navigate)).toBe(true);
    expect(targets).toEqual(['products']);
  });

  it('returns to products from priceList and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('priceList', navigate)).toBe(true);
    expect(targets).toEqual(['products']);
  });

  it('returns to products from pos and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('pos', navigate)).toBe(true);
    expect(targets).toEqual(['products']);
  });

  it('returns to products from categories and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('categories', navigate)).toBe(true);
    expect(targets).toEqual(['products']);
  });

  it('leaves the products back event to the operating system', () => {
    expect(handleMobileBack('products', (target) => tabs.includes(target))).toBe(false);
  });
});
