import type { JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AccountingApiClient } from './accounting-api';
import { AppButton, Screen, Section } from './components';
import { useAppearance } from './theme';
import { useBankingSurface } from './use-banking-surface';

interface BankingSurfaceProps {
  api: AccountingApiClient;
  onBack?: () => void;
}

/**
 * @description Displays bank accounts returned by the existing accounting API.
 * @param {BankingSurfaceProps} props - Authenticated banking adapter.
 * @returns {JSX.Element} Banking account list with loading, empty, and retry states.
 */
export function BankingSurface({ api, onBack }: BankingSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const { data, error, loading, retry } = useBankingSurface(api);
  const accounts = data?.items ?? [];

  return (
    <Screen title="Bancos" accessibilityLabel="Bancos">
      {onBack ? <AppButton label="Volver a Contabilidad" onPress={onBack} variant="secondary" /> : null}
      <Section title="Cuentas" error={error} loading={loading} onRetry={retry}>
        {!loading && !error && accounts.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay cuentas bancarias para mostrar.</Text>
        ) : null}
        {!loading && !error ? accounts.map((account) => (
          <View key={account.cuentaId ?? `${account.nombreBanco}-${account.numeroCuenta}`} style={styles.row}>
            <Text style={[styles.bank, { color: theme.colors.label }]}>{account.nombreBanco ?? 'Banco sin nombre'}</Text>
            {account.numeroCuenta ? (
              <Text style={[styles.detail, { color: theme.colors.secondaryLabel }]}>Cuenta terminada en {account.numeroCuenta}</Text>
            ) : null}
            <Text style={[styles.detail, { color: theme.colors.secondaryLabel }]}>Saldo: {account.saldo ?? '—'} {account.moneda ?? ''}</Text>
          </View>
        )) : null}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bank: { fontSize: 17, fontWeight: '600' },
  detail: { fontSize: 15 },
  empty: { fontSize: 17 },
  row: { gap: 4, paddingVertical: 8 },
});
