import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NominaItem } from './payroll-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface PayrollSurfaceProps {
  api: { list(): Promise<{ items: NominaItem[] }>; markPaid(id: string, params: { fechaPago: string }): Promise<NominaItem> };
  onBack?: () => void;
}

const ESTADO_COLORS: Record<string, string> = { PENDIENTE: '#ff9500', PAGADA: '#34c759', ANULADA: '#ff3b30' };

export function PayrollSurface({ api }: PayrollSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [nomina, setNomina] = useState<NominaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadNomina = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setNomina(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadNomina(); }, [loadNomina]);

  const filtered = useMemo(() => nomina.filter((n) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (n.empleadoNombre?.toLowerCase().includes(t)) || (n.periodo?.toLowerCase().includes(t));
  }), [nomina, search]);

  const totalNeto = filtered.reduce((sum, n) => sum + n.neto, 0);
  const pendientes = filtered.filter((n) => n.estado === 'PENDIENTE').length;

  return (
    <Screen title="Nómina" accessibilityLabel="Nómina">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Pendientes" value={pendientes} />
          <MetricCard label="Neto Total" value={`$${totalNeto.toFixed(2)}`} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar nómina" value={search} onChangeText={setSearch} placeholder="Empleado o periodo" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadNomina()} accessibilityLabel="Lista de nómina">
        <View style={styles.actions}>
          <AppButton label="Generar nómina" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadNomina()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay registros de nómina.</Text> : null}
        {!loading && !error ? filtered.map((item, i) => (
          <NominaRow key={item.nominaId ?? `n-${i}`} item={item} />
        )) : null}
      </Section>
    </Screen>
  );
}

const NominaRow = memo(function NominaRow({ item }: { item: NominaItem }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = ESTADO_COLORS[item.estado] ?? theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Nómina ${item.empleadoNombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{item.empleadoNombre ?? 'Sin nombre'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={styles.badgeText}>{item.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Periodo: {item.periodo}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Base: ${item.salarioBase} | Neto: ${item.neto}</Text>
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
  badgeText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
