import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { BulkStockSurface } from './BulkStockSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { ProductsApiClient } from './products-api';

function createMockApi(): ProductsApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    stock: vi.fn(),
  };
}

describe('BulkStockSurface', () => {
  let mockApi: ProductsApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderBulk() {
    return renderWithAppearance(<BulkStockSurface api={mockApi} />);
  }

  it('shows the screen title', () => {
    renderBulk();
    expect(screen.getByText('Consulta de Stock')).toBeTruthy();
  });

  it('shows location selector section', () => {
    renderBulk();
    expect(screen.getByText('Ubicacion')).toBeTruthy();
  });

  it('loads stock after selecting location type', async () => {
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { id: 'p-1', nombre: 'Arroz', stock: 20 },
        { id: 'p-2', nombre: 'Frijol', stock: 5 },
      ],
    });

    renderBulk();

    expect(await screen.findByText('Arroz')).toBeTruthy();
    expect(screen.getByText('Frijol')).toBeTruthy();
  });

  it('shows metrics with total products', async () => {
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { id: 'p-1', nombre: 'A', stock: 10 },
        { id: 'p-2', nombre: 'B', stock: 0 },
      ],
    });

    renderBulk();

    expect(await screen.findByText('Total productos')).toBeTruthy();
    expect(screen.getByText('Con stock')).toBeTruthy();
    expect(screen.getByText('Sin stock')).toBeTruthy();
  });

  it('shows empty state when no stock data', async () => {
    renderBulk();

    expect(await screen.findByText('No hay productos en esta ubicacion.')).toBeTruthy();
  });

  it('shows error state and allows retry', async () => {
    (mockApi.stock as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [{ id: 'p-1', nombre: 'Recovered', stock: 1 }] });

    renderBulk();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
    fireEvent.press(screen.getByText('Reintentar'));
    expect(await screen.findByText('Recovered')).toBeTruthy();
  });
});
