import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Plan, PlanesApiClient } from './plans-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface PlanesSurfaceProps {
  api: PlanesApiClient;
  onBack?: () => void;
}

export function PlanesSurface({ api }: PlanesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadPlanes = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setPlanes(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadPlanes(); }, [loadPlanes]);

  const filtered = useMemo(() => planes.filter((p) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (p.nombre?.toLowerCase().includes(t)) || (p.descripcion?.toLowerCase().includes(t));
  }), [planes, search]);

  const activos = filtered.filter((p) => p.estado === 'ACTIVO').length;

  return (
    <Screen title="Planes" accessibilityLabel="Planes">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Activos" value={activos} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar plan" value={search} onChangeText={setSearch} placeholder="Nombre o descripción" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadPlanes()} accessibilityLabel="Lista de planes">
        <View style={styles.actions}>
          <AppButton label="Nuevo plan" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadPlanes()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay planes para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((plan, i) => (
          <PlanRow key={plan.planId ?? `p-${i}`} plan={plan} />
        )) : null}
      </Section>
    </Screen>
  );
}

const PlanRow = memo(function PlanRow({ plan }: { plan: Plan }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = plan.estado === 'ACTIVO' ? theme.colors.success : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Plan ${plan.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{plan.nombre}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{plan.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Precio: ${plan.precio}/{plan.moneda}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Usuarios: {plan.usuariosMax} | Almacenes: {plan.almacenMax}</Text>
      {plan.features?.length ? (
        <View style={styles.features}>
          {plan.features.slice(0, 3).map((f, i) => (
            <View key={i} style={[styles.featureTag, { backgroundColor: theme.colors.card }]}>
              <Text style={[styles.featureText, { color: theme.colors.secondaryLabel }]}>{f}</Text>
            </View>
          ))}
          {plan.features.length > 3 ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>+{plan.features.length - 3} más</Text> : null}
        </View>
      ) : null}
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
  features: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  featureTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  featureText: { fontSize: 12 },
});
