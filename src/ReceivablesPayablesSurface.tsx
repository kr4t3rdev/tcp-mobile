import type { JSX } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { ReceivablesPayablesApiClient } from './receivables-payables-api';
import { AppButton, Screen, Section } from './components';
import { useAppearance } from './theme';
import { useReceivablesPayablesSurface } from './use-receivables-payables-surface';

interface ReceivablesPayablesSurfaceProps {
  api: ReceivablesPayablesApiClient;
  onBack?: () => void;
}

/**
 * @description Displays existing receivable, payable, and metric data without duplicating accounting rules.
 * @param {ReceivablesPayablesSurfaceProps} props - Accounts adapter and optional back action.
 * @returns {JSX.Element} Accounts receivable/payable surface.
 */
export function ReceivablesPayablesSurface({ api, onBack }: ReceivablesPayablesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const { data, error, loading, retry } = useReceivablesPayablesSurface(api);
  const receivablesCount = data?.receivables.items.length ?? 0;
  const payablesCount = data?.payables.items.length ?? 0;
  const total = receivablesCount + payablesCount;

  return (
    <Screen title="Cuentas por cobrar y pagar" accessibilityLabel="Cuentas por cobrar y pagar">
      {onBack ? <AppButton label="Volver a Contabilidad" onPress={onBack} variant="secondary" /> : null}
      <Section title="Resumen" error={error} loading={loading} onRetry={retry}>
        {!loading && !error && total === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay cuentas por cobrar o pagar para mostrar.</Text>
        ) : null}
        {!loading && !error && data ? (
          <>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Cuentas por cobrar: {receivablesCount}</Text>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Cuentas por pagar: {payablesCount}</Text>
            <Text style={[styles.metric, { color: theme.colors.secondaryLabel }]}>Pendiente: {data.metrics.pendiente ?? '—'}</Text>
          </>
        ) : null}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 17 },
  metric: { fontSize: 17 },
});
