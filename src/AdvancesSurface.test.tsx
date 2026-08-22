import { describe, expect, it, vi } from 'vitest';
import { waitFor } from '@testing-library/react-native';
import { renderWithAppearance } from '../test/helpers/render';
import { AdvancesSurface } from './AdvancesSurface';

function createApi() {
  return {
    list: vi.fn(),
    create: vi.fn(),
  };
}

describe('AdvancesSurface', () => {
  it('loads and displays existing advances', async () => {
    const api = createApi();
    vi.mocked(api.list).mockResolvedValue({
      items: [{ anticipoId: 'a-1', tipo: 'PAGO', monto: 1000, saldoDisponible: 600, estado: 'RESERVADO' }],
    });

    const { getByText } = renderWithAppearance(<AdvancesSurface api={api as never} />);

    await waitFor(() => expect(getByText('PAGO')).toBeOnTheScreen());
  });

  it('shows an empty state when no advances exist', async () => {
    const api = createApi();
    vi.mocked(api.list).mockResolvedValue({ items: [] });

    const { getByText } = renderWithAppearance(<AdvancesSurface api={api as never} />);

    await waitFor(() => expect(getByText('No hay anticipos para mostrar.')).toBeOnTheScreen());
  });
});
