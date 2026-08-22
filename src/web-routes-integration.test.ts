import { describe, expect, it, vi } from 'vitest';
import { createGastosApiClient } from './expenses-api';
import { createConceptosGastoApiClient } from './expense-concepts-api';
import { createPlanesApiClient } from './plans-api';
import { createReferidosApiClient } from './referrals-api';

function mockFetch(routes: Array<{ match: RegExp; status: number; body: unknown }>) {
  return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const path = typeof url === 'string' ? url : url instanceof Request ? url.url : url.toString();
    const route = routes.find((r) => r.match.test(path));
    if (!route) throw new Error(`unmocked url: ${path}`);
    void init;
    return new Response(JSON.stringify(route.body), {
      status: route.status,
      headers: { 'content-type': 'application/json' },
    });
  }) as unknown as typeof fetch;
}

describe('contrato móvil ↔ rutas REST nuevas del backend web', () => {
  it('gastos: parsea la respuesta de GET /api/mobile/expenses', async () => {
    const fetchMock = mockFetch([{
      match: /\/api\/mobile\/expenses$/,
      status: 200,
      body: {
        items: [{
          gastoId: 'g1',
          conceptoId: 'c1',
          conceptoNombre: 'Combustible',
          monto: 1500,
          descripcion: 'Gasolina',
          fecha: '2025-08-01T00:00:00.000Z',
          comprobante: 'F-001',
          estado: 'APROBADO',
          createdAt: '2025-08-01T00:00:00.000Z',
          updatedAt: '2025-08-01T00:00:00.000Z',
        }],
      },
    }]);
    const api = createGastosApiClient('http://localhost:3000', async () => 'tok', fetchMock);
    const result = await api.list();
    expect(result.items[0]).toMatchObject({ gastoId: 'g1', conceptoNombre: 'Combustible', monto: 1500, estado: 'APROBADO' });
  });

  it('conceptos: parsea la respuesta de GET /api/mobile/expense-concepts', async () => {
    const fetchMock = mockFetch([{
      match: /\/api\/mobile\/expense-concepts$/,
      status: 200,
      body: {
        items: [{ conceptoId: 'c1', nombre: 'Oficina', estado: 'ACTIVO', createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' }],
      },
    }]);
    const api = createConceptosGastoApiClient('http://localhost:3000', async () => 'tok', fetchMock);
    const result = await api.list();
    expect(result.items[0]).toMatchObject({ conceptoId: 'c1', nombre: 'Oficina', estado: 'ACTIVO' });
  });

  it('planes: parsea el mapeo del schema Plan (maxUsuarios→usuariosMax, features Json→string[])', async () => {
    const fetchMock = mockFetch([{
      match: /\/api\/mobile\/plans$/,
      status: 200,
      body: {
        items: [{
          planId: 'p1',
          nombre: 'Básico',
          precio: 10,
          moneda: 'USD',
          usuariosMax: 3,
          almacenMax: 2,
          productosMax: 100,
          features: ['ventas'],
          estado: 'ACTIVO',
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-02T00:00:00.000Z',
        }],
      },
    }]);
    const api = createPlanesApiClient('http://localhost:3000', async () => 'tok', fetchMock);
    const result = await api.list();
    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({ planId: 'p1', usuariosMax: 3, almacenMax: 2, features: ['ventas'], moneda: 'USD' });
  });

  it('referidos: parsea AffiliateReferral→Referido y stats agregadas', async () => {
    const fetchMock = mockFetch([
      {
        match: /\/api\/mobile\/referrals\/stats$/,
        status: 200,
        body: { total: 10, activos: 6, recompensas: 3 },
      },
      {
        match: /\/api\/mobile\/referrals$/,
        status: 200,
        body: {
          items: [{
            referidoId: 'r1',
            referidoPor: 'tenant-1',
            clienteId: 't2',
            estado: 'PENDIENTE',
            fechaRegistro: '2025-07-01T00:00:00.000Z',
            createdAt: '2025-07-01T00:00:00.000Z',
            updatedAt: '2025-07-01T00:00:00.000Z',
          }],
        },
      },
    ]);
    const api = createReferidosApiClient('http://localhost:3000', async () => 'tok', fetchMock);
    const [list, stats] = await Promise.all([api.list(), api.getStats()]);
    expect(list.items[0]).toMatchObject({ referidoId: 'r1', clienteId: 't2', estado: 'PENDIENTE' });
    expect(stats).toEqual({ total: 10, activos: 6, recompensas: 3 });
  });

  it('referidos: POST devuelve 501 NOT_IMPLEMENTED y el cliente lo propaga como error', async () => {
    const fetchMock = mockFetch([{
      match: /\/api\/mobile\/referrals$/,
      status: 501,
      body: { error: 'Registro de referidos de clientes no disponible', code: 'NOT_IMPLEMENTED' },
    }]);
    const api = createReferidosApiClient('http://localhost:3000', async () => 'tok', fetchMock);
    await expect(api.create({ clienteId: 'c1' })).rejects.toThrow('API error: 501');
  });
});
