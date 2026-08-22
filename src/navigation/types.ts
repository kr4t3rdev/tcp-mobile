import type { SFSymbol } from 'expo-symbols';

export type BusinessTab = 'dashboard' | 'gestion' | 'acciones' | 'contabilidad' | 'configuracion';

export type GestionScreen = 'menu' | 'products' | 'categories' | 'units' | 'warehouses' | 'pos' | 'priceList' | 'providers';

export type AccionesScreen = 'menu' | 'clients' | 'transfers' | 'mermas' | 'purchases' | 'invoicing' | 'offers' | 'services' | 'contracts';

export interface BusinessTabDefinition {
  id: BusinessTab;
  label: string;
  symbol: SFSymbol;
}

export interface TabBarProps {
  tabs: BusinessTabDefinition[];
  activeTab: BusinessTab;
  onSelect: (tab: BusinessTab) => void;
}
