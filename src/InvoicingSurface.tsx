import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Factura } from './invoicing-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface InvoicingSurfaceProps {
  api: { list(): Promise<{ items: Factura[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}


export function InvoicingSurface({ api }: InvoicingSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadFacturas = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setFacturas(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadFacturas(); }, [loadFacturas]);

  const filtered = useMemo(() => facturas.filter((f) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (f.cliente?.nombre?.toLowerCase().includes(t)) || (f.descripcion?.toLowerCase().includes(t));
  }), [facturas, search]);

  const pendienteTotal = filtered.filter((f) => f.estado === 'PENDIENTE').reduce((s, f) => s + f.monto, 0);
  const pagadaTotal = filtered.filter((f) => f.estado === 'PAGADA').reduce((s, f) => s + f.monto, 0);

  return (
    <Screen title="Facturación" accessibilityLabel="Facturación">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Pendiente" value={`$${pendienteTotal.toFixed(2)}`} />
          <MetricCard label="Pagada" value={`$${pagadaTotal.toFixed(2)}`} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar factura" value={search} onChangeText={setSearch} placeholder="Cliente o descripción" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadFacturas()} accessibilityLabel="Lista de facturas">
        <View style={styles.actions}>
          <AppButton label="Nueva factura" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadFacturas()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay facturas para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((factura, i) => (
          <FacturaRow key={factura.facturaId ?? `f-${i}`} factura={factura} />
        )) : null}
      </Section>
    </Screen>
  );
}

const FacturaRow = memo(function FacturaRow({ factura }: { factura: Factura }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = factura.estado === 'PENDIENTE' ? theme.colors.warning : factura.estado === 'PAGADA' ? theme.colors.success : factura.estado === 'VENCIDA' ? theme.colors.destructive : factura.estado === 'CANCELADA' ? theme.colors.neutral : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Factura ${factura.facturaId}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{factura.cliente?.nombre ?? 'Sin cliente'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{factura.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Monto: ${factura.monto}</Text>
      {factura.fechaVencimiento ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Vence: {factura.fechaVencimiento}</Text> : null}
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
