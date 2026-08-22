import { describe, expect, it, vi } from 'vitest';
import { createProduccionApiClient, type ProduccionApiClient } from './production-api';

function mockFetch(responses: Array<{ status: number; body: unknown }>) {
  let call = 0;
  return vi.fn(async () => {
    const r = responses[Math.min(call++, responses.length - 1)] ?? responses[responses.length - 1];
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as ReturnType<typeof vi.fn> & typeof fetch;
}

describe('production-api → /api/produccion/ordenes', () => {
  it('maps backend ordenes to Produccion[] via list()', async () => {
    const fetchMock = mockFetch([{ status: 200, body: {
      data: [
        { ordenProduccionId: 'o1', estado: 'COMPLETADA', cantidad: 50, observaciones: 'Lote A', fechaProduccion: '2025-08-10', receta: { Producto: { id: 'p1', nombre: 'Pan' } } },
        { ordenProduccionId: 'o2', estado: 'PENDIENTE', cantidad: 30, receta: { Producto: { id: 'p2', nombre: 'Pastel' } } },
      ],
      meta: { total: 2 },
    }}]);
    const api = createProduccionApiClient('http://localhost:3000', async () => 'tok', fetchMock);

    const result = await api.list();

    expect(result.total).toBe(2);
    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({ produccionId: 'o1', productoId: 'p1', productoNombre: 'Pan', cantidadProducida: 50, estado: 'COMPLETADA' });
    expect(result.items[1]).toMatchObject({ produccionId: 'o2', productoId: 'p2', productoNombre: 'Pastel', estado: 'PENDIENTE' });
  });

  it('gets a single orden by id', async () => {
    const fetchMock = mockFetch([{ status: 200, body: {
      ordenProduccionId: 'o1', estado: 'EN_PROCESO', cantidad: 10, receta: { Producto: { id: 'p1', nombre: 'Pan' } } },
    }]);
    const api = createProduccionApiClient('http://localhost:3000', async () => 'tok', fetchMock);
    const item = await api.getById('o1');
    expect(item).toMatchObject({ produccionId: 'o1', productoNombre: 'Pan', estado: 'EN_PROCESO' });
  });

  it('sends POST /aprobar for EN_PROCESO update', async () => {
    const fetchMock = mockFetch([
      { status: 200, body: {} },
      { status: 200, body: { ordenProduccionId: 'o1', estado: 'EN_PROCESO', cantidad: 10, receta: { Producto: { id: 'p1', nombre: 'Pan' } } } },
    ]);
    const api = createProduccionApiClient('http://localhost:3000', async () => 'tok', fetchMock);
    const result = await api.update('o1', { estado: 'EN_PROCESO' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ produccionId: 'o1', estado: 'EN_PROCESO' });
  });

  it('remove calls cancelar', async () => {
    const fetchMock = mockFetch([{ status: 200, body: {} }]);
    const api = createProduccionApiClient('http://localhost:3000', async () => 'tok', fetchMock);
    await api.remove('o1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(String(fetchMock.mock.calls[0][0])).toContain('/ordenes/o1/cancelar');
  });
});
