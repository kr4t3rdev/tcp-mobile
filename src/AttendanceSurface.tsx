import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Asistencia } from './attendance-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface AttendanceSurfaceProps {
  api: { list(): Promise<{ items: Asistencia[] }>; registerEntrada(params: any): Promise<Asistencia>; registerSalida(id: string, params: any): Promise<Asistencia> };
  onBack?: () => void;
}

const ESTADO_COLORS: Record<string, string> = { PRESENTE: '#34c759', TARDE: '#ff9500', AUSENTE: '#ff3b30', PERMISO: '#007aff' };

export function AttendanceSurface({ api }: AttendanceSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [asistencias, setAsistencias] = useState<Asistencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadAsistencias = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setAsistencias(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadAsistencias(); }, [loadAsistencias]);

  const filtered = useMemo(() => asistencias.filter((a) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (a.empleadoNombre?.toLowerCase().includes(t)) || (a.estado?.toLowerCase().includes(t));
  }), [asistencias, search]);

  const presentes = filtered.filter((a) => a.estado === 'PRESENTE').length;
  const tarde = filtered.filter((a) => a.estado === 'TARDE').length;

  return (
    <Screen title="Asistencia" accessibilityLabel="Asistencia">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Hoy" value={filtered.length} />
          <MetricCard label="Presentes" value={presentes} />
          <MetricCard label="Tardes" value={tarde} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar asistencia" value={search} onChangeText={setSearch} placeholder="Empleado o estado" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadAsistencias()} accessibilityLabel="Lista de asistencia">
        <View style={styles.actions}>
          <AppButton label="Registrar entrada" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadAsistencias()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay registros de asistencia.</Text> : null}
        {!loading && !error ? filtered.map((asistencia, i) => (
          <AsistenciaRow key={asistencia.asistenciaId ?? `a-${i}`} asistencia={asistencia} />
        )) : null}
      </Section>
    </Screen>
  );
}

const AsistenciaRow = memo(function AsistenciaRow({ asistencia }: { asistencia: Asistencia }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = ESTADO_COLORS[asistencia.estado] ?? theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Asistencia ${asistencia.empleadoNombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{asistencia.empleadoNombre ?? 'Sin nombre'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={styles.badgeText}>{asistencia.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Entrada: {asistencia.horaEntrada}</Text>
      {asistencia.horaSalida ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Salida: {asistencia.horaSalida}</Text> : null}
      {asistencia.horasTrabajadas ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Horas: {asistencia.horasTrabajadas}</Text> : null}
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
