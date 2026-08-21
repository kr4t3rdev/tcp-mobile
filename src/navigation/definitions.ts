import type { BusinessTabDefinition } from './types';

export const BUSINESS_TABS: BusinessTabDefinition[] = [
  { id: 'products', label: 'Productos', symbol: 'cube.box.fill' },
  { id: 'providers', label: 'Proveedores', symbol: 'building.2.fill' },
  { id: 'clients', label: 'Clientes', symbol: 'person.2.fill' },
  { id: 'warehouses', label: 'Almacenes', symbol: 'shippingbox.fill' },
  { id: 'priceList', label: 'Listado de Precio', symbol: 'list.bullet' },
  { id: 'pos', label: 'Puntos de Venta', symbol: 'storefront.fill' },
  { id: 'categories', label: 'Categorias', symbol: 'folder.fill' },
];
