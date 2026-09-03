import { describe, expect, it, vi } from 'vitest';
import { createOfertasApiClient } from './offers-api';
describe('offers-api', () => {
  it('lists real offers through the mobile read endpoint', async () => {
    const fetchApi = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      items: [{
        ofertaId: 'offer-1',
        numeroOferta: 'OF-000001',
        clienteId: 'client-1',
        clienteNombre: 'Comercial Norte',
        fechaEmision: '2026-08-01T12:00:00.000Z',
        fechaVencimiento: null,
        estado: 'PENDIENTE',
        subtotal: 100,
        impuestos: 10,
        total: 110,
        createdAt: '2026-08-01T12:00:00.000Z',
        updatedAt: '2026-08-01T12:00:00.000Z',
      }],
    }), { status: 200 }));
    const api = createOfertasApiClient(
      'http://localhost:3000',
      async () => 'token',
      fetchApi,
    );

    const result = await api.list();

    expect(fetchApi).toHaveBeenCalledWith(
      'http://localhost:3000/api/mobile/offers',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer token' }),
      }),
    );
    expect(result.items[0]).toMatchObject({
      numeroOferta: 'OF-000001',
      clienteNombre: 'Comercial Norte',
      estado: 'PENDIENTE',
      total: 110,
    });
  });

  it('uses the shared refresh-on-401 behavior', async () => {
    const fetchApi = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'expired' }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    const getToken = vi.fn()
      .mockResolvedValueOnce('expired-token')
      .mockResolvedValueOnce('fresh-token');
    const refreshOnUnauthorized = vi.fn().mockResolvedValue(undefined);
    const api = createOfertasApiClient(
      'http://localhost:3000',
      getToken,
      fetchApi,
      undefined,
      { refreshOnUnauthorized },
    );

    await api.list();

    expect(refreshOnUnauthorized).toHaveBeenCalledOnce();
    expect(fetchApi).toHaveBeenNthCalledWith(
      2,
      'http://localhost:3000/api/mobile/offers',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer fresh-token' }),
      }),
    );
  });
});
