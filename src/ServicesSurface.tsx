import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Servicio } from './services-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ServicesSurfaceProps {
  api: { list(): Promise<{ items: Servicio[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}

export function ServicesSurface({ api }: ServicesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadServicios = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setServicios(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadServicios(); }, [loadServicios]);

  const filtered = useMemo(() => servicios.filter((s) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (s.nombre?.toLowerCase().includes(t)) || (s.descripcion?.toLowerCase().includes(t));
  }), [servicios, search]);

  return (
    <Screen title="Servicios" accessibilityLabel="Servicios">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Activos" value={filtered.filter((s) => s.estado === 'ACTIVO').length} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar servicio" value={search} onChangeText={setSearch} placeholder="Nombre o descripción" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadServicios()} accessibilityLabel="Lista de servicios">
        <View style={styles.actions}>
          <AppButton label="Nuevo servicio" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadServicios()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay servicios para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((servicio, i) => (
          <ServicioRow key={servicio.servicioId ?? `s-${i}`} servicio={servicio} />
        )) : null}
      </Section>
    </Screen>
  );
}

const ServicioRow = memo(function ServicioRow({ servicio }: { servicio: Servicio }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = servicio.estado === 'ACTIVO' ? theme.colors.success : theme.colors.neutral;
  return (
    <View accessible accessibilityLabel={`Servicio ${servicio.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{servicio.nombre}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{servicio.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Precio: ${servicio.precio}</Text>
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
