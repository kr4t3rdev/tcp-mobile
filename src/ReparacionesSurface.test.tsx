import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderWithAppearance } from '../test/helpers/render';
import { ReparacionesSurface } from './ReparacionesSurface';
import type { ReparacionesApiClient, ReparacionOrden } from './reparaciones-api';

const sampleOrden: ReparacionOrden = {
  ordenId: 'o-1',
  numeroOrden: 10,
  clienteId: 'c-1',
  clienteNombre: 'María',
  equipoTipoId: 'eq-1',
  equipoTipoNombre: 'Laptop',
  marca: 'Samsung',
  modelo: 'X1',
  numeroSerie: 'SN-99',
  problemaReportado: 'No enciende',
  estado: 'RECIBIDO',
  prioridad: 'normal',
  esGarantia: false,
  createdAt: '2026-05-01T10:00:00Z',
  updatedAt: '2026-05-01T10:00:00Z',
};

const api: ReparacionesApiClient = {
  list: vi.fn(async () => ({ items: [sampleOrden], total: 1 })),
  getById: vi.fn(async () => sampleOrden),
  create: vi.fn(async () => sampleOrden),
  update: vi.fn(async (id, params) => ({ ...sampleOrden, estado: params.estado ?? sampleOrden.estado })),
};

describe('ReparacionesSurface', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lista las órdenes de reparación', async () => {
    const { getByText } = renderWithAppearance(<ReparacionesSurface api={api} />);
    await waitFor(() => getByText('#10 María'), { timeout: 5000 });
    expect(getByText('#10 María')).toBeOnTheScreen();
  });

  it('abre el detalle y permite cambiar el estado', async () => {
    const { getByText, getByRole, getByLabelText } = renderWithAppearance(<ReparacionesSurface api={api} />);
    await waitFor(() => getByText('#10 María'), { timeout: 5000 });
    fireEvent.press(getByRole('button', { name: /Orden 10/ }));
    await waitFor(() => getByText('Actualizar estado'), { timeout: 5000 });

    fireEvent.press(getByLabelText('Estado a TERMINADO'));
    await waitFor(() => getByText('Estado actualizado'), { timeout: 5000 });
    expect(api.update).toHaveBeenCalledWith('o-1', { estado: 'TERMINADO' });
  });

  it('muestra el formulario de nueva reparación', async () => {
    const { getByText, getByRole } = renderWithAppearance(<ReparacionesSurface api={api} />);
    fireEvent.press(getByRole('button', { name: 'Nueva reparación' }));
    await waitFor(() => getByText('Datos'), { timeout: 5000 });
    expect(getByText('Cliente ID')).toBeOnTheScreen();
  });
});