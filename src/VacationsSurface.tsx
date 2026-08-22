import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Vacacion } from './vacations-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface VacationsSurfaceProps {
  api: { list(): Promise<{ items: Vacacion[] }>; approve(id: string): Promise<Vacacion>; reject(id: string, params: { motivo: string }): Promise<Vacacion> };
  onBack?: () => void;
}


export function VacationsSurface({ api }: VacationsSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [vacaciones, setVacaciones] = useState<Vacacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadVacaciones = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setVacaciones(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadVacaciones(); }, [loadVacaciones]);

  const filtered = useMemo(() => vacaciones.filter((v) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (v.empleadoNombre?.toLowerCase().includes(t)) || (v.estado?.toLowerCase().includes(t));
  }), [vacaciones, search]);

  const pendientes = filtered.filter((v) => v.estado === 'PENDIENTE').length;
  const aprobadas = filtered.filter((v) => v.estado === 'APROBADA').length;

  return (
    <Screen title="Vacaciones" accessibilityLabel="Vacaciones">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Pendientes" value={pendientes} />
          <MetricCard label="Aprobadas" value={aprobadas} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar vacación" value={search} onChangeText={setSearch} placeholder="Empleado o estado" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadVacaciones()} accessibilityLabel="Lista de vacaciones">
        <View style={styles.actions}>
          <AppButton label="Nueva solicitud" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadVacaciones()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay solicitudes de vacaciones.</Text> : null}
        {!loading && !error ? filtered.map((vacacion, i) => (
          <VacacionRow key={vacacion.vacacionId ?? `v-${i}`} vacacion={vacacion} />
        )) : null}
      </Section>
    </Screen>
  );
}

const VacacionRow = memo(function VacacionRow({ vacacion }: { vacacion: Vacacion }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = vacacion.estado === 'PENDIENTE' ? theme.colors.warning : vacacion.estado === 'APROBADA' ? theme.colors.success : vacacion.estado === 'RECHAZADA' ? theme.colors.destructive : vacacion.estado === 'EN_CURSO' ? theme.colors.tint : vacacion.estado === 'FINALIZADA' ? theme.colors.neutral : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Vacación ${vacacion.empleadoNombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{vacacion.empleadoNombre ?? 'Sin nombre'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{vacacion.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Desde: {vacacion.fechaInicio} hasta {vacacion.fechaFin}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Días: {vacacion.diasSolicitados}</Text>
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
