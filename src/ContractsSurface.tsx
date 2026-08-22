import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Contrato } from './contracts-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ContractsSurfaceProps {
  api: { list(): Promise<{ items: Contrato[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}


export function ContractsSurface({ api }: ContractsSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadContratos = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setContratos(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadContratos(); }, [loadContratos]);

  const filtered = useMemo(() => contratos.filter((c) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (c.titulo?.toLowerCase().includes(t)) || (c.cliente?.nombre?.toLowerCase().includes(t));
  }), [contratos, search]);

  return (
    <Screen title="Contratos" accessibilityLabel="Contratos">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Activos" value={filtered.filter((c) => c.estado === 'ACTIVO').length} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar contrato" value={search} onChangeText={setSearch} placeholder="Título o cliente" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadContratos()} accessibilityLabel="Lista de contratos">
        <View style={styles.actions}>
          <AppButton label="Nuevo contrato" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadContratos()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay contratos para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((contrato, i) => (
          <ContratoRow key={contrato.contratoId ?? `c-${i}`} contrato={contrato} />
        )) : null}
      </Section>
    </Screen>
  );
}

const ContratoRow = memo(function ContratoRow({ contrato }: { contrato: Contrato }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = contrato.estado === 'ACTIVO' ? theme.colors.success : contrato.estado === 'FINALIZADO' ? theme.colors.tint : contrato.estado === 'CANCELADO' ? theme.colors.destructive : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Contrato ${contrato.titulo}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{contrato.titulo}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{contrato.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Cliente: {contrato.cliente?.nombre ?? '-'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Monto: ${contrato.monto}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>{contrato.fechaInicio}{contrato.fechaFin ? ` - ${contrato.fechaFin}` : ''}</Text>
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
