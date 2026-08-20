import type { SFSymbol } from 'expo-symbols';

export type BusinessTab = 'dashboard' | 'products' | 'clients' | 'providers' | 'warehouses' | 'sales' | 'accounting' | 'profile';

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
