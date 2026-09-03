import { memo, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ProvidersApiClient } from './providers-api';
import type { WarehousesApiClient } from './warehouses-api';
import type { CategoriesApiClient } from './categories-api';
import type { UnitsApiClient } from './units-api';
import { useAppearance } from './theme';
import { AppButton, Screen, Section } from './components';

interface GestionSurfaceProps {
  providersApi: ProvidersApiClient;
  warehousesApi: WarehousesApiClient;
  categoriesApi: CategoriesApiClient;
  unitsApi: UnitsApiClient;
  onSelectProducts?: () => void;
  onSelectCategories?: () => void;
  onSelectUnits?: () => void;
  onSelectWarehouses?: () => void;
  onSelectPos?: () => void;
  onSelectPriceList?: () => void;
  onSelectProviders?: () => void;
  onSelectBulkStock?: () => void;
}

const GESTION_MODULES = [
  { id: 'products', title: 'Productos', description: 'Catálogo de productos', icon: '📦', onSelect: 'onSelectProducts' as const },
  { id: 'categories', title: 'Categorías', description: 'Organiza tus productos', icon: '🏷️', onSelect: 'onSelectCategories' as const },
  { id: 'units', title: 'Unidades', description: 'Unidades de medida', icon: '📏', onSelect: 'onSelectUnits' as const },
  { id: 'warehouses', title: 'Almacenes', description: 'Gestiona tus almacenes', icon: '🏪', onSelect: 'onSelectWarehouses' as const },
  { id: 'pos', title: 'Puntos de Venta', description: 'Puntos de venta', icon: '💳', onSelect: 'onSelectPos' as const },
  { id: 'priceList', title: 'Listas de Precios', description: 'Listas de precios', icon: '📋', onSelect: 'onSelectPriceList' as const },
  { id: 'providers', title: 'Proveedores', description: 'Administra tus proveedores', icon: '🚚', onSelect: 'onSelectProviders' as const },
  { id: 'bulkStock', title: 'Stock Masivo', description: 'Consulta de stock por ubicación', icon: '🗂️', onSelect: 'onSelectBulkStock' as const },
];

export function GestionSurface({
  onSelectProducts,
  onSelectCategories,
  onSelectUnits,
  onSelectWarehouses,
  onSelectPos,
  onSelectPriceList,
  onSelectProviders,
  onSelectBulkStock,
}: GestionSurfaceProps): JSX.Element {
  const { theme } = useAppearance();

  const handlers: Record<string, (() => void) | undefined> = {
    onSelectProducts,
    onSelectCategories,
    onSelectUnits,
    onSelectWarehouses,
    onSelectPos,
    onSelectPriceList,
    onSelectProviders,
    onSelectBulkStock,
  };

  return (
    <Screen title="Gestión" accessibilityLabel="Gestión">
      <Section title="Módulos">
        <View style={styles.grid}>
          {GESTION_MODULES.map((mod) => (
            <GestionCard
              key={mod.id}
              title={mod.title}
              description={mod.description}
              icon={mod.icon}
              onPress={() => handlers[mod.onSelect]?.()}
              theme={theme}
            />
          ))}
        </View>
      </Section>
    </Screen>
  );
}

interface GestionCardProps {
  title: string;
  description: string;
  icon: string;
  onPress: () => void;
  theme: any;
}

const GestionCard = memo(function GestionCard({ title, description, icon, onPress, theme }: GestionCardProps): JSX.Element {
  return (
    <View
      style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.separator }]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${title}`}
      accessibilityHint={description}
    >
      <Text style={styles.icon}>{icon}</Text>
      <View style={styles.cardContent}>
        <Text style={[styles.cardTitle, { color: theme.colors.label }]}>{title}</Text>
        <Text style={[styles.cardDescription, { color: theme.colors.secondaryLabel }]}>{description}</Text>
      </View>
      <AppButton label="Abrir" onPress={onPress} variant="primary" />
    </View>
  );
});

const styles = StyleSheet.create({
  grid: {
    gap: 12,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    fontSize: 24,
    width: 40,
    height: 40,
    textAlign: 'center',
    lineHeight: 40,
  },
  cardContent: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  cardDescription: {
    fontSize: 13,
  },
});
