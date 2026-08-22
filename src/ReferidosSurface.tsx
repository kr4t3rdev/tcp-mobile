import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Referido } from './referrals-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ReferidosSurfaceProps {
  api: { list(): Promise<{ items: Referido[] }>; getStats(): Promise<{ total: number; activos: number; recompensas: number }> };
  onBack?: () => void;
}


export function ReferidosSurface({ api }: ReferidosSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [referidos, setReferidos] = useState<Referido[]>([]);
  const [stats, setStats] = useState({ total: 0, activos: 0, recompensas: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadReferidos = useCallback(async () => {
    setLoading(true); setError(null);
    try { const [r, s] = await Promise.all([api.list(), api.getStats()]); setReferidos(r.items ?? []); setStats(s); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadReferidos(); }, [loadReferidos]);

  const filtered = useMemo(() => referidos.filter((r) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (r.referidoPor?.toLowerCase().includes(t)) || (r.clienteNombre?.toLowerCase().includes(t));
  }), [referidos, search]);

  return (
    <Screen title="Referidos" accessibilityLabel="Referidos">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={stats.total} />
          <MetricCard label="Activos" value={stats.activos} />
          <MetricCard label="Recompensas" value={`$${stats.recompensas}`} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar referido" value={search} onChangeText={setSearch} placeholder="Referido por o cliente" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadReferidos()} accessibilityLabel="Lista de referidos">
        <View style={styles.actions}>
          <AppButton label="Nuevo referido" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadReferidos()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay referidos para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((referido, i) => (
          <ReferidoRow key={referido.referidoId ?? `r-${i}`} referido={referido} />
        )) : null}
      </Section>
    </Screen>
  );
}

const ReferidoRow = memo(function ReferidoRow({ referido }: { referido: Referido }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = referido.estado === 'PENDIENTE' ? theme.colors.warning : referido.estado === 'ACTIVO' ? theme.colors.success : referido.estado === 'COMPLETADO' ? theme.colors.tint : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Referido ${referido.clienteNombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{referido.clienteNombre ?? 'Sin cliente'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{referido.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Referido por: {referido.referidoPor}</Text>
      {referido.recompensa ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Recompensa: ${referido.recompensa}</Text> : null}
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
});
