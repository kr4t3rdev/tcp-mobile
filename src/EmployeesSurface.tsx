import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Empleado } from './employees-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface EmployeesSurfaceProps {
  api: { list(): Promise<{ items: Empleado[] }>; remove(id: string): Promise<void> };
  onSelectAttendance?: () => void;
  onSelectVacations?: () => void;
  onSelectPayroll?: () => void;
  onBack?: () => void;
}


export function EmployeesSurface({ api, onSelectAttendance, onSelectVacations, onSelectPayroll }: EmployeesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadEmpleados = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setEmpleados(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadEmpleados(); }, [loadEmpleados]);

  const filtered = useMemo(() => empleados.filter((e) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (e.nombre?.toLowerCase().includes(t)) || (e.apellido?.toLowerCase().includes(t)) || (e.cargo?.toLowerCase().includes(t));
  }), [empleados, search]);

  const activos = filtered.filter((e) => e.estado === 'ACTIVO').length;

  return (
    <Screen title="Empleados" accessibilityLabel="Empleados">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Activos" value={activos} />
        </View>
      </Section>
      <Section title="Submódulos">
        <View style={styles.submodules}>
          <AppButton label="Asistencia" onPress={() => onSelectAttendance?.()} variant="secondary" />
          <AppButton label="Vacaciones" onPress={() => onSelectVacations?.()} variant="secondary" />
          <AppButton label="Nómina" onPress={() => onSelectPayroll?.()} variant="secondary" />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar empleado" value={search} onChangeText={setSearch} placeholder="Nombre, apellido o cargo" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadEmpleados()} accessibilityLabel="Lista de empleados">
        <View style={styles.actions}>
          <AppButton label="Nuevo empleado" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadEmpleados()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay empleados para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((empleado, i) => (
          <EmpleadoRow key={empleado.empleadoId ?? `e-${i}`} empleado={empleado} />
        )) : null}
      </Section>
    </Screen>
  );
}

const EmpleadoRow = memo(function EmpleadoRow({ empleado }: { empleado: Empleado }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = empleado.estado === 'ACTIVO' ? theme.colors.success : empleado.estado === 'INACTIVO' ? theme.colors.neutral : empleado.estado === 'VACACIONES' ? theme.colors.warning : empleado.estado === 'SUSPENDIDO' ? theme.colors.destructive : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Empleado ${empleado.nombre} ${empleado.apellido}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{empleado.nombre} {empleado.apellido}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{empleado.estado}</Text></View>
      </View>
      {empleado.cargo ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Cargo: {empleado.cargo}</Text> : null}
      {empleado.telefono ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Tel: {empleado.telefono}</Text> : null}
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
