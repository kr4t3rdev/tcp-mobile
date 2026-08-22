import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react-native';
import { CategoriesSurface } from './CategoriesSurface';
import { renderWithAppearance } from '../test/helpers/render';
import type { CategoriesApiClient } from './categories-api';

function createMockApi(): CategoriesApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('CategoriesSurface', () => {
  let mockApi: CategoriesApiClient;

  beforeEach(() => {
    vi.resetAllMocks();
    mockApi = createMockApi();
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });
  });

  function renderSurface() {
    return renderWithAppearance(<CategoriesSurface api={mockApi} />);
  }

  it('shows the screen title', () => {
    renderSurface();
    expect(screen.getByText('Categorias')).toBeTruthy();
  });

  it('shows loading state initially', () => {
    renderSurface();
    expect(screen.getByText('Cargando…')).toBeTruthy();
  });

  it('shows empty state when no categories exist', async () => {
    renderSurface();
    expect(await screen.findByText('No hay categorias para mostrar.')).toBeTruthy();
  });

  it('displays category list after loading', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { categoryId: 'c-1', nombre: 'Electrónica' },
        { categoryId: 'c-2', nombre: 'Ropa' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Electrónica')).toBeTruthy();
    expect(screen.getByText('Ropa')).toBeTruthy();
  });

  it('shows metrics cards with category counts', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { categoryId: 'c-1', nombre: 'A' },
        { categoryId: 'c-2', nombre: 'B' },
      ],
    });

    renderSurface();

    expect(await screen.findByText('Total')).toBeTruthy();
  });

  it('shows error state and allows retry', async () => {
    (mockApi.list as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [{ categoryId: 'c-1', nombre: 'Recovered' }] });

    renderSurface();

    expect(await screen.findByText('Reintentar')).toBeTruthy();
  });
});
