import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ConceptoGasto } from './expense-concepts-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ExpenseConceptsSurfaceProps {
  api: { list(): Promise<{ items: ConceptoGasto[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}

export function ExpenseConceptsSurface({ api }: ExpenseConceptsSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [conceptos, setConceptos] = useState<ConceptoGasto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadConceptos = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setConceptos(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadConceptos(); }, [loadConceptos]);

  const filtered = useMemo(() => conceptos.filter((c) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (c.nombre?.toLowerCase().includes(t)) || (c.categoria?.toLowerCase().includes(t));
  }), [conceptos, search]);

  return (
    <Screen title="Conceptos de Gastos" accessibilityLabel="Conceptos de Gastos">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Activos" value={filtered.filter((c) => c.estado === 'ACTIVO').length} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar concepto" value={search} onChangeText={setSearch} placeholder="Nombre o categoría" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadConceptos()} accessibilityLabel="Lista de conceptos">
        <View style={styles.actions}>
          <AppButton label="Nuevo concepto" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadConceptos()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay conceptos de gastos.</Text> : null}
        {!loading && !error ? filtered.map((concepto, i) => (
          <ConceptoRow key={concepto.conceptoId ?? `c-${i}`} concepto={concepto} />
        )) : null}
      </Section>
    </Screen>
  );
}

const ConceptoRow = memo(function ConceptoRow({ concepto }: { concepto: ConceptoGasto }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = concepto.estado === 'ACTIVO' ? theme.colors.success : theme.colors.neutral;
  return (
    <View accessible accessibilityLabel={`Concepto ${concepto.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{concepto.nombre}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{concepto.estado}</Text></View>
      </View>
      {concepto.categoria ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Categoría: {concepto.categoria}</Text> : null}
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
