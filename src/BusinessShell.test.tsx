import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react-native';
import { __testControls } from '../test/mocks/react-native';
import { renderWithAppearance } from '../test/helpers/render';
import type { AuthenticatedUser } from '../sdks/mobile-v1/typescript/src/models';
import type { BusinessApi } from './business-api';
import type { SalesApiClient } from './sales-api';
import type { ProductsApiClient } from './products-api';
import type { ClientsApiClient } from './clients-api';
import type { ProvidersApiClient } from './providers-api';
import type { WarehousesApiClient } from './warehouses-api';
import { BusinessShell } from './BusinessShell';
import { useBusinessSurface } from './use-business-surface';

vi.mock('./use-business-surface', () => ({
  useBusinessSurface: vi.fn(),
}));

const mockedUseBusinessSurface = vi.mocked(useBusinessSurface);

const user: AuthenticatedUser = {
  userId: 'u-1',
  name: 'Ana Torres',
  email: 'ana@empresa.com',
  role: 'owner',
  tenantId: 't-1',
};

const businessApi = {
  dashboard: vi.fn(),
  products: vi.fn(),
  stock: vi.fn(),
} as unknown as BusinessApi;

const salesApi: SalesApiClient = {
  list: vi.fn().mockResolvedValue({ items: [] }),
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  cancel: vi.fn(),
};

const productsApi: ProductsApiClient = {
  list: vi.fn().mockResolvedValue({ items: [] }),
  getById: vi.fn(),
  stock: vi.fn().mockResolvedValue({ items: [] }),
};

const clientsApi: ClientsApiClient = {
  list: vi.fn().mockResolvedValue({ items: [] }),
  getById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
};

const providersApi: ProvidersApiClient = {
  list: vi.fn().mockResolvedValue({ items: [] }),
  getById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
};

const warehousesApi: WarehousesApiClient = {
  list: vi.fn().mockResolvedValue({ items: [] }),
  getById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
};

function renderShell() {
  return renderWithAppearance(
    <BusinessShell
      businessApi={businessApi}
      salesApi={salesApi}
      productsApi={productsApi}
      clientsApi={clientsApi}
      providersApi={providersApi}
      warehousesApi={warehousesApi}
      user={user}
      onLogout={vi.fn()}
    />,
  );
}

describe('BusinessShell', () => {
  beforeEach(() => {
    mockedUseBusinessSurface.mockReturnValue({
      data: { dashboard: null, products: null, stock: null },
      errors: { dashboard: null, products: null, stock: null },
      loading: false,
      retry: vi.fn(),
    } as ReturnType<typeof useBusinessSurface>);
  });

  it('shows the Resumen surface by default', async () => {
    const { findByText } = renderShell();

    expect(await findByText('Indicadores')).toBeOnTheScreen();
  });

  it('shows the tab bar with the eight business sections', async () => {
    const { getAllByRole } = renderShell();

    expect(getAllByRole('tab')).toHaveLength(8);
  });

  it('switches to the Ventas surface from its tab', async () => {
    const { getByRole, findByText } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Ventas' }));

    expect(await findByText('No hay ventas para mostrar.')).toBeOnTheScreen();
  });

  it('switches to the Contabilidad surface from its tab', async () => {
    const { getByRole, findByText } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Contabilidad' }));

    expect(await findByText('Bancos')).toBeOnTheScreen();
  });

  it('switches to the Perfil surface from its tab', async () => {
    const { getByRole, findByText } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Perfil' }));

    expect(await findByText('Ana Torres')).toBeOnTheScreen();
  });

  it('returns to Resumen with the back gesture from Ventas', async () => {
    const { getByRole, findByText } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Ventas' }));
    await findByText('No hay ventas para mostrar.');

    const consumed = __testControls.backHandlers[0]();
    expect(consumed).toBe(true);
    expect(await findByText('Indicadores')).toBeOnTheScreen();
  });

  it('leaves the back gesture to the operating system on Resumen', () => {
    renderShell();

    const consumed = __testControls.backHandlers[0]();
    expect(consumed).toBe(false);
  });
});
