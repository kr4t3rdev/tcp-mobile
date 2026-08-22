import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Compra } from './purchases-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface PurchasesSurfaceProps {
  api: { list(): Promise<{ items: Compra[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}


export function PurchasesSurface({ api }: PurchasesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [compras, setCompras] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadCompras = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setCompras(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadCompras(); }, [loadCompras]);

  const filtered = useMemo(() => compras.filter((c) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (c.proveedor?.nombre?.toLowerCase().includes(t)) || (c.producto?.nombre?.toLowerCase().includes(t));
  }), [compras, search]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try { await api.remove(id); setCompras((p) => p.filter((c) => c.compraId !== id)); }
    catch { setDeletingId(null); } finally { setDeletingId(null); }
  }, [api]);

  const totalCompras = filtered.reduce((sum, c) => sum + c.total, 0);

  return (
    <Screen title="Compras de Productos" accessibilityLabel="Compras de Productos">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Monto" value={`$${totalCompras.toFixed(2)}`} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar compra" value={search} onChangeText={setSearch} placeholder="Proveedor o producto" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadCompras()} accessibilityLabel="Lista de compras">
        <View style={styles.actions}>
          <AppButton label="Nueva compra" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadCompras()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay compras para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((compra, i) => (
          <CompraRow key={compra.compraId ?? `c-${i}`} compra={compra} onDelete={() => handleDelete(compra.compraId ?? '')} isDeleting={deletingId === compra.compraId} />
        )) : null}
      </Section>
    </Screen>
  );
}

const CompraRow = memo(function CompraRow({ compra, onDelete, isDeleting }: { compra: Compra; onDelete: () => void; isDeleting: boolean }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = compra.estado === 'PENDIENTE' ? theme.colors.warning : compra.estado === 'COMPLETADA' ? theme.colors.success : compra.estado === 'CANCELADA' ? theme.colors.destructive : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Compra ${compra.compraId}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <View style={styles.rowInfo}>
          <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{compra.producto?.nombre ?? 'Sin producto'}</Text>
          <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{compra.estado}</Text></View>
        </View>
        {compra.estado === 'PENDIENTE' ? <AppButton label={isDeleting ? '...' : 'Eliminar'} onPress={onDelete} variant="destructive" disabled={isDeleting} /> : null}
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Proveedor: {compra.proveedor?.nombre ?? '-'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Cantidad: {compra.cantidad} x ${compra.precioUnitario} = ${compra.total}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  empty: { fontWeight: '500' },
  muted: { fontSize: 15 },
  row: { gap: 4, paddingVertical: 10 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
