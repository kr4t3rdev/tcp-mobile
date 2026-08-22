import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Merma } from './mermas-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface MermasSurfaceProps {
  api: { list(): Promise<{ items: Merma[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}

export function MermasSurface({ api }: MermasSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [mermas, setMermas] = useState<Merma[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadMermas = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setMermas(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadMermas(); }, [loadMermas]);

  const filtered = useMemo(() => mermas.filter((m) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (m.motivo?.toLowerCase().includes(t)) || (m.producto?.nombre?.toLowerCase().includes(t));
  }), [mermas, search]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try { await api.remove(id); setMermas((p) => p.filter((m) => m.mermaId !== id)); }
    catch { setDeletingId(null); } finally { setDeletingId(null); }
  }, [api]);

  return (
    <Screen title="Mermas" accessibilityLabel="Mermas">
      <Section title="Resumen">
        <View style={styles.metrics}><MetricCard label="Total" value={filtered.length} /></View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar merma" value={search} onChangeText={setSearch} placeholder="Motivo o producto" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadMermas()} accessibilityLabel="Lista de mermas">
        <View style={styles.actions}>
          <AppButton label="Nueva merma" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadMermas()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay mermas para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((merma, i) => (
          <MermaRow key={merma.mermaId ?? `m-${i}`} merma={merma} onDelete={() => handleDelete(merma.mermaId ?? '')} isDeleting={deletingId === merma.mermaId} />
        )) : null}
      </Section>
    </Screen>
  );
}

const MermaRow = memo(function MermaRow({ merma, onDelete, isDeleting }: { merma: Merma; onDelete: () => void; isDeleting: boolean }): JSX.Element {
  const { theme } = useAppearance();
  return (
    <View accessible accessibilityLabel={`Merma ${merma.motivo}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{merma.producto?.nombre ?? 'Sin producto'}</Text>
        <AppButton label={isDeleting ? '...' : 'Eliminar'} onPress={onDelete} variant="destructive" disabled={isDeleting} />
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Cantidad: {merma.cantidad}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Motivo: {merma.motivo}</Text>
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
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
