import { describe, expect, it } from 'vitest';
import { createAsistenciaApiClient } from './attendance-api';
describe('attendance-api', () => {
  it('creates an attendance API client', () => {
    const api = createAsistenciaApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.registerEntrada).toBe('function');
    expect(typeof api.registerSalida).toBe('function');
  });
});
