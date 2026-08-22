import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { ClientesSurface } from './ClientesSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { ClientsApiClient } from './clients-api';

function createMockApi(): ClientsApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('ClientesSurface', () => {
  let mockApi: ClientsApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderSurface() {
    return renderWithAppearance(<ClientesSurface api={mockApi} />);
  }

  it('shows the screen title', () => {
    renderSurface();
    expect(screen.getByText('Clientes')).toBeTruthy();
  });

  it('shows loading state initially', () => {
    renderSurface();
    expect(screen.getByText('Cargando…')).toBeTruthy();
  });

  it('shows empty state when no clients exist', async () => {
    renderSurface();
    expect(await screen.findByText('No hay clientes para mostrar.')).toBeTruthy();
  });

  it('displays client list after loading', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { clienteId: 'c-1', nombre: 'Cliente A', telefono: '123' },
        { clienteId: 'c-2', nombre: 'Cliente B', direccion: 'Calle 1' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Cliente A')).toBeTruthy();
    expect(screen.getByText('Cliente B')).toBeTruthy();
  });

  it('shows metrics cards with client counts', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { clienteId: 'c-1', nombre: 'A', telefono: '123', direccion: 'Dir 1' },
        { clienteId: 'c-2', nombre: 'B' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Total')).toBeTruthy();
    expect(screen.getByText('Con telefono')).toBeTruthy();
    expect(screen.getByText('Con direccion')).toBeTruthy();
  });

  it('shows error state and allows retry', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [{ clienteId: 'c-1', nombre: 'Recovered' }] });

    renderSurface();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
    fireEvent.press(screen.getByText('Reintentar'));
    expect(await screen.findByText('Recovered')).toBeTruthy();
  });

  it('calls onNew when new client button pressed', async () => {
    const onNew = vi.fn();
    renderWithAppearance(<ClientesSurface api={mockApi} onNew={onNew} />);

    expect(await screen.findByText('Nuevo cliente')).toBeTruthy();
    expect(await screen.findByText('Actualizar')).toBeTruthy();
    fireEvent.press(screen.getByText('Nuevo cliente'));
    expect(onNew).toHaveBeenCalledOnce();
  });
});
