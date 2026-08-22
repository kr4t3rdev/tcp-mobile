import type { MobileGetProductsStockRequest } from '../sdks/mobile-v1/typescript/src';

export interface StockQueryForm {
  ubicacionId: string;
  tipoUbicacion: 'almacen' | 'punto_venta';
  includeZero: boolean;
}

/**
 * @description Validates stock query form fields and builds the SDK request.
 * @param {StockQueryForm} form - Raw controlled form values.
 * @returns {{ query: MobileGetProductsStockRequest | null; error: string }} Validated request or safe message.
 */
export function buildStockQuery(form: StockQueryForm): {
  query: MobileGetProductsStockRequest | null;
  error: string;
} {
  const ubicacionId = form.ubicacionId.trim();
  if (!ubicacionId) {
    return { query: null, error: 'Selecciona una ubicacion para consultar el stock.' };
  }
  if (form.tipoUbicacion !== 'almacen' && form.tipoUbicacion !== 'punto_venta') {
    return { query: null, error: 'Tipo de ubicacion no valido.' };
  }
  return {
    query: {
      ubicacionId,
      tipoUbicacion: form.tipoUbicacion,
      includeZero: form.includeZero ? 'true' : 'false',
    },
    error: '',
  };
}
