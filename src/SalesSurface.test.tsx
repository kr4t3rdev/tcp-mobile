import { describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderWithAppearance } from '../test/helpers/render';
import { SalesSurface } from './SalesSurface';
import type { SalesApiClient } from './sales-api';
import type { Sale } from '../sdks/mobile-v1/typescript/src';

function createClient(overrides: Partial<SalesApiClient> = {}): SalesApiClient {
  return {
    list: vi.fn().mockResolvedValue({ items: [] }),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn(),
    ...overrides,
  };
}

const sampleSale: Sale = {
  ventaId: 'V-100',
  puntoDeVentaId: 'POS-1',
  total: 250,
  descuento: 0,
  observaciones: 'Venta de prueba',
};

describe('SalesSurface', () => {
  it('renders the large title Ventas', async () => {
    const { findByText } = renderWithAppearance(<SalesSurface api={createClient()} />);

    expect(await findByText('Ventas')).toBeOnTheScreen();
  });

  it('lists the sales returned by the adapter', async () => {
    const { findByText } = renderWithAppearance(
      <SalesSurface api={createClient({ list: vi.fn().mockResolvedValue({ items: [sampleSale] }) })} />,
    );

    expect(await findByText('V-100')).toBeOnTheScreen();
    expect(await findByText('Total: 250')).toBeOnTheScreen();
  });

  it('creates a sale from the form and refreshes the list', async () => {
    const list = vi.fn().mockResolvedValue({ items: [] });
    const create = vi.fn().mockResolvedValue({});
    const { getByLabelText, getByRole } = renderWithAppearance(
      <SalesSurface api={createClient({ list, create })} />,
    );

    fireEvent.changeText(getByLabelText('Punto de venta'), 'POS-1');
    fireEvent.changeText(getByLabelText('Producto'), 'P-1');
    fireEvent.changeText(getByLabelText('Cantidad'), '2');
    fireEvent.changeText(getByLabelText('Precio unitario'), '10');
    fireEvent.press(getByRole('button', { name: 'Crear venta' }));

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('shows a validation error when the form is incomplete', async () => {
    const { getByRole, findByText } = renderWithAppearance(<SalesSurface api={createClient()} />);

    fireEvent.press(getByRole('button', { name: 'Crear venta' }));

    expect(await findByText(/Completa/)).toBeOnTheScreen();
  });

  it('shows an empty state when there are no sales', async () => {
    const { findByText } = renderWithAppearance(<SalesSurface api={createClient()} />);

    expect(await findByText('No hay ventas para mostrar.')).toBeOnTheScreen();
  });
});