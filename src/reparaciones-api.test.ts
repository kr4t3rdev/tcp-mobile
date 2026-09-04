import { describe, expect, it, vi } from 'vitest';
import { createReparacionesApiClient } from './reparaciones-api';

const baseUrl = 'https://api.test';
const getToken = async () => 'token-1';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const ordenRow = { id: 'o-1', numeroOrden: 42, clienteId: 'c-1', equipoTipoId: 'eq-9', estado: 'RECIBIDO' };

describe('createReparacionesApiClient', () => {
  it('list consumes flat arrays', async () => {
    const rows = [{
      id: 'o-1', numeroOrden: 42, clienteId: 'c-1', equipoTipoId: 'eq-9', estado: 'RECIBIDO',
      cliente: { nombre: 'Carlos' }, equipoTipo: { nombre: 'Laptop' },
    }];
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(rows));
    const client = createReparacionesApiClient(baseUrl, getToken, fetchMock);
    const res = await client.list();
    expect(res.total).toBe(1);
    expect(res.items[0].ordenId).toBe('o-1');
    expect(res.items[0].clienteNombre).toBe('Carlos');
    expect(res.items[0].equipoTipoNombre).toBe('Laptop');
  });

  it('getById returns the mapped orden', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      id: 'o-9', numeroOrden: 99, estado: 'TERMINADO', cliente: { nombre: 'Ana' },
    }));
    const client = createReparacionesApiClient(baseUrl, getToken, fetchMock);
    const orden = await client.getById('o-9');
    expect(orden.ordenId).toBe('o-9');
    expect(orden.estado).toBe('TERMINADO');
  });

  it('create POSTs and maps the created orden', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ success: true, orden: { id: 'o-2', estado: 'RECIBIDO', cliente: { nombre: 'Bea' } } }, 201),
    );
    const client = createReparacionesApiClient(baseUrl, getToken, fetchMock);
    const res = await client.create({
      clienteId: 'c-2', equipoTipoId: 'eq-2', marca: 'Samsung', problemaReportado: 'No prende',
    });
    expect(res.ordenId).toBe('o-2');
    expect(res.clienteNombre).toBe('Bea');
    const call = fetchMock.mock.calls[0];
    expect(call[1].method).toBe('POST');
    expect(JSON.parse(call[1].body)).toMatchObject({ clienteId: 'c-2', marca: 'Samsung' });
  });

  it('update PUTs status and maps the orden', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'o-1', estado: 'EN_REPARACION' }));
    const client = createReparacionesApiClient(baseUrl, getToken, fetchMock);
    const res = await client.update('o-1', { estado: 'EN_REPARACION' });
    expect(res.estado).toBe('EN_REPARACION');
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
  });
});