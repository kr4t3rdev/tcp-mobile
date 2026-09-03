import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Oferta } from './offers-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface OffersSurfaceProps {
  api: { list(): Promise<{ items: Oferta[] }> };
  onBack?: () => void;
}


export function OffersSurface({ api }: OffersSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [ofertas, setOfertas] = useState<Oferta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadOfertas = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setOfertas(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadOfertas(); }, [loadOfertas]);

  const filtered = useMemo(() => ofertas.filter((o) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return o.numeroOferta.toLowerCase().includes(t) ||
      o.clienteNombre?.toLowerCase().includes(t) ||
      o.observaciones?.toLowerCase().includes(t);
  }), [ofertas, search]);

  return (
    <Screen title="Ofertas" accessibilityLabel="Ofertas">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Pendientes" value={filtered.filter((o) => o.estado === 'PENDIENTE').length} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar oferta" value={search} onChangeText={setSearch} placeholder="Número o cliente" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadOfertas()} accessibilityLabel="Lista de ofertas">
        <View style={styles.actions}>
          <AppButton label="Actualizar" onPress={() => void loadOfertas()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay ofertas para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((oferta, i) => (
          <OfertaRow key={oferta.ofertaId ?? `o-${i}`} oferta={oferta} />
        )) : null}
      </Section>
    </Screen>
  );
}

const OfertaRow = memo(function OfertaRow({ oferta }: { oferta: Oferta }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = oferta.estado === 'ACEPTADA' || oferta.estado === 'FACTURADA'
    ? theme.colors.success
    : oferta.estado === 'RECHAZADA'
      ? theme.colors.destructive
      : theme.colors.warning;
  return (
    <View
      accessible
      accessibilityLabel={`Oferta ${oferta.numeroOferta}, ${oferta.clienteNombre ?? 'cliente sin nombre'}, estado ${oferta.estado}, total $${oferta.total.toFixed(2)}`}
      style={styles.row}
    >
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{oferta.numeroOferta}</Text>
        <View style={[styles.badge, { backgroundColor: theme.colors.surface }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.badgeText, { color: theme.colors.label }]}>{oferta.estado}</Text>
        </View>
      </View>
      <Text style={[styles.client, { color: theme.colors.label }]}>{oferta.clienteNombre ?? 'Cliente sin nombre'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>${oferta.total.toFixed(2)}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>{new Date(oferta.fechaEmision).toLocaleDateString()}</Text>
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
  client: { fontSize: 15, fontWeight: '500' },
  badge: {
    alignItems: 'center',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  statusDot: { borderRadius: 4, height: 8, width: 8 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
