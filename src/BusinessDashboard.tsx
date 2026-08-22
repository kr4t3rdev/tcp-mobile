import { useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { MobileGetProductsStockRequest } from '../sdks/mobile-v1/typescript/src';
import type { BusinessApi } from './business-api';
import { useBusinessSurface } from './use-business-surface';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

const locationTypes: Array<{ value: MobileGetProductsStockRequest['tipoUbicacion']; label: string }> = [
  { value: 'almacen', label: 'Almacén' },
  { value: 'punto_venta', label: 'Punto de venta' },
];

interface BusinessDashboardProps {
  api: BusinessApi;
  onNavigateToSales?: () => void;
}

const indicators = [
  { key: 'total', label: 'Total' },
  { key: 'pendiente', label: 'Pendiente' },
  { key: 'pagado', label: 'Pagado' },
  { key: 'vencido', label: 'Vencido' },
] as const;

/**
 * @description Shows the authenticated dashboard indicators, catalog, and stock sections.
 * @param {BusinessDashboardProps} props - Business API adapter and optional sales navigation.
 * @returns {JSX.Element} Accessible themed business surface.
 */
export function BusinessDashboard({ api, onNavigateToSales }: BusinessDashboardProps): JSX.Element {
  const { theme } = useAppearance();
  const [locationType, setLocationType] = useState<MobileGetProductsStockRequest['tipoUbicacion']>();
  const [locationId, setLocationId] = useState('');
  const stockParams = useMemo(() => ({
    tipoUbicacion: locationType,
    ...(locationId.trim() ? { ubicacionId: locationId.trim() } : {}),
  }), [locationId, locationType]);
  const stockReady = Boolean(locationType && locationId.trim());
  const { data, errors, loading, retry } = useBusinessSurface(api, stockParams);

  return (
    <Screen title="Resumen" accessibilityLabel="Panel principal">
      {onNavigateToSales ? (
        <AppButton label="Abrir ventas" onPress={onNavigateToSales} variant="secondary" />
      ) : null}

      <Section title="Indicadores" error={errors.dashboard} loading={loading && !data.dashboard} onRetry={retry}>
        {data.dashboard ? (
          <View style={styles.metrics}>
            {indicators.map((indicator) => (
              <MetricCard key={indicator.key} label={indicator.label} value={data.dashboard?.[indicator.key]} />
            ))}
          </View>
        ) : null}
      </Section>

      <Section title="Productos" error={errors.products} loading={loading && !data.products} onRetry={retry}>
        {data.products?.items.length ? data.products.items.map((product, index) => (
          <View key={product.id ?? product.codigo ?? `producto-${index}`} accessible accessibilityLabel={`Producto ${product.nombre ?? 'sin nombre'}`} style={styles.row}>
            <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{product.nombre ?? 'Producto sin nombre'}</Text>
            {product.codigo ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Código: {product.codigo}</Text> : null}
            {typeof product.precio === 'number' ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Precio: {product.precio}</Text> : null}
          </View>
        )) : data.products ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>No hay productos para mostrar.</Text> : null}
      </Section>

      <Section title="Existencias" error={errors.stock} loading={loading && !data.stock && stockReady} onRetry={retry}>
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          {stockReady ? `Ubicación: ${locationTypes.find((item) => item.value === locationType)?.label}` : 'Selecciona un tipo de ubicación e ingresa el identificador requerido para consultar existencias.'}
        </Text>
        <View accessibilityLabel="Tipo de ubicación" style={styles.locationRow}>
          {locationTypes.map((item) => (
            <AppButton
              key={item.value}
              label={`Seleccionar ${item.label}`}
              onPress={() => setLocationType(item.value)}
              variant={locationType === item.value ? 'primary' : 'secondary'}
            />
          ))}
        </View>
        <TextField
          label="Identificador de ubicación"
          onChangeText={setLocationId}
          placeholder="ID de ubicación (requerido)"
          value={locationId}
        />
        {data.stock?.items.length ? data.stock.items.map((product, index) => (
          <Text key={product.id ?? product.codigo ?? `existencia-${index}`} style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
            {product.nombre ?? 'Producto sin nombre'}: {product.stock ?? 0}
          </Text>
        )) : data.stock ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>No hay existencias para mostrar.</Text> : null}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  locationRow: { flexDirection: 'row', gap: 8 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  muted: { fontSize: 15 },
  row: { gap: 2, paddingVertical: 8 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
});