import { describe, expect, it, vi } from 'vitest';
import { renderWithAppearance } from '../test/helpers/render';
import { OffersSurface } from './OffersSurface';

describe('OffersSurface', () => {
  it('renders the real offer number, client, status, and total', async () => {
    const api = {
      list: vi.fn().mockResolvedValue({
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
        total: 1,
      }),
      getById: vi.fn(),
    };

    const { findByText, queryByText } = renderWithAppearance(<OffersSurface api={api} />);

    expect(await findByText('OF-000001')).toBeOnTheScreen();
    expect(await findByText('Comercial Norte')).toBeOnTheScreen();
    expect(await findByText('PENDIENTE')).toHaveStyle({ color: '#000000' });
    expect(await findByText('$110.00')).toBeOnTheScreen();
    expect(queryByText('Nueva oferta')).not.toBeOnTheScreen();
  });
});
