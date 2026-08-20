import type { Warehouse } from '../sdks/mobile-v1/typescript/src/models/Warehouse';
import type { WarehousesApiClient } from './warehouses-api';

export interface WarehouseSurface {
  warehouses: Warehouse[];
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
