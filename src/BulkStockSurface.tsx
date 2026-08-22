import { useCallback, useEffect, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Product } from '../sdks/mobile-v1/typescript/src';
import type { ProductsApiClient } from './products-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section } from './components';

interface BulkStockSurfaceProps {
  api: ProductsApiClient;
}

/**
 * @description Displays stock levels across products for a selected location type.
 * @param {BulkStockSurfaceProps} props - Authenticated products API adapter.
 * @returns {JSX.Element} Accessible themed bulk stock consultation surface.
 */
export function BulkStockSurface({ api }: BulkStockSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [stockItems, setStockItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [loaded, setLoaded] = useState(false);

  const loadStock = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.stock({ includeZero: 'true' });
      setStockItems(response.items);
      setLoaded(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadStock();
  }, [loadStock]);

  const withStock = stockItems.filter((p) => (p.stock ?? 0) > 0);
  const withoutStock = stockItems.filter((p) => (p.stock ?? 0) === 0);

  return (
    <Screen title="Consulta de Stock" accessibilityLabel="Consulta de Stock">
      <Section title="Ubicacion" accessibilityLabel="Selector de ubicacion">
        <AppButton label="Cargar stock" onPress={() => void loadStock()} disabled={loading} variant="secondary" />
      </Section>

      <Section title="Resumen" accessibilityLabel="Resumen de stock">
        <View style={styles.metrics}>
          <MetricCard label="Total productos" value={stockItems.length} />
          <MetricCard label="Con stock" value={withStock.length} />
          <MetricCard label="Sin stock" value={withoutStock.length} />
        </View>
      </Section>

      <Section
        title="Inventario"
        error={error}
        loading={loading}
        onRetry={() => void loadStock()}
        accessibilityLabel="Inventario por ubicacion"
      >
        {!loaded && !loading && !error ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            Selecciona una ubicacion para ver el stock.
          </Text>
        ) : null}
        {!loading && !error && loaded && stockItems.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            No hay productos en esta ubicacion.
          </Text>
        ) : null}
        {!loading && !error ? stockItems.map((product, index) => (
          <StockRow key={product.id ?? `stock-${index}`} product={product} />
        )) : null}
      </Section>
    </Screen>
  );
}

interface StockRowProps {
  product: Product;
}

/**
 * @description Displays a product stock row with quantity and status badge.
 * @param {StockRowProps} props - Product with stock data.
 * @returns {JSX.Element} Stock row with name, quantity, and status.
 */
function StockRow({ product }: StockRowProps): JSX.Element {
  const { theme } = useAppearance();
  const stock = product.stock ?? 0;
  const stockColor = stock === 0
    ? theme.colors.destructive
    : stock <= 10
      ? theme.colors.warning
      : theme.colors.tint;

  return (
    <View accessible accessibilityLabel={`${product.nombre}, stock ${stock}`} style={styles.row}>
      <View style={styles.rowContent}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{product.nombre ?? 'Sin nombre'}</Text>
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>${product.precio?.toLocaleString('es-CU') ?? '0'}</Text>
      </View>
      <View style={[styles.stockBadge, { backgroundColor: stockColor }]}>
        <Text style={[styles.stockText, { color: theme.colors.onTint }]}>{stock}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  empty: { fontWeight: '500' },
  muted: { fontSize: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  rowContent: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  stockBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginLeft: 12 },
  stockText: { fontSize: 14, fontWeight: '600' },
});
