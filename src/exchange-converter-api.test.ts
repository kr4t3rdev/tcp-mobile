import { describe, expect, it } from 'vitest';
import { createExchangeConverterApiClient } from './exchange-converter-api';
describe('exchange-converter-api', () => {
  it('creates an exchange converter API client', () => {
    const api = createExchangeConverterApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.listMonedas).toBe('function');
    expect(typeof api.convertir).toBe('function');
    expect(typeof api.getTasas).toBe('function');
  });
});
