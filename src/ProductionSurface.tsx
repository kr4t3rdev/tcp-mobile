import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Produccion } from './production-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ProductionSurfaceProps {
  api: { list(): Promise<{ items: Produccion[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}


export function ProductionSurface({ api }: ProductionSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [producciones, setProducciones] = useState<Produccion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadProducciones = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setProducciones(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadProducciones(); }, [loadProducciones]);

  const filtered = useMemo(() => producciones.filter((p) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (p.productoNombre?.toLowerCase().includes(t)) || (p.estado?.toLowerCase().includes(t));
  }), [producciones, search]);

  const completadas = filtered.filter((p) => p.estado === 'COMPLETADA').length;
  const enProceso = filtered.filter((p) => p.estado === 'EN_PROCESO').length;

  return (
    <Screen title="Producción" accessibilityLabel="Producción">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="En Proceso" value={enProceso} />
          <MetricCard label="Completadas" value={completadas} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar producción" value={search} onChangeText={setSearch} placeholder="Producto o estado" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadProducciones()} accessibilityLabel="Lista de producción">
        <View style={styles.actions}>
          <AppButton label="Nueva producción" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadProducciones()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay registros de producción.</Text> : null}
        {!loading && !error ? filtered.map((produccion, i) => (
          <ProduccionRow key={produccion.produccionId ?? `p-${i}`} produccion={produccion} />
        )) : null}
      </Section>
    </Screen>
  );
}

const ProduccionRow = memo(function ProduccionRow({ produccion }: { produccion: Produccion }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = produccion.estado === 'PENDIENTE' ? theme.colors.warning : produccion.estado === 'EN_PROCESO' ? theme.colors.tint : produccion.estado === 'COMPLETADA' ? theme.colors.success : produccion.estado === 'CANCELADA' ? theme.colors.destructive : theme.colors.secondaryLabel;
  const progreso = produccion.cantidadPlaneada > 0 ? (produccion.cantidadProducida / produccion.cantidadPlaneada) * 100 : 0;
  return (
    <View accessible accessibilityLabel={`Producción ${produccion.productoNombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{produccion.productoNombre ?? 'Sin producto'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{produccion.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Producido: {produccion.cantidadProducida} / Planeado: {produccion.cantidadPlaneada}</Text>
      <View style={[styles.progressBar, { backgroundColor: theme.colors.separator }]}>
        <View style={[styles.progressFill, { width: `${Math.min(progreso, 100)}%`, backgroundColor: statusColor }]} />
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Fecha: {produccion.fechaInicio}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  empty: { fontWeight: '500' },
  muted: { fontSize: 15 },
  row: { gap: 4, paddingVertical: 10 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  progressBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
});
