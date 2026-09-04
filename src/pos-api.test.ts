import { describe, expect, it, vi } from 'vitest';
import { createPosApiClient } from './pos-api';

const baseUrl = 'https://api.test';
const getToken = async () => 'token-1';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createPosApiClient', () => {
  it('listPuntosVenta maps list payload', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ items: [{ pvId: 'pv-1', nombre: 'Mostrador', tipoCaja: 'PRINCIPAL' }] }),
    );
    const client = createPosApiClient(baseUrl, getToken, fetchMock);
    const res = await client.listPuntosVenta();
    expect(res.total).toBe(1);
    expect(res.items[0].pvId).toBe('pv-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('listPuntosVenta tolerates missing items', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    const client = createPosApiClient(baseUrl, getToken, fetchMock);
    const res = await client.listPuntosVenta();
    expect(res.items).toEqual([]);
    expect(res.total).toBe(0);
  });

  it('abrirTurno POSTs the turno payload', async () => {
    const turno = { turnoId: 'turno-1', estado: 'ABIERTO', puntoDeVentaId: 'pv-1' };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ turno }, 201));
    const client = createPosApiClient(baseUrl, getToken, fetchMock);
    const res = await client.abrirTurno({ puntoDeVentaId: 'pv-1', fondoInicialCup: 100 });
    expect(res.turno.turnoId).toBe('turno-1');
    const call = fetchMock.mock.calls[0][1];
    expect(call.method).toBe('POST');
    expect(JSON.parse(call.body)).toEqual({ puntoDeVentaId: 'pv-1', fondoInicialCup: 100 });
  });

  it('getTurnoActivo returns null for no active shift', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ turno: null }));
    const client = createPosApiClient(baseUrl, getToken, fetchMock);
    const res = await client.getTurnoActivo('pv-1');
    expect(res.turno).toBeNull();
  });

  it('getEsperados returns the esperados payload', async () => {
    const payload = { esperadoEfectivoCup: 500, esperadoTarjeta: 100 };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(payload));
    const client = createPosApiClient(baseUrl, getToken, fetchMock);
    const res = await client.getEsperados('t-1');
    expect(res.esperadoEfectivoCup).toBe(500);
    expect(res.esperadoTarjeta).toBe(100);
  });

  it('registrarArqueo POSTs the full count', async () => {
    const payload = {
      arqueo: { arqueoId: 'a-1' },
      diferencias: { cup: 50, usd: 0 },
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(payload, 201));
    const client = createPosApiClient(baseUrl, getToken, fetchMock);
    const res = await client.registrarArqueo({
      turnoId: 't-1',
      billetes1000Cup: 2,
      totalTarjeta: 50,
    });
    expect(res.diferencias.cup).toBe(50);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.turnoId).toBe('t-1');
    expect(body.billetes1000Cup).toBe(2);
  });

  it('getCuadre returns the closure payload', async () => {
    const payload = {
      turno: { id: 't-1' },
      arqueo: { diferenciaCup: 0 },
      totalVentaTurno: 500,
      productos: [],
      resumen: { totalStock: 50, totalVendido: 10, totalVentaMonto: 500 },
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(payload));
    const client = createPosApiClient(baseUrl, getToken, fetchMock);
    const res = await client.getCuadre('t-1');
    expect(res.totalVentaTurno).toBe(500);
  });

  it('cerrarTurno POSTs the expected payload', async () => {
    const payload = { turno: { turnoId: 't-1', estado: 'CERRADO', fechaCierre: '2026-05-01T20:00:00.000Z' } };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(payload));
    const client = createPosApiClient(baseUrl, getToken, fetchMock);
    const res = await client.cerrarTurno('t-1');
    expect(res.turno.estado).toBe('CERRADO');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ turnoId: 't-1' });
  });
});