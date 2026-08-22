import { describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react-native';
import type { AccountingApiClient } from './accounting-api';
import { renderWithAppearance } from '../test/helpers/render';
import { BankingSurface } from './BankingSurface';

function createApi(): AccountingApiClient {
  return {
    listBankAccounts: vi.fn(),
    getBankAccount: vi.fn(),
    getBankAccountHistory: vi.fn(),
    listBankTransfers: vi.fn(),
    getBankTransfer: vi.fn(),
    downloadBankTransferReceipt: vi.fn(),
    listBankAdjustments: vi.fn(),
    createBankAdjustment: vi.fn(),
    validateBankTransfer: vi.fn(),
    createBankTransfer: vi.fn(),
  };
}

describe('BankingSurface', () => {
  it('loads and displays the existing bank-account fields', async () => {
    const api = createApi();
    vi.mocked(api.listBankAccounts).mockResolvedValue({
      items: [{ cuentaId: 'bank-1', nombreBanco: 'Banco Central', numeroCuenta: '1234', saldo: 500, moneda: 'USD' }],
    });

    const { getByText } = renderWithAppearance(<BankingSurface api={api} />);

    await waitFor(() => expect(getByText('Banco Central')).toBeOnTheScreen());
    expect(getByText('Cuenta terminada en 1234')).toBeOnTheScreen();
    expect(getByText('Saldo: 500 USD')).toBeOnTheScreen();
  });

  it('shows an empty state without inventing an account', async () => {
    const api = createApi();
    vi.mocked(api.listBankAccounts).mockResolvedValue({ items: [] });

    const { getByText } = renderWithAppearance(<BankingSurface api={api} />);

    await waitFor(() => expect(getByText('No hay cuentas bancarias para mostrar.')).toBeOnTheScreen());
  });

  it('retries after a load failure', async () => {
    const api = createApi();
    vi.mocked(api.listBankAccounts)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ items: [] });

    const { getByRole, getByText } = renderWithAppearance(<BankingSurface api={api} />);

    await waitFor(() => expect(getByText('No se pudo cargar esta sección.')).toBeOnTheScreen());
    fireEvent.press(getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(getByText('No hay cuentas bancarias para mostrar.')).toBeOnTheScreen());
    expect(api.listBankAccounts).toHaveBeenCalledTimes(2);
  });
});
