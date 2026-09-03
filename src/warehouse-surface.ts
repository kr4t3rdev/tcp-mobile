import type { Almacen } from '../sdks/mobile-v1/typescript/src/models/Almacen';
import type { WarehousesApiClient } from './warehouses-api';

export interface WarehouseSurface {
  warehouses: Almacen[];
  totalWarehouses: number;
}

export async function loadWarehouseSurface(api: WarehousesApiClient): Promise<WarehouseSurface> {
  const [warehousesResult] = await Promise.allSettled([
    api.list(),
  ]);

  const warehouses = warehousesResult.status === 'fulfilled'
    ? (warehousesResult.value.items ?? [])
    : [];

  return {
    warehouses,
    totalWarehouses: warehouses.length,
  };
}
