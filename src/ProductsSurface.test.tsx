import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { ProductsSurface } from './ProductsSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { ProductsApiClient } from './products-api';

function createMockApi(): ProductsApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    stock: vi.fn(),
  };
}

describe('ProductsSurface', () => {
  let mockApi: ProductsApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderSurface() {
    return renderWithAppearance(<ProductsSurface api={mockApi} />);
  }

  it('shows the screen title', () => {
    renderSurface();
    expect(screen.getByText('Productos')).toBeTruthy();
  });

  it('shows loading state initially', () => {
    renderSurface();
    expect(screen.getByText('Cargando…')).toBeTruthy();
  });

  it('shows empty state when no products exist', async () => {
    renderSurface();
    expect(await screen.findByText('No hay productos para mostrar.')).toBeTruthy();
  });

  it('displays product list after loading', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { id: 'p-1', nombre: 'Arroz', precio: 100, costo: 80, stock: 25 },
        { id: 'p-2', nombre: 'Frijol', precio: 200, costo: 150, stock: 5 },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Arroz')).toBeTruthy();
    expect(screen.getByText('Frijol')).toBeTruthy();
  });

  it('shows metrics cards with product counts', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { id: 'p-1', nombre: 'A', stock: 20 },
        { id: 'p-2', nombre: 'B', stock: 3 },
        { id: 'p-3', nombre: 'C', stock: 0 },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Total')).toBeTruthy();
    expect(screen.getByText('Stock bajo')).toBeTruthy();
    expect(screen.getByText('Sin stock')).toBeTruthy();
  });

  it('shows error state and allows retry', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [{ id: 'p-1', nombre: 'Recovered' }] });

    renderSurface();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
    fireEvent.press(screen.getByText('Reintentar'));
    expect(await screen.findByText('Recovered')).toBeTruthy();
  });

  it('displays product price formatted', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [{ id: 'p-1', nombre: 'Test', precio: 1500 }],
    });

    renderSurface();

    expect(await screen.findByText('Test')).toBeTruthy();
    expect(screen.getByText(/Venta:/)).toBeTruthy();
  });
});
