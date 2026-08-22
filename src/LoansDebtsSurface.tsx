import type { JSX } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { CashFinancingApiClient } from './cash-financing-api';
import { AppButton, Screen, Section } from './components';
import { useAppearance } from './theme';
import { useLoansDebtsSurface } from './use-loans-debts-surface';

interface LoansDebtsSurfaceProps {
  api: CashFinancingApiClient;
  onBack?: () => void;
}

/**
 * @description Displays existing cash loans and debts without adding financing rules.
 * @param {LoansDebtsSurfaceProps} props - Financing adapter and optional back action.
 * @returns {JSX.Element} Loans and debts surface.
 */
export function LoansDebtsSurface({ api, onBack }: LoansDebtsSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const { data, error, loading, retry } = useLoansDebtsSurface(api);
  const loansCount = data?.loans.items.length ?? 0;
  const debtsCount = data?.debts.items.length ?? 0;

  return (
    <Screen title="Préstamos y deudas" accessibilityLabel="Préstamos y deudas">
      {onBack ? <AppButton label="Volver a Contabilidad" onPress={onBack} variant="secondary" /> : null}
      <Section title="Resumen" error={error} loading={loading} onRetry={retry}>
        {!loading && !error && loansCount + debtsCount === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay préstamos o deudas para mostrar.</Text>
        ) : null}
        {!loading && !error && data ? (
          <>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Préstamos: {loansCount}</Text>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Deudas: {debtsCount}</Text>
            <Text style={[styles.metric, { color: theme.colors.secondaryLabel }]}>Pendiente en préstamos: {data.loanStats.pendiente ?? '—'}</Text>
            <Text style={[styles.metric, { color: theme.colors.secondaryLabel }]}>Pendiente en deudas: {data.debtStats.pendiente ?? '—'}</Text>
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
