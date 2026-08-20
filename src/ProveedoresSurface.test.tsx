import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { ProveedoresSurface } from './ProveedoresSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { ProvidersApiClient } from './providers-api';

function createMockApi(): ProvidersApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('ProveedoresSurface', () => {
  let mockApi: ProvidersApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderSurface() {
    return renderWithAppearance(<ProveedoresSurface api={mockApi} />);
  }

  it('shows the screen title', () => {
    renderSurface();
    expect(screen.getByText('Proveedores')).toBeTruthy();
  });

  it('shows loading state initially', () => {
    renderSurface();
    expect(screen.getByText('Cargando…')).toBeTruthy();
  });

  it('shows empty state when no providers exist', async () => {
    renderSurface();
    expect(await screen.findByText('No hay proveedores para mostrar.')).toBeTruthy();
  });

  it('displays provider list after loading', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { vendorId: 'v-1', nombre: 'Proveedor A', telefono: '123' },
        { vendorId: 'v-2', nombre: 'Proveedor B', direccion: 'Calle 1' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Proveedor A')).toBeTruthy();
    expect(screen.getByText('Proveedor B')).toBeTruthy();
  });

  it('shows metrics cards with provider counts', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { vendorId: 'v-1', nombre: 'A', contacto: 'Juan', contrato: 'C-001' },
        { vendorId: 'v-2', nombre: 'B' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Total')).toBeTruthy();
    expect(screen.getByText('Con contacto')).toBeTruthy();
    expect(screen.getByText('Con contrato')).toBeTruthy();
  });

  it('shows error state and allows retry', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [{ vendorId: 'v-1', nombre: 'Recovered' }] });

    renderSurface();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
    fireEvent.press(screen.getByText('Reintentar'));
    expect(await screen.findByText('Recovered')).toBeTruthy();
  });

  it('calls onNew when new provider button pressed', async () => {
    const onNew = vi.fn();
    renderWithAppearance(<ProveedoresSurface api={mockApi} onNew={onNew} />);

    expect(await screen.findByText('Nuevo proveedor')).toBeTruthy();
    fireEvent.press(screen.getByText('Nuevo proveedor'));
    expect(onNew).toHaveBeenCalledOnce();
  });
});
