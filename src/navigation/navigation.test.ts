import { describe, expect, it } from 'vitest';
import { BUSINESS_TABS } from './definitions';
import { handleMobileBack, handleGestionBack, handleAccionesBack } from './navigation-back';
import type { BusinessTab } from './types';

describe('business tab definitions', () => {
  it('defines the five business sections in order', () => {
    expect(BUSINESS_TABS.map((tab) => tab.id)).toEqual(['dashboard', 'gestion', 'acciones', 'contabilidad', 'configuracion']);
  });

  it('labels every tab in neutral Spanish', () => {
    expect(BUSINESS_TABS.map((tab) => tab.label)).toEqual(['Dashboard', 'Gestión', 'Acciones', 'Contabilidad', 'Config']);
  });

  it('provides an SF Symbol name per tab', () => {
    for (const tab of BUSINESS_TABS) {
      expect(tab.symbol).toMatch(/^[a-z0-9.]+$/);
      expect(tab.symbol.length).toBeGreaterThan(0);
    }
  });
});

describe('mobile navigation back', () => {
  const tabs: BusinessTab[] = ['dashboard', 'gestion', 'acciones', 'contabilidad', 'configuracion'];

  it('returns to dashboard from gestion and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('gestion', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to dashboard from acciones and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('acciones', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to dashboard from contabilidad and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('contabilidad', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('returns to dashboard from configuracion and consumes the event', () => {
    const navigate = (target: BusinessTab) => targets.push(target);
    const targets: BusinessTab[] = [];

    expect(handleMobileBack('configuracion', navigate)).toBe(true);
    expect(targets).toEqual(['dashboard']);
  });

  it('leaves the dashboard back event to the operating system', () => {
    expect(handleMobileBack('dashboard', (target) => tabs.includes(target))).toBe(false);
  });
});

describe('gestion sub-navigation back', () => {
  it('returns to menu from products and consumes the event', () => {
    const navigate = (target: string) => targets.push(target);
    const targets: string[] = [];

    expect(handleGestionBack('products', navigate)).toBe(true);
    expect(targets).toEqual(['menu']);
  });

  it('returns to menu from categories and consumes the event', () => {
    const navigate = (target: string) => targets.push(target);
    const targets: string[] = [];

    expect(handleGestionBack('categories', navigate)).toBe(true);
    expect(targets).toEqual(['menu']);
  });

  it('returns to menu from units and consumes the event', () => {
    const navigate = (target: string) => targets.push(target);
    const targets: string[] = [];

    expect(handleGestionBack('units', navigate)).toBe(true);
    expect(targets).toEqual(['menu']);
  });

  it('leaves the menu back event to the parent handler', () => {
    expect(handleGestionBack('menu', () => {})).toBe(false);
  });
});

describe('acciones sub-navigation back', () => {
  it('returns to menu from clients and consumes the event', () => {
    const navigate = (target: string) => targets.push(target);
    const targets: string[] = [];

    expect(handleAccionesBack('clients', navigate)).toBe(true);
    expect(targets).toEqual(['menu']);
  });

  it('leaves the menu back event to the parent handler', () => {
    expect(handleAccionesBack('menu', () => {})).toBe(false);
  });
});
