import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Product } from '../sdks/mobile-v1/typescript/src';
import type { ProductsApiClient } from './products-api';
import { useAppearance } from './theme';
import { AppButton, CatalogListSurface } from './components';

interface PriceListSurfaceProps {
  api: ProductsApiClient;
}

/**
 * @description Displays a read-only product price catalog backed by the products API.
 *              This is not price-list management: the mobile contract currently exposes
 *              product prices only, with no CRUD endpoint for named price lists.
 * @param {PriceListSurfaceProps} props - Authenticated products API adapter.
 * @returns {JSX.Element} Accessible themed product price catalog.
 */
export function PriceListSurface({ api }: PriceListSurfaceProps): JSX.Element {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setProducts(response.items);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexión'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products;
    return products.filter((product) => (
      product.nombre?.toLowerCase().includes(term) ||
      product.codigo?.toLowerCase().includes(term)
    ));
  }, [products, search]);

  return (
    <CatalogListSurface
      title="Listado de Precios"
      accessibilityLabel="Listado de Precios"
      metrics={[{ label: 'Productos', value: filtered.length }]}
      searchLabel="Buscar producto"
      searchPlaceholder="Nombre o código"
      searchValue={search}
      onSearchChange={setSearch}
      listTitle="Precios"
      listAccessibilityLabel="Catálogo de precios"
      emptyText="No hay productos con precios para mostrar."
      loading={loading}
      error={error}
      onRetry={() => void loadProducts()}
      actions={
        <AppButton label="Actualizar" onPress={() => void loadProducts()} disabled={loading} variant="secondary" />
      }
      data={filtered}
      keyExtractor={(product, index) => product.id ?? `price-product-${index}`}
      renderItem={({ item }) => <PriceRow product={item} />}
    />
  );
}

interface PriceRowProps {
  product: Product;
}

const PriceRow = memo(function PriceRow({ product }: PriceRowProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <View accessible accessibilityLabel={`${product.nombre ?? 'Sin nombre'}, precio ${product.precio ?? 'no disponible'}`} style={styles.row}>
      <Text style={[styles.name, { color: theme.colors.label }]}>{product.nombre ?? 'Sin nombre'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Código: {product.codigo ?? 'Sin código'}</Text>
      <View style={styles.priceRow}>
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Venta: {formatPrice(product.precio)}</Text>
        {product.costo != null ? (
          <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Costo: {formatPrice(product.costo)}</Text>
        ) : null}
      </View>
    </View>
  );
});

function formatPrice(value: number | undefined): string {
  return value == null ? 'No disponible' : `$${value.toLocaleString('es-CU')}`;
}

const styles = StyleSheet.create({
  muted: { fontSize: 15 },
  name: { fontSize: 17, fontWeight: '600' },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  row: { gap: 4, paddingVertical: 10 },
});
