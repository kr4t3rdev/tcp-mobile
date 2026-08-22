import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react-native';
import { TransfersSurface } from './TransfersSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { TransfersApiClient } from './transfers-api';

function createMockApi(): TransfersApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('TransfersSurface', () => {
  let mockApi: TransfersApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderSurface() {
    return renderWithAppearance(<TransfersSurface api={mockApi} />);
  }

  it('shows the screen title', () => {
    renderSurface();
    expect(screen.getByText('Transferencias')).toBeTruthy();
  });

  it('shows loading state initially', () => {
    renderSurface();
    expect(screen.getByText('Cargando…')).toBeTruthy();
  });

  it('shows empty state when no transfers exist', async () => {
    renderSurface();
    expect(await screen.findByText('No hay transferencias para mostrar.')).toBeTruthy();
  });

  it('displays transfer list after loading', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { transferenciaId: 't-1', numeroTransferencia: 'TR-001', estado: 'PENDIENTE', cantidad: 10, productoId: 'p-1', tipoTransferencia: 'almacen', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { transferenciaId: 't-2', numeroTransferencia: 'TR-002', estado: 'COMPLETADA', cantidad: 5, productoId: 'p-2', tipoTransferencia: 'almacen', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      ],
    });

    renderSurface();

    expect(await screen.findByText('TR-001')).toBeTruthy();
    expect(screen.getByText('TR-002')).toBeTruthy();
  });

  it('shows metrics cards with transfer counts', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { transferenciaId: 't-1', numeroTransferencia: 'TR-001', estado: 'PENDIENTE', cantidad: 10, productoId: 'p-1', tipoTransferencia: 'almacen', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { transferenciaId: 't-2', numeroTransferencia: 'TR-002', estado: 'EN_TRANSITO', cantidad: 5, productoId: 'p-2', tipoTransferencia: 'almacen', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Total')).toBeTruthy();
    expect(screen.getByText('Pendientes')).toBeTruthy();
    expect(screen.getByText('En tránsito')).toBeTruthy();
  });

  it('shows error state and allows retry', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [{ transferenciaId: 't-1', numeroTransferencia: 'TR-001', estado: 'PENDIENTE', cantidad: 10, productoId: 'p-1', tipoTransferencia: 'almacen', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }] });

    renderSurface();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
  });
});
