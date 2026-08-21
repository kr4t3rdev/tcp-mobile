import type { SFSymbol } from 'expo-symbols';

export type BusinessTab = 'products' | 'providers' | 'clients' | 'warehouses' | 'priceList' | 'pos' | 'categories';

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
