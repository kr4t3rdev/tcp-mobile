import { describe, expect, it, vi } from 'vitest';
import { waitFor } from '@testing-library/react-native';
import type { CashFinancingApiClient } from './cash-financing-api';
import { renderWithAppearance } from '../test/helpers/render';
import { LoansDebtsSurface } from './LoansDebtsSurface';

function createApi(): CashFinancingApiClient {
  return {
    listCashDebts: vi.fn(),
    getCashDebt: vi.fn(),
    getCashDebtsStats: vi.fn(),
    createCashDebt: vi.fn(),
    registerCashDebtPayment: vi.fn(),
    updateCashDebt: vi.fn(),
    listCashLoans: vi.fn(),
    getCashLoan: vi.fn(),
    getCashLoansStats: vi.fn(),
    getCashLoanHistory: vi.fn(),
    downloadCashLoanReceipt: vi.fn(),
    createCashLoan: vi.fn(),
    registerCashLoanPayment: vi.fn(),
    updateCashLoan: vi.fn(),
  };
}

const page = { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };

describe('LoansDebtsSurface', () => {
  it('loads existing loan and debt lists with their stats', async () => {
    const api = createApi();
    vi.mocked(api.listCashLoans).mockResolvedValue({ ...page, items: [{ id: 'loan-1' }] });
    vi.mocked(api.listCashDebts).mockResolvedValue({ ...page, items: [{ id: 'debt-1' }] });
    vi.mocked(api.getCashLoansStats).mockResolvedValue({ total: 1, pendiente: 700 });
    vi.mocked(api.getCashDebtsStats).mockResolvedValue({ total: 1, pendiente: 400 });

    const { getByText } = renderWithAppearance(<LoansDebtsSurface api={api} />);

    await waitFor(() => expect(getByText('Préstamos: 1')).toBeOnTheScreen());
    expect(getByText('Deudas: 1')).toBeOnTheScreen();
    expect(getByText('Pendiente en préstamos: 700')).toBeOnTheScreen();
    expect(getByText('Pendiente en deudas: 400')).toBeOnTheScreen();
  });

  it('shows an empty state when there are no loans or debts', async () => {
    const api = createApi();
    vi.mocked(api.listCashLoans).mockResolvedValue(page);
    vi.mocked(api.listCashDebts).mockResolvedValue(page);
    vi.mocked(api.getCashLoansStats).mockResolvedValue({});
    vi.mocked(api.getCashDebtsStats).mockResolvedValue({});

    const { getByText } = renderWithAppearance(<LoansDebtsSurface api={api} />);

    await waitFor(() => expect(getByText('No hay préstamos o deudas para mostrar.')).toBeOnTheScreen());
  });
});
