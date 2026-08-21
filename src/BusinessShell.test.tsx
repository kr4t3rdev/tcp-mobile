import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react-native';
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

  it('shows the tab bar with the seven business sections', async () => {
    const { getAllByRole } = renderShell();

    const tabs = getAllByRole('tab');
    expect(tabs).toHaveLength(7);
  });

  it('marks the Productos tab as selected by default', () => {
    const { getAllByRole } = renderShell();

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Productos');
  });

  it('switches selection to Proveedores when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Proveedores' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Proveedores');
  });

  it('switches selection to Almacenes when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Almacenes' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Almacenes');
  });

  it('switches selection to Listado de Precio when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Listado de Precio' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Listado de Precio');
  });

  it('switches selection to Puntos de Venta when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Puntos de Venta' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Puntos de Venta');
  });

  it('switches selection to Categorias when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Categorias' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Categorias');
  });

  it('returns to Productos with the back gesture from Proveedores', async () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Proveedores' }));

    const consumed = __testControls.backHandlers[0]();
    expect(consumed).toBe(true);

    await waitFor(() => {
      const selectedTabs = getAllByRole('tab').filter(
        (tab) => tab.props.accessibilityState?.selected === true,
      );
      expect(selectedTabs[0].props.accessibilityLabel).toBe('Productos');
    });
  });

  it('leaves the back gesture to the operating system on Productos', () => {
    renderShell();

    const consumed = __testControls.backHandlers[0]();
    expect(consumed).toBe(false);
  });
});
