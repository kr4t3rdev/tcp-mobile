import { describe, expect, it } from 'vitest';
import { buildStockQuery, type StockQueryForm } from './products-validation';

const baseForm: StockQueryForm = {
  ubicacionId: 'loc-1',
  tipoUbicacion: 'almacen',
  includeZero: false,
};

describe('products stock query validation', () => {
  it('builds a valid stock query with all fields', () => {
    const result = buildStockQuery(baseForm);

    expect(result.query).toEqual({
      ubicacionId: 'loc-1',
      tipoUbicacion: 'almacen',
      includeZero: 'false',
    });
    expect(result.error).toBe('');
  });

  it('sets includeZero to true when checked', () => {
    const result = buildStockQuery({ ...baseForm, includeZero: true });

    expect(result.query?.includeZero).toBe('true');
  });

  it('rejects empty ubicacionId', () => {
    const result = buildStockQuery({ ...baseForm, ubicacionId: '' });

    expect(result.query).toBeNull();
    expect(result.error).toContain('ubicacion');
  });

  it('rejects invalid tipoUbicacion', () => {
    const result = buildStockQuery({ ...baseForm, tipoUbicacion: 'invalid' as StockQueryForm['tipoUbicacion'] });

    expect(result.query).toBeNull();
    expect(result.error).toContain('Tipo');
  });

  it('trims whitespace from ubicacionId', () => {
    const result = buildStockQuery({ ...baseForm, ubicacionId: '  loc-1  ' });

    expect(result.query?.ubicacionId).toBe('loc-1');
  });
});
