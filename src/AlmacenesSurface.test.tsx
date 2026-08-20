import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { AlmacenesSurface } from './AlmacenesSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { WarehousesApiClient } from './warehouses-api';

function createMockApi(): WarehousesApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('AlmacenesSurface', () => {
  let mockApi: WarehousesApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderSurface() {
    return renderWithAppearance(<AlmacenesSurface api={mockApi} />);
  }

  it('shows the screen title', () => {
    renderSurface();
    expect(screen.getByText('Almacenes')).toBeTruthy();
  });

  it('shows loading state initially', () => {
    renderSurface();
    expect(screen.getByText('Cargando…')).toBeTruthy();
  });

  it('shows empty state when no warehouses exist', async () => {
    renderSurface();
    expect(await screen.findByText('No hay almacenes para mostrar.')).toBeTruthy();
  });

  it('displays warehouse list after loading', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { almacenId: 'a-1', nombre: 'Almacen Central' },
        { almacenId: 'a-2', nombre: 'Almacen Secundario' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Almacen Central')).toBeTruthy();
    expect(screen.getByText('Almacen Secundario')).toBeTruthy();
  });

  it('shows metrics cards with warehouse counts', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { almacenId: 'a-1', nombre: 'A' },
        { almacenId: 'a-2', nombre: 'B' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Total')).toBeTruthy();
  });

  it('shows error state and allows retry', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [{ almacenId: 'a-1', nombre: 'Recovered' }] });

    renderSurface();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
    fireEvent.press(screen.getByText('Reintentar'));
    expect(await screen.findByText('Recovered')).toBeTruthy();
  });

  it('calls onNew when new warehouse button pressed', async () => {
    const onNew = vi.fn();
    renderWithAppearance(<AlmacenesSurface api={mockApi} onNew={onNew} />);

    expect(await screen.findByText('Nuevo almacen')).toBeTruthy();
    fireEvent.press(screen.getByText('Nuevo almacen'));
    expect(onNew).toHaveBeenCalledOnce();
  });
});
