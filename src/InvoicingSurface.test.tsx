import { describe, expect, it, vi } from 'vitest';
import { renderWithAppearance } from '../test/helpers/render';
import { InvoicingSurface } from './InvoicingSurface';

describe('InvoicingSurface', () => {
  it('renders the real invoice number, client, status, and total', async () => {
    const api = {
      list: vi.fn().mockResolvedValue({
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
        total: 1,
      }),
      getById: vi.fn(),
    };

    const { findAllByText, findByText, queryByText } = renderWithAppearance(
      <InvoicingSurface api={api} />,
    );

    expect(await findByText('FAC-000001')).toBeOnTheScreen();
    expect(await findByText('Comercial Norte')).toBeOnTheScreen();
    expect(await findByText('PENDIENTE')).toHaveStyle({ color: '#000000' });
    expect(await findAllByText('$110.00')).toHaveLength(2);
    expect(queryByText('Nueva factura')).not.toBeOnTheScreen();
  });
});
