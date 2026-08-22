import { useCallback, useEffect, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { GetProductsIdResponse, GetProductsStockResponse } from '../sdks/mobile-v1/typescript/src';
import type { ProductsApiClient } from './products-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section } from './components';

interface ProductoDetailSurfaceProps {
  api: ProductsApiClient;
  productId: string;
  onBack?: () => void;
}

/**
 * @description Displays a single product's detail with pricing, stock, and status information.
 * @param {ProductoDetailSurfaceProps} props - API adapter, product ID, and optional back callback.
 * @returns {JSX.Element} Accessible themed product detail surface.
 */
export function ProductoDetailSurface({ api, productId, onBack }: ProductoDetailSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [product, setProduct] = useState<GetProductsIdResponse | null>(null);
  const [stockData, setStockData] = useState<GetProductsStockResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productResult, stockResult] = await Promise.allSettled([
        api.getById(productId),
        api.stock({ includeZero: 'true' }),
      ]);
      if (productResult.status === 'fulfilled') {
        setProduct(productResult.value);
      } else {
        throw productResult.reason instanceof Error
          ? productResult.reason
          : new Error('Error al cargar el producto');
      }
      if (stockResult.status === 'fulfilled') {
        setStockData(stockResult.value);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api, productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  const stock = product?.stock ?? 0;
  const stockStatus = stock === 0
    ? 'Sin stock'
    : stock <= 10
      ? 'Stock bajo'
      : 'Stock normal';
  const stockColor = stock === 0
    ? theme.colors.destructive
    : stock <= 10
      ? theme.colors.warning
      : theme.colors.tint;

  return (
    <Screen title="Detalle" accessibilityLabel="Detalle de producto">
      {onBack ? (
        <AppButton label="Volver" onPress={onBack} variant="secondary" />
      ) : null}

      <Section
        title="Producto"
        error={error}
        loading={loading}
        onRetry={() => void loadProduct()}
        accessibilityLabel="Informacion del producto"
      >
        {product ? (
          <View style={styles.detail}>
            <Text style={[styles.name, { color: theme.colors.label }]}>{product.nombre ?? 'Sin nombre'}</Text>
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
              Codigo: {product.codigo ?? 'Sin codigo'}
            </Text>
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
              Estado: {product.isActive !== false ? 'Activo' : 'Inactivo'}
            </Text>
          </View>
        ) : null}
      </Section>

      {product ? (
        <Section title="Precios" accessibilityLabel="Informacion de precios">
          <View style={styles.metrics}>
            <MetricCard label="Costo" value={product.costo} />
            <MetricCard label="Venta" value={product.precio} />
          </View>
          {product.costo != null && product.precio != null && product.costo > 0 ? (
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
              Margen: {Math.round(((product.precio - product.costo) / product.costo) * 100)}%
            </Text>
          ) : null}
        </Section>
      ) : null}

      {product ? (
        <Section title="Inventario" accessibilityLabel="Informacion de inventario">
          <View style={styles.metrics}>
            <MetricCard label="Stock total" value={stock} />
          </View>
          <View style={[styles.statusBadge, { backgroundColor: stockColor }]}>
            <Text style={[styles.statusText, { color: theme.colors.onTint }]}>{stockStatus}</Text>
          </View>
        </Section>
      ) : null}

      {stockData?.items?.length ? (
        <Section title="Stock por ubicacion" accessibilityLabel="Stock por ubicacion">
          {stockData.items.map((item, index) => (
            <View key={item.id ?? `stock-${index}`} style={styles.stockRow}>
              <Text style={[styles.muted, { color: theme.colors.label }]}>
                {item.nombre ?? 'Ubicacion'}
              </Text>
              <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
                {item.stock ?? 0}
              </Text>
            </View>
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  detail: { gap: 4 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  muted: { fontSize: 15 },
  name: { fontSize: 22, fontWeight: '700' },
  statusBadge: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4, alignSelf: 'flex-start' },
  statusText: { fontSize: 14, fontWeight: '600' },
  stockRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
});
