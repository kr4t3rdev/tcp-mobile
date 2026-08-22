import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react-native';
import { UnitsSurface } from './UnitsSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { UnitsApiClient } from './units-api';

function createMockApi(): UnitsApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('UnitsSurface', () => {
  let mockApi: UnitsApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderSurface() {
    return renderWithAppearance(<UnitsSurface api={mockApi} />);
  }

  it('shows the screen title', () => {
    renderSurface();
    expect(screen.getByText('Unidades')).toBeTruthy();
  });

  it('shows loading state initially', () => {
    renderSurface();
    expect(screen.getByText('Cargando…')).toBeTruthy();
  });

  it('shows empty state when no units exist', async () => {
    renderSurface();
    expect(await screen.findByText('No hay unidades para mostrar.')).toBeTruthy();
  });

  it('displays unit list after loading', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { unitId: 'u-1', nombre: 'Pieza', abreviatura: 'pza' },
        { unitId: 'u-2', nombre: 'Kilogramo', abreviatura: 'kg' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Pieza')).toBeTruthy();
    expect(screen.getByText('(pza)')).toBeTruthy();
    expect(screen.getByText('Kilogramo')).toBeTruthy();
    expect(screen.getByText('(kg)')).toBeTruthy();
  });

  it('shows metrics cards with unit counts', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { unitId: 'u-1', nombre: 'A', abreviatura: 'a' },
        { unitId: 'u-2', nombre: 'B', abreviatura: 'b' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Total')).toBeTruthy();
  });

  it('shows error state and allows retry', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [{ unitId: 'u-1', nombre: 'Recovered', abreviatura: 'r' }] });

    renderSurface();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
  });
});
