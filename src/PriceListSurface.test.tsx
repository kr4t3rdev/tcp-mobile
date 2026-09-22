import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { PriceListSurface } from './PriceListSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { ProductsApiClient } from './products-api';

function createMockApi(): ProductsApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    stock: vi.fn(),
  };
}

describe('PriceListSurface', () => {
  let mockApi: ProductsApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderSurface() {
    return renderWithAppearance(<PriceListSurface api={mockApi} />);
  }

  it('loads a product price catalog using the products API', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [{ id: 'p-1', nombre: 'Arroz', codigo: 'AR-01', precio: 125, costo: 90 }],
    });

    renderSurface();

    expect(await screen.findByText('Arroz')).toBeTruthy();
    expect(screen.getByText('Código: AR-01')).toBeTruthy();
    expect(screen.getByText(/Venta:/)).toBeTruthy();
    expect(screen.getByText(/Costo:/)).toBeTruthy();
    expect(mockApi.list).toHaveBeenCalledTimes(1);
  });

  it('filters products by name or code', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { id: 'p-1', nombre: 'Arroz', codigo: 'AR-01', precio: 125 },
        { id: 'p-2', nombre: 'Frijol', codigo: 'FR-02', precio: 220 },
      ],
    });

    renderSurface();
    await screen.findByText('Arroz');

    fireEvent.changeText(screen.getByLabelText('Buscar producto'), 'FR-02');

    expect(screen.queryByText('Arroz')).toBeNull();
    expect(screen.getByText('Frijol')).toBeTruthy();
  });

  it('shows an empty state when the catalog has no products', async () => {
    renderSurface();

    expect(await screen.findByText('No hay productos con precios para mostrar.')).toBeTruthy();
  });

  it('shows an error state and retries loading', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ items: [{ id: 'p-1', nombre: 'Recuperado', precio: 50 }] });

    renderSurface();

    fireEvent.press(await screen.findByText('Reintentar'));

    expect(await screen.findByText('Recuperado')).toBeTruthy();
    expect(mockApi.list).toHaveBeenCalledTimes(2);
  });

  it('shows loading state while the catalog is requested', () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}));

    renderSurface();

    expect(screen.getByText('Cargando…')).toBeTruthy();
  });
});
