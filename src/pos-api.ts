import { createHttpClient, type HttpClientOptions } from './http-client';

export interface PuntoVenta {
  pvId: string;
  nombre: string;
  ubicacion?: string | null;
  tipoCaja: string;
  listaPrecio?: { nombre: string };
}

export interface Turno {
  turnoId: string;
  puntoDeVentaId: string;
  puntoDeVentaNombre?: string;
  empleadoId?: string | null;
  tipo: 'NORMAL' | 'AUTO';
  estado: 'ABIERTO' | 'CERRADO';
  fechaApertura: string;
  fechaCierre?: string | null;
  fondoInicialCup: number;
  fondoInicialUsd: number;
  observaciones?: string | null;
  ventasTotal: number;
  ventasCount: number;
  empleado?: { nombre: string; apellido: string };
}

export interface EsperadosArqueo {
  esperadoEfectivoCup: number;
  esperadoEfectivoUsd: number;
  esperadoTarjeta: number;
  esperadoTransferencia: number;
  esperadoCredito: number;
  fondoInicialCup: number;
  fondoInicialUsd: number;
  ventasEfectivoCup: number;
  ventasEfectivoUsd: number;
}

export interface ArqueoInput {
  turnoId: string;
  billetes1000Cup?: number;
  billetes500Cup?: number;
  billetes200Cup?: number;
  billetes100Cup?: number;
  billetes50Cup?: number;
  billetes20Cup?: number;
  billetes10Cup?: number;
  billetes5Cup?: number;
  billetes1Cup?: number;
  monedasCup?: number;
  billetes100Usd?: number;
  billetes50Usd?: number;
  billetes20Usd?: number;
  billetes10Usd?: number;
  billetes5Usd?: number;
  billetes1Usd?: number;
  monedasUsd?: number;
  totalTarjeta?: number;
  totalTransferencia?: number;
  totalCredito?: number;
  observaciones?: string;
}

export interface ArqueoResultado {
  arqueo: {
    arqueoId: string;
    turnoId: string;
    totalEfectivoCup: number;
    totalEfectivoUsd: number;
    diferenciaCup: number;
    diferenciaUsd: number;
    esperadoEfectivoCup: number;
    esperadoTarjeta: number;
    esperadoTransferencia: number;
    esperadoCredito: number;
    createdAt: string;
  };
  diferencias: { cup: number; usd: number };
  advertencia?: string;
}

export interface CuadreProducto {
  id: string;
  nombre: string;
  codigoInterno?: string | null;
  stockEnUbicacion: number;
  vendidoEnTurno: number;
  precioVenta: number;
  restante: number;
}

export interface CuadrePayload {
  turno: {
    id: string;
    puntoDeVentaId: string;
    puntoDeVentaNombre: string;
    fondoInicialCup: number;
    fondoInicialUsd: number;
    fechaApertura: string;
    fechaCierre: string | null;
    estado: string;
    tipo: string;
  };
  arqueo: {
    totalEfectivoCup: number;
    totalEfectivoUsd: number;
    totalTarjeta: number;
    totalTransferencia: number;
    totalCredito: number;
    diferenciaCup: number;
    diferenciaUsd: number;
  };
  totalVentaTurno: number;
  productos: CuadreProducto[];
  resumen: { totalStock: number; totalVendido: number; totalVentaMonto: number };
}

export interface PosApiClient {
  listPuntosVenta(): Promise<{ items: PuntoVenta[]; total: number }>;
  abrirTurno(params: {
    puntoDeVentaId: string;
    fondoInicialCup?: number;
    fondoInicialUsd?: number;
    empleadoId?: string;
    observaciones?: string;
  }): Promise<{ turno: Turno }>;
  getTurnoActivo(puntoDeVentaId: string): Promise<{ turno: Turno | null }>;
  getEsperados(turnoId: string): Promise<EsperadosArqueo>;
  registrarArqueo(input: ArqueoInput): Promise<ArqueoResultado>;
  getCuadre(turnoId: string): Promise<CuadrePayload>;
  cerrarTurno(turnoId: string): Promise<{ turno: { turnoId: string; estado: string; fechaCierre: string | null } }>;
}

export function createPosApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: typeof fetch,
  onUnauthorized?: () => void | Promise<void>,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): PosApiClient {
  const http = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });

  return {
    async listPuntosVenta() {
      const data = await http.get<{ items?: PuntoVenta[] }>('/api/mobile/pos/puntos-venta');
      const items = data.items ?? [];
      return { items, total: items.length };
    },
    async abrirTurno(params) {
      return http.post<{ turno: Turno }>('/api/mobile/pos/turnos', params);
    },
    async getTurnoActivo(puntoDeVentaId) {
      return http.get<{ turno: Turno | null }>(`/api/mobile/pos/turnos/activo?puntoDeVentaId=${encodeURIComponent(puntoDeVentaId)}`);
    },
    async getEsperados(turnoId) {
      return http.get<EsperadosArqueo>(`/api/mobile/pos/turnos/esperados?turnoId=${encodeURIComponent(turnoId)}`);
    },
    async registrarArqueo(input) {
      return http.post<ArqueoResultado>('/api/mobile/pos/turnos/arqueo', input);
    },
    async getCuadre(turnoId) {
      return http.get<CuadrePayload>(`/api/mobile/pos/turnos/cuadre?turnoId=${encodeURIComponent(turnoId)}`);
    },
    async cerrarTurno(turnoId) {
      return http.post<{ turno: { turnoId: string; estado: string; fechaCierre: string | null } }>('/api/mobile/pos/turnos/cerrar', { turnoId });
    },
  };
}