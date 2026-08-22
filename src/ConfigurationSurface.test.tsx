import { describe, expect, it, vi } from 'vitest';
import { waitFor } from '@testing-library/react-native';
import type { CapitalApiClient } from './capital-api';
import type { ExchangeApiClient } from './exchange-api';
import type { AccountingLogsApiClient } from './accounting-logs-api';
import type { PaymentTypesApiClient } from './payment-types-api';
import { renderWithAppearance } from '../test/helpers/render';
import { ConfigurationSurface } from './ConfigurationSurface';

function createProps() {
  return {
    exchange: {
      listCurrencies: vi.fn().mockResolvedValue({ items: [{ codigo: 'USD' }] }),
      listRates: vi.fn().mockResolvedValue({ items: [{ monedaOrigen: 'USD', monedaDestino: 'EUR' }] }),
    } satisfies ExchangeApiClient,
    paymentTypes: {
      listPaymentTypes: vi.fn().mockResolvedValue({ items: [{ id: 'cash' }] }),
      listAvailableAccounts: vi.fn(),
      getPaymentType: vi.fn(),
      updatePaymentType: vi.fn(),
      deletePaymentType: vi.fn(),
    } satisfies PaymentTypesApiClient,
    capital: {
      listCapitalInjections: vi.fn().mockResolvedValue({ items: [{ id: 'capital-1' }] }),
      createCapitalInjection: vi.fn(),
      registerCapitalPayment: vi.fn(),
    } satisfies CapitalApiClient,
    logs: {
      listLogs: vi.fn().mockResolvedValue({ items: [{ id: 'log-1' }], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } }),
    } satisfies AccountingLogsApiClient,
  };
}

describe('ConfigurationSurface', () => {
  it('loads the existing configuration accounting reads', async () => {
    const props = createProps();
    const { getByText } = renderWithAppearance(<ConfigurationSurface {...props} />);

    await waitFor(() => expect(getByText('Monedas: 1')).toBeOnTheScreen());
    expect(getByText('Tasas de cambio: 1')).toBeOnTheScreen();
    expect(getByText('Tipos de pago: 1')).toBeOnTheScreen();
    expect(getByText('Inyecciones de capital: 1')).toBeOnTheScreen();
    expect(getByText('Logs contables: 1')).toBeOnTheScreen();
  });

  it('shows empty configuration state', async () => {
    const props = createProps();
    props.exchange.listCurrencies.mockResolvedValue({ items: [] });
    props.exchange.listRates.mockResolvedValue({ items: [] });
    props.paymentTypes.listPaymentTypes.mockResolvedValue({ items: [] });
    props.capital.listCapitalInjections.mockResolvedValue({ items: [] });
    props.logs.listLogs.mockResolvedValue({ items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });

    const { getByText } = renderWithAppearance(<ConfigurationSurface {...props} />);

    await waitFor(() => expect(getByText('No hay datos de configuración para mostrar.')).toBeOnTheScreen());
  });
});
