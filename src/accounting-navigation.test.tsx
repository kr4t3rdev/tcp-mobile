import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react-native';
import { renderWithAppearance } from '../test/helpers/render';
import { AccountingShell } from './AccountingShell';
import type { AccountingApiClient } from './accounting-api';
import type { ReconciliationApiClient } from './reconciliation-api';

const bankingApi = {
  listBankAccounts: vi.fn().mockResolvedValue({ items: [] }),
  getBankAccount: vi.fn(),
  getBankAccountHistory: vi.fn(),
  listBankTransfers: vi.fn(),
  getBankTransfer: vi.fn(),
  downloadBankTransferReceipt: vi.fn(),
  listBankAdjustments: vi.fn(),
  createBankAdjustment: vi.fn(),
  validateBankTransfer: vi.fn(),
  createBankTransfer: vi.fn(),
} satisfies AccountingApiClient;

const reconciliationApi = {
  listSales: vi.fn().mockResolvedValue({ items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
  getSalesHistory: vi.fn(),
  listServices: vi.fn().mockResolvedValue({ items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
  getServicesHistory: vi.fn(),
  listExpenses: vi.fn().mockResolvedValue({ items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
  getExpensesHistory: vi.fn(),
  getStats: vi.fn().mockResolvedValue({
    modules: {
      ventas: { pending: 0, completedToday: 0, totalToday: 0 },
      servicios: { pending: 0, completedToday: 0, totalToday: 0 },
      gastos: { pending: 0, completedToday: 0, totalToday: 0 },
    },
    stats: { totalPending: 0, completedToday: 0, reconciledAmount: 0, efficiency: 0 },
    recentActivity: [],
  }),
  reconcileSale: vi.fn(),
  reconcileService: vi.fn(),
  reconcileExpense: vi.fn(),
} satisfies ReconciliationApiClient;

describe('AccountingShell', () => {
  it('presents the accounting modules in a scan-friendly shell', () => {
    const { getByText, getAllByRole } = renderWithAppearance(<AccountingShell onSelectModule={vi.fn()} />);

    expect(getByText('Contabilidad')).toBeOnTheScreen();
    expect(getByText('Bancos')).toBeOnTheScreen();
    expect(getByText('Reconciliaciones')).toBeOnTheScreen();
    expect(getByText('Cuentas por cobrar y pagar')).toBeOnTheScreen();
    expect(getByText('Préstamos y deudas')).toBeOnTheScreen();
    expect(getByText('Anticipos')).toBeOnTheScreen();
    expect(getByText('Reportes')).toBeOnTheScreen();
    expect(getByText('Configuración')).toBeOnTheScreen();
    expect(getAllByRole('button')).toHaveLength(7);
  });

  it('reports the selected accounting module to the navigation owner', () => {
    const onSelectModule = vi.fn();
    const { getByRole } = renderWithAppearance(<AccountingShell onSelectModule={onSelectModule} />);

    fireEvent.press(getByRole('button', { name: 'Bancos' }));

    expect(onSelectModule).toHaveBeenCalledWith('banking');
  });

  it('opens the real banking surface when its adapter is available', async () => {
    const { getByRole, findByText } = renderWithAppearance(
      <AccountingShell onSelectModule={vi.fn()} bankingApi={bankingApi} />,
    );

    fireEvent.press(getByRole('button', { name: 'Bancos' }));

    expect(await findByText('No hay cuentas bancarias para mostrar.')).toBeOnTheScreen();
    expect(getByRole('button', { name: 'Volver a Contabilidad' })).toBeOnTheScreen();
  });

  it('opens the real reconciliation surface when its adapter is available', async () => {
    const { getByRole, findByText } = renderWithAppearance(
      <AccountingShell onSelectModule={vi.fn()} reconciliationApi={reconciliationApi} />,
    );

    fireEvent.press(getByRole('button', { name: 'Reconciliaciones' }));

    expect(await findByText('No hay reconciliaciones para mostrar.')).toBeOnTheScreen();
    expect(getByRole('button', { name: 'Volver a Contabilidad' })).toBeOnTheScreen();
  });
});
