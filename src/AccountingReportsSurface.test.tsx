import { describe, expect, it, vi } from 'vitest';
import { waitFor } from '@testing-library/react-native';
import { renderWithAppearance } from '../test/helpers/render';
import { AccountingReportsSurface } from './AccountingReportsSurface';
import type { AccountingReportsApiClient } from './accounting-reports-api';

const apiMock: AccountingReportsApiClient = {
  summary: vi.fn(async () => ({ totales: { total: 1200, pendiente: 800, pagado: 400, vencido: 50 } } as any)),
  movements: vi.fn(async () => ({ items: [], count: 42 } as any)),
  exchange: vi.fn(async () => ({} as any)),
  overdueInvoices: vi.fn(async () => ({ items: [] } as any)),
  exchangeImpact: vi.fn(async () => ({} as any)),
  transfers: vi.fn(async () => ({ items: [], count: 0 } as any)),
};

describe('AccountingReportsSurface', () => {
  it('renders the summary metrics', async () => {
    const { getByText } = renderWithAppearance(<AccountingReportsSurface api={apiMock} />);
    await waitFor(() => getByText('Resumen'), { timeout: 5000 });
    await waitFor(() => getByText('$1200.00'), { timeout: 5000 });
  });
});