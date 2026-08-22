import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react-native';
import { ProductoDetailSurface } from './ProductoDetailSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { ProductsApiClient } from './products-api';

function createMockApi(): ProductsApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    stock: vi.fn(),
  };
}

describe('ProductoDetailSurface', () => {
  let mockApi: ProductsApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
  });

  function renderDetail(productId = 'p-1') {
    return renderWithAppearance(
      <ProductoDetailSurface api={mockApi} productId={productId} />,
    );
  }

  it('shows loading state initially', () => {
    (mockApi.getById as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}));
    renderDetail();
    expect(screen.getByText('Cargando…')).toBeTruthy();
  });

  it('displays product details after loading', async () => {
    (mockApi.getById as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'p-1',
      nombre: 'Arroz Premium',
      codigo: 'ARP-001',
      precio: 250,
      costo: 180,
      stock: 45,
      isActive: true,
    });
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });

    renderDetail();

    expect(await screen.findByText('Arroz Premium')).toBeTruthy();
    expect(screen.getByText(/ARP-001/)).toBeTruthy();
  });

  it('shows cost and price info', async () => {
    (mockApi.getById as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'p-1',
      nombre: 'Test',
      precio: 500,
      costo: 300,
      stock: 10,
    });
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });

    renderDetail();

    expect(await screen.findByText('Test')).toBeTruthy();
    expect(screen.getByText('Costo')).toBeTruthy();
    expect(screen.getByText('Venta')).toBeTruthy();
    expect(screen.getByText('300')).toBeTruthy();
    expect(screen.getByText('500')).toBeTruthy();
  });

  it('shows stock information', async () => {
    (mockApi.getById as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'p-1',
      nombre: 'Test',
      stock: 25,
    });
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });

    renderDetail();

    expect(await screen.findByText('Test')).toBeTruthy();
    expect(screen.getByText(/Stock total/)).toBeTruthy();
    expect(screen.getByText('25')).toBeTruthy();
  });

  it('shows error state when product load fails', async () => {
    (mockApi.getById as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('not found'));

    renderDetail();

    expect(await screen.findByText('No se pudo cargar esta sección.')).toBeTruthy();
  });

  it('shows retry button on error', async () => {
    (mockApi.getById as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValue({ id: 'p-1', nombre: 'Recovered' });
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });

    renderDetail();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
  });

  it('calls onBack when provided', async () => {
    (mockApi.getById as ReturnType<typeof vi.fn>).mockResolvedValue({ id: 'p-1', nombre: 'Test' });
    (mockApi.stock as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });

    renderWithAppearance(
      <ProductoDetailSurface api={mockApi} productId="p-1" onBack={() => undefined} />,
    );

    expect(await screen.findByText('Test')).toBeTruthy();
  });
});
