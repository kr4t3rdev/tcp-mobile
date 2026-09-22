import { describe, expect, it, vi } from 'vitest';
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
import type { CategoriesApiClient } from './categories-api';
import type { UnitsApiClient } from './units-api';
import type { TransfersApiClient } from './transfers-api';
import type { MermasApiClient } from './mermas-api';
import type { ComprasApiClient } from './purchases-api';
import type { FacturasApiClient } from './invoicing-api';
import type { OfertasApiClient } from './offers-api';
import type { ServiciosApiClient } from './services-api';
import type { ContratosApiClient } from './contracts-api';
import type { EmpleadosApiClient } from './employees-api';
import type { AsistenciaApiClient } from './attendance-api';
import type { VacacionesApiClient } from './vacations-api';
import type { NominaApiClient } from './payroll-api';
import type { GastosApiClient } from './expenses-api';
import type { ConceptosGastoApiClient } from './expense-concepts-api';
import type { ProduccionApiClient } from './production-api';
import type { PlanesApiClient } from './plans-api';
import type { DashboardApiClient } from './dashboard-api';
import type { PosApiClient } from './pos-api';
import type { ReparacionesApiClient } from './reparaciones-api';
import type { MiEmpresaApiClient } from './company-api';
import type { UsuariosApiClient } from './users-api';
import type { ReferidosApiClient } from './referrals-api';
import type { LicenciasApiClient } from './licenses-api';
import type { AccountingClients } from './accounting-clients';
import { BusinessShell } from './BusinessShell';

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

const categoriesApi: CategoriesApiClient = {
  list: vi.fn().mockResolvedValue({ items: [] }),
  getById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
};

const unitsApi: UnitsApiClient = {
  list: vi.fn().mockResolvedValue({ items: [] }),
  getById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
};

const sharedStub = {
  list: vi.fn().mockResolvedValue({ items: [] }),
  getById: vi.fn(),
  get: vi.fn().mockResolvedValue({}),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  getStats: vi.fn().mockResolvedValue({ total: 0 }),
};

function stub<T>(): T {
  return sharedStub as unknown as T;
}

const accountingClients: AccountingClients = {
  banking: stub<AccountingClients['banking']>(),
  reconciliation: stub<AccountingClients['reconciliation']>(),
  receivablesPayables: stub<AccountingClients['receivablesPayables']>(),
  cashFinancing: stub<AccountingClients['cashFinancing']>(),
  reports: stub<AccountingClients['reports']>(),
  advances: stub<AccountingClients['advances']>(),
  capital: stub<AccountingClients['capital']>(),
  exchange: stub<AccountingClients['exchange']>(),
  paymentTypes: stub<AccountingClients['paymentTypes']>(),
  logs: stub<AccountingClients['logs']>(),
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
      categoriesApi={categoriesApi}
      unitsApi={unitsApi}
      transfersApi={stub<TransfersApiClient>()}
      mermasApi={stub<MermasApiClient>()}
      comprasApi={stub<ComprasApiClient>()}
      facturasApi={stub<FacturasApiClient>()}
      ofertasApi={stub<OfertasApiClient>()}
      serviciosApi={stub<ServiciosApiClient>()}
      contratosApi={stub<ContratosApiClient>()}
      empleadosApi={stub<EmpleadosApiClient>()}
      asistenciaApi={stub<AsistenciaApiClient>()}
      vacacionesApi={stub<VacacionesApiClient>()}
      nominaApi={stub<NominaApiClient>()}
      gastosApi={stub<GastosApiClient>()}
      conceptosGastoApi={stub<ConceptosGastoApiClient>()}
      produccionApi={stub<ProduccionApiClient>()}
      accountingClients={accountingClients}
      companyApi={stub<MiEmpresaApiClient>()}
      usersApi={stub<UsuariosApiClient>()}
      referralsApi={stub<ReferidosApiClient>()}
      licensesApi={stub<LicenciasApiClient>()}
      plansApi={stub<PlanesApiClient>()}
      dashboardApi={stub<DashboardApiClient>()}
      posApi={stub<PosApiClient>()}
      reparacionesApi={stub<ReparacionesApiClient>()}
      user={user}
      onLogout={vi.fn()}
    />,
  );
}

