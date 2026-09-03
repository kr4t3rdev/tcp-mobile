import { useCallback, useEffect, useState, type JSX } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Product } from '../sdks/mobile-v1/typescript/src';
import type { ProductsApiClient } from './products-api';
import { ProductoDetailSurface } from './ProductoDetailSurface';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ProductsSurfaceProps {
  api: ProductsApiClient;
}

/**
 * @description Lists products with search, metrics, and stock status badges.
 * @param {ProductsSurfaceProps} props - Authenticated products API adapter.
 * @returns {JSX.Element} Accessible themed products surface.
 */
export function ProductsSurface({ api }: ProductsSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setProducts(response.items);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filtered = products.filter((p) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (p.nombre?.toLowerCase().includes(term)) ||
      (p.codigo?.toLowerCase().includes(term))
    );
  });

  const totalStock = filtered.reduce((sum, p) => sum + (p.stock ?? 0), 0);
  const normalStock = filtered.filter((p) => (p.stock ?? 0) > 10).length;
  const lowStock = filtered.filter((p) => (p.stock ?? 0) > 0 && (p.stock ?? 0) <= 10).length;
  const outOfStock = filtered.filter((p) => (p.stock ?? 0) === 0).length;

  if (selectedProductId) {
    return (
      <ProductoDetailSurface
        api={api}
        productId={selectedProductId}
        onBack={() => setSelectedProductId(null)}
      />
    );
  }

  return (
    <Screen title="Productos" accessibilityLabel="Productos">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Stock total" value={totalStock} />
          <MetricCard label="Stock bajo" value={lowStock} />
          <MetricCard label="Sin stock" value={outOfStock} />
        </View>
      </Section>

      <Section title="Buscar">
        <TextField
          label="Buscar producto"
          value={search}
          onChangeText={setSearch}
          placeholder="Nombre o codigo"
        />
      </Section>

      <Section
        title="Catalogo"
        error={error}
        loading={loading}
        onRetry={() => void loadProducts()}
        accessibilityLabel="Catalogo de productos"
      >
        <AppButton label="Actualizar" onPress={() => void loadProducts()} disabled={loading} variant="secondary" />
        {!loading && !error && filtered.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            No hay productos para mostrar.
          </Text>
        ) : null}
        {!loading && !error ? filtered.map((product, index) => (
          <ProductRow
            key={product.id ?? `product-${index}`}
            product={product}
            onPress={() => { if (product.id) setSelectedProductId(product.id); }}
          />
        )) : null}
      </Section>
    </Screen>
  );
}

interface ProductRowProps {
  product: Product;
  onPress: () => void;
}

/**
 * @description Displays a product summary row with stock status badge.
 * @param {ProductRowProps} props - Product data and press handler.
 * @returns {JSX.Element} Product row with name, price, and stock indicator.
 */
function ProductRow({ product, onPress }: ProductRowProps): JSX.Element {
  const { theme } = useAppearance();
  const stock = product.stock ?? 0;
  const stockColor = stock === 0
    ? theme.colors.destructive
    : stock <= 10
      ? theme.colors.warning
      : theme.colors.tint;

  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${product.nombre}, stock ${stock}`}
      onPress={onPress}
      style={styles.row}
    >
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{product.nombre ?? 'Sin nombre'}</Text>
        <View style={[styles.stockBadge, { backgroundColor: stockColor }]}>
          <Text style={[styles.stockText, { color: theme.colors.onTint }]}>{stock}</Text>
        </View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
        Codigo: {product.codigo ?? 'Sin codigo'}
      </Text>
      <View style={styles.priceRow}>
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Costo: ${product.costo?.toLocaleString('es-CU') ?? '0'}
        </Text>
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Venta: ${product.precio?.toLocaleString('es-CU') ?? '0'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  empty: { fontWeight: '500' },
  muted: { fontSize: 15 },
  priceRow: { flexDirection: 'row', gap: 16 },
  row: { gap: 4, paddingVertical: 10 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  stockBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  stockText: { fontSize: 13, fontWeight: '600' },
});
