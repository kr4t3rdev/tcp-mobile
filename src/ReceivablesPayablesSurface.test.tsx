import { describe, expect, it, vi } from 'vitest';
import { waitFor } from '@testing-library/react-native';
import type { ReceivablesPayablesApiClient } from './receivables-payables-api';
import { renderWithAppearance } from '../test/helpers/render';
import { ReceivablesPayablesSurface } from './ReceivablesPayablesSurface';

function createApi(): ReceivablesPayablesApiClient {
  return {
    listAccountsPayable: vi.fn(),
    listAccountsReceivable: vi.fn(),
    getAccountsReceivableMetrics: vi.fn(),
  };
}

const page = { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };

describe('ReceivablesPayablesSurface', () => {
  it('loads receivables, payables, and existing metrics', async () => {
    const api = createApi();
    vi.mocked(api.listAccountsReceivable).mockResolvedValue({
      ...page,
      items: [{ id: 'receivable-1', montoDeuda: 1000, montoPagado: 400, estado: 'pendiente' }],
    });
    vi.mocked(api.listAccountsPayable).mockResolvedValue({ ...page, items: [{ cuentaPorPagarId: 'payable-1' }] , metricas: { totalRegistros: 1 } });
    vi.mocked(api.getAccountsReceivableMetrics).mockResolvedValue({ total: 1500, pendiente: 1100, pagado: 400, vencido: 0 });

    const { getByText } = renderWithAppearance(<ReceivablesPayablesSurface api={api} />);

    await waitFor(() => expect(getByText('Cuentas por cobrar: 1')).toBeOnTheScreen());
    expect(getByText('Cuentas por pagar: 1')).toBeOnTheScreen();
    expect(getByText('Pendiente: 1100')).toBeOnTheScreen();
  });

  it('shows an empty state when both lists are empty', async () => {
    const api = createApi();
    vi.mocked(api.listAccountsReceivable).mockResolvedValue({ ...page });
    vi.mocked(api.listAccountsPayable).mockResolvedValue({ ...page, metricas: {} });
    vi.mocked(api.getAccountsReceivableMetrics).mockResolvedValue({});

    const { getByText } = renderWithAppearance(<ReceivablesPayablesSurface api={api} />);

    await waitFor(() => expect(getByText('No hay cuentas por cobrar o pagar para mostrar.')).toBeOnTheScreen());
  });
});