describe('BusinessShell', () => {
  it('shows the tab bar with the five business sections', async () => {
    const { getAllByRole } = renderShell();

    const tabs = getAllByRole('tab');
    expect(tabs).toHaveLength(5);
  });

  it('marks the Dashboard tab as selected by default', () => {
    const { getAllByRole } = renderShell();

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Dashboard');
  });

  it('switches selection to Gestión when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Gestión' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Gestión');
  });

  it('switches selection to Acciones when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Acciones' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Acciones');
  });

  it('switches selection to Contabilidad when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Contabilidad' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Contabilidad');
  });

  it('shows the six accounting modules when Contabilidad is selected', () => {
    const { getByRole, getByText } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Contabilidad' }));

    expect(getByText('Bancos')).toBeOnTheScreen();
    expect(getByText('Reconciliaciones')).toBeOnTheScreen();
    expect(getByText('Cuentas por cobrar y pagar')).toBeOnTheScreen();
    expect(getByText('Préstamos y deudas')).toBeOnTheScreen();
    expect(getByText('Anticipos')).toBeOnTheScreen();
    expect(getByText('Configuración')).toBeOnTheScreen();
  });

  it('switches selection to Config when its tab is pressed', () => {
    const { getAllByRole, getByRole } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Config' }));

    const selectedTabs = getAllByRole('tab').filter(
      (tab) => tab.props.accessibilityState?.selected === true,
    );
    expect(selectedTabs).toHaveLength(1);
    expect(selectedTabs[0].props.accessibilityLabel).toBe('Config');
  });

  it('shows management sub-modules when Gestión is selected', () => {
    const { getByText } = renderShell();

    fireEvent.press(getByText('Gestión'));

    expect(getByText('Productos')).toBeOnTheScreen();
    expect(getByText('Categorías')).toBeOnTheScreen();
    expect(getByText('Unidades')).toBeOnTheScreen();
    expect(getByText('Almacenes')).toBeOnTheScreen();
    expect(getByText('Puntos de Venta')).toBeOnTheScreen();
    expect(getByText('Listas de Precios')).toBeOnTheScreen();
    expect(getByText('Proveedores')).toBeOnTheScreen();
    expect(getByText('Stock Masivo')).toBeOnTheScreen();
  });

  it('opens the read-only price catalog from Gestión', async () => {
    const { getByText } = renderShell();

    fireEvent.press(getByText('Gestión'));
    fireEvent.press(getByText('Listas de Precios'));

    expect(await waitFor(() => getByText('Listado de Precios'))).toBeOnTheScreen();
    expect(productsApi.list).toHaveBeenCalled();
  });

  it('shows action sub-modules when Acciones is selected', () => {
    const { getByRole, getByText } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Acciones' }));

    expect(getByText('Clientes')).toBeOnTheScreen();
    expect(getByText('Transferencias')).toBeOnTheScreen();
    expect(getByText('Mermas')).toBeOnTheScreen();
    expect(getByText('Compras de Productos')).toBeOnTheScreen();
    expect(getByText('Facturación')).toBeOnTheScreen();
    expect(getByText('Ofertas')).toBeOnTheScreen();
    expect(getByText('Servicios')).toBeOnTheScreen();
    expect(getByText('Contratos')).toBeOnTheScreen();
  });

  it('shows configuration sub-modules with Perfil and without Contratos', () => {
    const { getByRole, getByText, queryByText } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Config' }));

    expect(getByText('Mi Empresa')).toBeOnTheScreen();
    expect(getByText('Usuarios')).toBeOnTheScreen();
    expect(getByText('Referidos')).toBeOnTheScreen();
    expect(getByText('Perfil')).toBeOnTheScreen();
    expect(getByText('Licencias')).toBeOnTheScreen();
    expect(getByText('Planes')).toBeOnTheScreen();
    expect(queryByText('Contratos')).not.toBeOnTheScreen();
  });

  it('returns to Dashboard with the back gesture from a sub-screen', async () => {
    const { getAllByRole, getByRole, getByText } = renderShell();

    fireEvent.press(getByRole('tab', { name: 'Gestión' }));
    fireEvent.press(getByText('Proveedores'));

    const consumed = __testControls.backHandlers[0]();
    expect(consumed).toBe(true);

    await waitFor(() => {
      const selectedTabs = getAllByRole('tab').filter(
        (tab) => tab.props.accessibilityState?.selected === true,
      );
      expect(selectedTabs[0].props.accessibilityLabel).toBe('Gestión');
    });
  });

  it('leaves the back gesture to the operating system on Dashboard', () => {
    renderShell();

    const consumed = __testControls.backHandlers[0]();
    expect(consumed).toBe(false);
  });
});
