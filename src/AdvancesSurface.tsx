import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Anticipo, AnticiposApiClient } from './advances-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface AdvancesSurfaceProps {
  api: AnticiposApiClient;
  onBack?: () => void;
}

export function AdvancesSurface({ api }: AdvancesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [anticipos, setAnticipos] = useState<Anticipo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadAnticipos = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setAnticipos(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadAnticipos(); }, [loadAnticipos]);

  const filtered = useMemo(() => anticipos.filter((a) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (a.clienteId?.toLowerCase().includes(t)) || (a.estado?.toLowerCase().includes(t));
  }), [anticipos, search]);

  const disponibleTotal = filtered.reduce((sum, a) => sum + (a.saldoDisponible ?? 0), 0);

  return (
    <Screen title="Anticipos" accessibilityLabel="Anticipos">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Disponible" value={`$${disponibleTotal.toFixed(2)}`} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar anticipo" value={search} onChangeText={setSearch} placeholder="Cliente o descripción" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadAnticipos()} accessibilityLabel="Lista de anticipos">
        <View style={styles.actions}>
          <AppButton label="Nuevo anticipo" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadAnticipos()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay anticipos para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((anticipo, i) => (
          <AnticipoRow key={anticipo.anticipoId ?? `a-${i}`} anticipo={anticipo} />
        )) : null}
      </Section>
    </Screen>
  );
}

const AnticipoRow = memo(function AnticipoRow({ anticipo }: { anticipo: Anticipo }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = anticipo.estado === 'EJECUTADO' ? theme.colors.success : anticipo.estado === 'RESERVADO' ? theme.colors.warning : theme.colors.destructive;
  return (
    <View accessible accessibilityLabel={`Anticipo ${anticipo.tipo ?? ''}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{anticipo.tipo ?? 'Anticipo'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{anticipo.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Monto: ${anticipo.monto}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Disponible: ${anticipo.saldoDisponible ?? 0}</Text>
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
