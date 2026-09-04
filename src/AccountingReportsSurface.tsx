import { useCallback, useEffect, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AccountingReportsApiClient } from './accounting-reports-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section } from './components';

interface AccountingReportsSurfaceProps {
  api: AccountingReportsApiClient;
  onBack?: () => void;
}

/**
 * @description Displays the accounting summary report for the tenant (totales, cobranzas, pagos).
 * @param {AccountingReportsSurfaceProps} props - Api adapter and optional back callback.
 * @returns {JSX.Element} Summary metrics surface.
 */
export function AccountingReportsSurface({ api, onBack }: AccountingReportsSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [resumen, setResumen] = useState<{ totales?: { total?: number; pendiente?: number; pagado?: number; vencido?: number } } | null>(null);
  const [movements, setMovements] = useState<{ items?: unknown[] } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sum, mov] = await Promise.all([
        api.summary({}),
        api.movements({ limit: 50 }),
      ]);
      setResumen(sum as any);
      setMovements(mov as any);
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Error de conexión'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { void load(); }, [load]);

  return (
    <Screen title="Reportes contables" accessibilityLabel="Reportes contables">
      {onBack ? <AppButton label="Volver" onPress={onBack} variant="secondary" /> : null}
      <Section title="Resumen" error={error} loading={loading} onRetry={() => void load()} accessibilityLabel="Resumen contable">
        {!loading && !error && resumen ? (
          <View style={styles.metrics}>
            <MetricCard label="Total" value={`$${(resumen.totales?.total ?? 0).toFixed(2)}`} />
            <MetricCard label="Pendiente" value={`$${(resumen.totales?.pendiente ?? 0).toFixed(2)}`} />
            <MetricCard label="Pagado" value={`$${(resumen.totales?.pagado ?? 0).toFixed(2)}`} />
            <MetricCard label="Vencido" value={`$${(resumen.totales?.vencido ?? 0).toFixed(2)}`} />
          </View>
        ) : null}
      </Section>
      <Section title="Movimientos" error={error} loading={loading} onRetry={() => void load()} accessibilityLabel="Movimientos contables">
        {!loading && !error && movements ? (
          <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
            Movimientos registrados: {movements.items?.length ?? 0}
          </Text>
        ) : null}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  muted: { fontSize: 15 },
});