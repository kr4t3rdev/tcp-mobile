import type { JSX } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { ReconciliationApiClient } from './reconciliation-api';
import { AppButton, Screen, Section } from './components';
import { useAppearance } from './theme';
import { useReconciliationSurface } from './use-reconciliation-surface';

interface ReconciliationSurfaceProps {
  api: ReconciliationApiClient;
  onBack?: () => void;
}

/**
 * @description Displays the existing sales, services, and expenses reconciliation streams.
 * @param {ReconciliationSurfaceProps} props - Authenticated reconciliation adapter.
 * @returns {JSX.Element} Reconciliation summary with loading, empty, and retry states.
 */
export function ReconciliationSurface({ api, onBack }: ReconciliationSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const { data, error, loading, retry } = useReconciliationSurface(api);
  const salesCount = data?.sales.items.length ?? 0;
  const servicesCount = data?.services.items.length ?? 0;
  const expensesCount = data?.expenses.items.length ?? 0;
  const total = salesCount + servicesCount + expensesCount;

  return (
    <Screen title="Reconciliaciones" accessibilityLabel="Reconciliaciones">
      {onBack ? <AppButton label="Volver a Contabilidad" onPress={onBack} variant="secondary" /> : null}
      <Section title="Resumen" error={error} loading={loading} onRetry={retry}>
        {!loading && !error && total === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay reconciliaciones para mostrar.</Text>
        ) : null}
        {!loading && !error && total > 0 ? (
          <Text style={[styles.summary, { color: theme.colors.label }]}>Total reconciliado: {total}</Text>
        ) : null}
      </Section>
      {!loading && !error ? (
        <>
          <Section title="Ventas">
            <Text style={[styles.count, { color: theme.colors.label }]}>Ventas reconciliadas: {salesCount}</Text>
          </Section>
          <Section title="Servicios">
            <Text style={[styles.count, { color: theme.colors.label }]}>Servicios reconciliados: {servicesCount}</Text>
          </Section>
          <Section title="Gastos">
            <Text style={[styles.count, { color: theme.colors.label }]}>Gastos reconciliados: {expensesCount}</Text>
          </Section>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  count: { fontSize: 17 },
  empty: { fontSize: 17 },
  summary: { fontSize: 17, fontWeight: '600' },
});
