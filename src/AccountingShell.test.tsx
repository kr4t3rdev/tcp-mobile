import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react-native';
import { renderWithAppearance } from '../test/helpers/render';
import { AccountingShell } from './AccountingShell';
import type { AccountingLogsApiClient } from './accounting-logs-api';
import type { CapitalApiClient } from './capital-api';
import type { ExchangeApiClient } from './exchange-api';
import type { PaymentTypesApiClient } from './payment-types-api';
import type { AccountingReportsApiClient } from './accounting-reports-api';

const exchangeApi: ExchangeApiClient = {
  listCurrencies: vi.fn().mockResolvedValue({ items: [{ codigo: 'USD' }] }),
  listRates: vi.fn().mockResolvedValue({ items: [{ monedaOrigen: 'USD', monedaDestino: 'EUR' }] }),
};

const paymentTypesApi = {
  listPaymentTypes: vi.fn().mockResolvedValue({ items: [{ id: 'cash' }] }),
} as unknown as PaymentTypesApiClient;

const capitalApi = {
  listCapitalInjections: vi.fn().mockResolvedValue({ items: [{ id: 'capital-1' }] }),
} as unknown as CapitalApiClient;

const logsApi: AccountingLogsApiClient = {
  listLogs: vi.fn().mockResolvedValue({
    items: [{ id: 'log-1' }],
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  }),
};

const reportsApi: AccountingReportsApiClient = {
  summary: vi.fn().mockResolvedValue({ totales: { total: 1200 } }),
  movements: vi.fn().mockResolvedValue({ items: [], count: 0 }),
  exchange: vi.fn(),
  overdueInvoices: vi.fn(),
  exchangeImpact: vi.fn(),
  transfers: vi.fn(),
};

describe('AccountingShell', () => {
  it('opens Configuración with the existing accounting reads', async () => {
    const { getByRole, findByText } = renderWithAppearance(
      <AccountingShell
        onSelectModule={vi.fn()}
        exchangeApi={exchangeApi}
        paymentTypesApi={paymentTypesApi}
        capitalApi={capitalApi}
        logsApi={logsApi}
      />,
    );

    fireEvent.press(getByRole('button', { name: 'Configuración' }));

    expect(await findByText('Configuración contable')).toBeOnTheScreen();
    expect(await findByText('Monedas: 1')).toBeOnTheScreen();
  });

  it('opens Reportes when the reports API is available and preserves the module callback', async () => {
    const onSelectModule = vi.fn();
    const { getByRole, findByText } = renderWithAppearance(
      <AccountingShell onSelectModule={onSelectModule} reportsApi={reportsApi} />,
    );

    fireEvent.press(getByRole('button', { name: 'Reportes' }));

    expect(onSelectModule).toHaveBeenCalledWith('reports');
    expect(await findByText('Reportes contables')).toBeOnTheScreen();

    fireEvent.press(getByRole('button', { name: 'Volver' }));

    expect(await findByText('Contabilidad')).toBeOnTheScreen();
  });

  it('keeps the accounting module list when Reportes has no API', () => {
    const onSelectModule = vi.fn();
    const { getByRole, getByText, queryByText } = renderWithAppearance(
      <AccountingShell onSelectModule={onSelectModule} />,
    );

    fireEvent.press(getByRole('button', { name: 'Reportes' }));

    expect(onSelectModule).toHaveBeenCalledWith('reports');
    expect(getByText('Contabilidad')).toBeOnTheScreen();
    expect(queryByText('Reportes contables')).not.toBeOnTheScreen();
  });
});
