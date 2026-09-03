import { describe, expect, it, vi } from 'vitest';
import { createFacturasApiClient } from './invoicing-api';
describe('invoicing-api', () => {
  it('lists real invoices through the mobile endpoint', async () => {
    const fetchApi = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      items: [{
        facturaId: 'invoice-1',
        numeroFactura: 'FAC-000001',
        tipoDocumento: 'FACTURA',
        clienteId: 'client-1',
        clienteNombre: 'Comercial Norte',
        ventaId: 'sale-1',
        subtotal: 100,
        impuestos: 10,
        descuento: 0,
        total: 110,
        estado: 'PENDIENTE',
        fechaEmision: '2026-08-01T12:00:00.000Z',
        fechaVencimiento: null,
        createdAt: '2026-08-01T12:00:00.000Z',
        updatedAt: '2026-08-01T12:00:00.000Z',
      }],
      pagination: { page: 1, limit: 50, total: 37, totalPages: 1 },
    }), { status: 200 }));
    const api = createFacturasApiClient(
      'http://localhost:3000',
      async () => 'token',
      fetchApi,
    );

    const result = await api.list();

    expect(fetchApi).toHaveBeenCalledWith(
      'http://localhost:3000/api/mobile/invoicing',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer token' }),
      }),
    );
    expect(result.items[0]).toMatchObject({
      numeroFactura: 'FAC-000001',
      clienteNombre: 'Comercial Norte',
      estado: 'PENDIENTE',
      total: 110,
    });
    expect(result.total).toBe(37);
  });
});
