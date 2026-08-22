import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Gasto } from './expenses-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ExpensesSurfaceProps {
  api: { list(): Promise<{ items: Gasto[] }>; remove(id: string): Promise<void> };
  onSelectConcepts?: () => void;
  onBack?: () => void;
}


export function ExpensesSurface({ api, onSelectConcepts }: ExpensesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadGastos = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setGastos(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadGastos(); }, [loadGastos]);

  const filtered = useMemo(() => gastos.filter((g) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (g.conceptoNombre?.toLowerCase().includes(t)) || (g.descripcion?.toLowerCase().includes(t));
  }), [gastos, search]);

  const totalGastos = filtered.reduce((sum, g) => sum + g.monto, 0);

  return (
    <Screen title="Gastos DE" accessibilityLabel="Gastos DE">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Monto Total" value={`$${totalGastos.toFixed(2)}`} />
        </View>
      </Section>
      <Section title="Submódulos">
        <View style={styles.submodules}>
          <AppButton label="Conceptos de Gastos" onPress={() => onSelectConcepts?.()} variant="secondary" />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar gasto" value={search} onChangeText={setSearch} placeholder="Concepto o descripción" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadGastos()} accessibilityLabel="Lista de gastos">
        <View style={styles.actions}>
          <AppButton label="Nuevo gasto" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadGastos()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay gastos para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((gasto, i) => (
          <GastoRow key={gasto.gastoId ?? `g-${i}`} gasto={gasto} />
        )) : null}
      </Section>
    </Screen>
  );
}

const GastoRow = memo(function GastoRow({ gasto }: { gasto: Gasto }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = gasto.estado === 'REGISTRADO' ? theme.colors.warning : gasto.estado === 'APROBADO' ? theme.colors.success : gasto.estado === 'RECHAZADO' ? theme.colors.destructive : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Gasto ${gasto.conceptoNombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{gasto.conceptoNombre ?? 'Sin concepto'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{gasto.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Monto: ${gasto.monto}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Fecha: {gasto.fecha}</Text>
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
  submodules: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
