import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Licencia } from './licenses-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface LicenciasSurfaceProps {
  api: { list(): Promise<{ items: Licencia[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}

const ESTADO_COLORS: Record<string, string> = { ACTIVA: '#34c759', SUSPENDIDA: '#ff9500', VENCIDA: '#ff3b30', REVOCADA: '#8e8e93' };

export function LicenciasSurface({ api }: LicenciasSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [licencias, setLicencias] = useState<Licencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadLicencias = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setLicencias(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadLicencias(); }, [loadLicencias]);

  const filtered = useMemo(() => licencias.filter((l) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (l.tenantNombre?.toLowerCase().includes(t)) || (l.planNombre?.toLowerCase().includes(t));
  }), [licencias, search]);

  const activas = filtered.filter((l) => l.estado === 'ACTIVA').length;

  return (
    <Screen title="Licencias" accessibilityLabel="Licencias">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Activas" value={activas} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar licencia" value={search} onChangeText={setSearch} placeholder="Tenant o plan" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadLicencias()} accessibilityLabel="Lista de licencias">
        <View style={styles.actions}>
          <AppButton label="Nueva licencia" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadLicencias()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay licencias para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((licencia, i) => (
          <LicenciaRow key={licencia.licenciaId ?? `l-${i}`} licencia={licencia} />
        )) : null}
      </Section>
    </Screen>
  );
}

const LicenciaRow = memo(function LicenciaRow({ licencia }: { licencia: Licencia }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = ESTADO_COLORS[licencia.estado] ?? theme.colors.secondaryLabel;
  const uso = licencia.usuariosMax > 0 ? (licencia.usuariosActivos / licencia.usuariosMax) * 100 : 0;
  return (
    <View accessible accessibilityLabel={`Licencia ${licencia.tenantNombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{licencia.tenantNombre ?? 'Sin tenant'}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={styles.badgeText}>{licencia.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Plan: {licencia.planNombre ?? '-'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Usuarios: {licencia.usuariosActivos}/{licencia.usuariosMax}</Text>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${Math.min(uso, 100)}%`, backgroundColor: statusColor }]} />
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Vence: {licencia.fechaFin}</Text>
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
  progressBar: { height: 6, backgroundColor: '#e5e5ea', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
});
