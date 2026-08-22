import { describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react-native';
import type { ReconciliationApiClient } from './reconciliation-api';
import { renderWithAppearance } from '../test/helpers/render';
import { ReconciliationSurface } from './ReconciliationSurface';

function createApi(): ReconciliationApiClient {
  return {
    listSales: vi.fn(),
    getSalesHistory: vi.fn(),
    listServices: vi.fn(),
    getServicesHistory: vi.fn(),
    listExpenses: vi.fn(),
    getExpensesHistory: vi.fn(),
    getStats: vi.fn(),
    reconcileSale: vi.fn(),
    reconcileService: vi.fn(),
    reconcileExpense: vi.fn(),
  };
}

const emptyPage = { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
const stats = {
  modules: {
    ventas: { pending: 0, completedToday: 0, totalToday: 0 },
    servicios: { pending: 0, completedToday: 0, totalToday: 0 },
    gastos: { pending: 0, completedToday: 0, totalToday: 0 },
  },
  stats: { totalPending: 0, completedToday: 0, reconciledAmount: 0, efficiency: 0 },
  recentActivity: [],
};

describe('ReconciliationSurface', () => {
  it('loads the three existing reconciliation streams and summary', async () => {
    const api = createApi();
    vi.mocked(api.listSales).mockResolvedValue({ ...emptyPage, items: [{ reconciliacionId: 'sale-1', monto: 100, moneda: 'USD' }] });
    vi.mocked(api.listServices).mockResolvedValue(emptyPage);
    vi.mocked(api.listExpenses).mockResolvedValue(emptyPage);
    vi.mocked(api.getStats).mockResolvedValue(stats);

    const { getByText } = renderWithAppearance(<ReconciliationSurface api={api} />);

    await waitFor(() => expect(getByText('Ventas reconciliadas: 1')).toBeOnTheScreen());
    expect(getByText('Servicios reconciliados: 0')).toBeOnTheScreen();
    expect(getByText('Gastos reconciliados: 0')).toBeOnTheScreen();
    expect(api.getStats).toHaveBeenCalledOnce();
  });

  it('shows empty state when there are no reconciliations', async () => {
    const api = createApi();
    vi.mocked(api.listSales).mockResolvedValue(emptyPage);
    vi.mocked(api.listServices).mockResolvedValue(emptyPage);
    vi.mocked(api.listExpenses).mockResolvedValue(emptyPage);
    vi.mocked(api.getStats).mockResolvedValue(stats);

    const { getByText } = renderWithAppearance(<ReconciliationSurface api={api} />);

    await waitFor(() => expect(getByText('No hay reconciliaciones para mostrar.')).toBeOnTheScreen());
  });

  it('retries after a load failure', async () => {
    const api = createApi();
    vi.mocked(api.listSales).mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(emptyPage);
    vi.mocked(api.listServices).mockResolvedValue(emptyPage);
    vi.mocked(api.listExpenses).mockResolvedValue(emptyPage);
    vi.mocked(api.getStats).mockResolvedValue(stats);

    const { getByRole, getByText } = renderWithAppearance(<ReconciliationSurface api={api} />);

    await waitFor(() => expect(getByText('No se pudo cargar esta sección.')).toBeOnTheScreen());
    fireEvent.press(getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(getByText('No hay reconciliaciones para mostrar.')).toBeOnTheScreen());
  });
});
