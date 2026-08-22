import { useCallback, useEffect, useState, type JSX } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DashboardApiClient } from './dashboard-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Section } from './components';

interface DashboardSurfaceProps {
  api?: DashboardApiClient;
}

export function DashboardSurface({ api }: DashboardSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const loadStats = useCallback(async () => {
    if (!api) return;
    setLoading(true); setError(null);
    try { const r = await api.getStats(); setStats(r); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadStats(); }, [loadStats]);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]} accessibilityLabel="Dashboard">
      <Text style={[styles.title, { color: theme.colors.label }]}>Dashboard</Text>
      {api ? (
        <>
          <Section title="Resumen" error={error} loading={loading} onRetry={() => void loadStats()}>
            <View style={styles.metrics}>
              <MetricCard label="Total" value={stats?.total ?? 0} />
              <MetricCard label="Pendiente" value={stats?.pendiente ?? 0} />
              <MetricCard label="Pagado" value={stats?.pagado ?? 0} />
              <MetricCard label="Vencido" value={stats?.vencido ?? 0} />
            </View>
          </Section>
          <Section title="Acciones">
            <AppButton label="Actualizar" onPress={() => void loadStats()} disabled={loading} variant="secondary" />
          </Section>
        </>
      ) : (
        <Section title="Bienvenido">
          <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Selecciona un módulo del menú para comenzar.</Text>
        </Section>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 16 },
  muted: { fontSize: 15 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
