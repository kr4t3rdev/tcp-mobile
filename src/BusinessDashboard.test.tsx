import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StyleSheet } from 'react-native';
import { setColorScheme } from '../test/helpers/color-scheme';
import { renderWithAppearance } from '../test/helpers/render';
import { BusinessDashboard } from './BusinessDashboard';
import { useBusinessSurface } from './use-business-surface';
import type { BusinessApi } from './business-api';

vi.mock('./use-business-surface', () => ({
  useBusinessSurface: vi.fn(),
}));

const mockedUseBusinessSurface = vi.mocked(useBusinessSurface);

const stubApi: BusinessApi = {
  dashboard: vi.fn(),
  products: vi.fn(),
  stock: vi.fn(),
};

function stubSurface(overrides: Record<string, unknown> = {}) {
  mockedUseBusinessSurface.mockReturnValue({
    data: {
      dashboard: { total: 100, pendiente: 20, pagado: 60, vencido: 5 },
      products: { items: [{ id: 'p-1', nombre: 'Laptop', codigo: 'LAP', precio: 1200 }] },
      stock: null,
    },
    errors: { dashboard: null, products: null, stock: null },
    loading: false,
    retry: vi.fn(),
    ...overrides,
  } as ReturnType<typeof useBusinessSurface>);
}

describe('BusinessDashboard', () => {
  beforeEach(() => {
    mockedUseBusinessSurface.mockReset();
    stubSurface();
  });

  it('renders the large title Resumen', () => {
    const { getByText } = renderWithAppearance(<BusinessDashboard api={stubApi} />);

    expect(getByText('Resumen')).toBeOnTheScreen();
  });

  it('shows the four operational indicators', () => {
    const { getByText } = renderWithAppearance(<BusinessDashboard api={stubApi} />);

    expect(getByText('100')).toBeOnTheScreen();
    expect(getByText('20')).toBeOnTheScreen();
    expect(getByText('60')).toBeOnTheScreen();
    expect(getByText('5')).toBeOnTheScreen();
    expect(getByText('Total')).toBeOnTheScreen();
    expect(getByText('Pendiente')).toBeOnTheScreen();
    expect(getByText('Pagado')).toBeOnTheScreen();
    expect(getByText('Vencido')).toBeOnTheScreen();
  });

  it('lists the products with their catalog data', () => {
    const { getByText } = renderWithAppearance(<BusinessDashboard api={stubApi} />);

    expect(getByText('Laptop')).toBeOnTheScreen();
    expect(getByText('Código: LAP')).toBeOnTheScreen();
  });

  it('asks for a location before showing stock', () => {
    const { getByText } = renderWithAppearance(<BusinessDashboard api={stubApi} />);

    expect(getByText(/Selecciona un tipo de ubicación/)).toBeOnTheScreen();
  });

  it('shows stock rows when stock data is available', () => {
    stubSurface({
      data: {
        dashboard: { total: 100, pendiente: 20, pagado: 60, vencido: 5 },
        products: { items: [] },
        stock: { items: [{ id: 's-1', nombre: 'Mouse', stock: 12 }] },
      },
    });

    const { getByText } = renderWithAppearance(<BusinessDashboard api={stubApi} />);

    expect(getByText('Mouse: 12')).toBeOnTheScreen();
  });

  it('applies the dark background when the device scheme is dark', () => {
    setColorScheme('dark');
    const { getByLabelText } = renderWithAppearance(<BusinessDashboard api={stubApi} />);

    expect(StyleSheet.flatten(getByLabelText('Panel principal').props.style).backgroundColor).toBe('#000000');
  });
});