import type { BusinessTabDefinition } from './types';

export const BUSINESS_TABS: BusinessTabDefinition[] = [
  { id: 'dashboard', label: 'Resumen', symbol: 'house.fill' },
  { id: 'products', label: 'Productos', symbol: 'cube.box.fill' },
  { id: 'clients', label: 'Clientes', symbol: 'person.2.fill' },
  { id: 'providers', label: 'Proveedores', symbol: 'building.2.fill' },
  { id: 'warehouses', label: 'Almacenes', symbol: 'shippingbox.fill' },
  { id: 'sales', label: 'Ventas', symbol: 'tag.fill' },
  { id: 'accounting', label: 'Contabilidad', symbol: 'banknote.fill' },
  { id: 'profile', label: 'Perfil', symbol: 'person.crop.circle.fill' },
];
