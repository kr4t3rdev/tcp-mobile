import { useMemo, type JSX } from 'react';
import { StyleSheet, Text } from 'react-native';
import { AppButton, Screen, Section } from './components';
import { useAppearance } from './theme';
import { useConfigurationSurface, type ConfigurationSurfaceProps } from './use-configuration-surface';

interface Props extends ConfigurationSurfaceProps {
  onBack?: () => void;
}

/**
 * @description Displays existing accounting configuration, capital, and log reads.
 * @param {Props} props - Existing accounting clients and optional back action.
 * @returns {JSX.Element} Accounting configuration surface.
 */
export function ConfigurationSurface({ onBack, ...clients }: Props): JSX.Element {
  const { theme } = useAppearance();
  const stableClients = useMemo(() => clients, [
    clients.exchange,
    clients.paymentTypes,
    clients.capital,
    clients.logs,
  ]);
  const { data, error, loading, retry } = useConfigurationSurface(stableClients);
  const counts = data ? {
    currencies: data.currencies.items?.length ?? 0,
    rates: data.rates.items?.length ?? 0,
    paymentTypes: data.paymentTypes.items.length,
    capital: data.capital.items.length,
    logs: data.logs.items.length,
  } : null;
  const total = counts ? Object.values(counts).reduce((sum, value) => sum + value, 0) : 0;

  return (
    <Screen title="Configuración" accessibilityLabel="Configuración">
      {onBack ? <AppButton label="Volver a Contabilidad" onPress={onBack} variant="secondary" /> : null}
      <Section title="Configuración contable" error={error} loading={loading} onRetry={retry}>
        {!loading && !error && total === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay datos de configuración para mostrar.</Text>
        ) : null}
        {!loading && !error && counts ? (
          <>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Monedas: {counts.currencies}</Text>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Tasas de cambio: {counts.rates}</Text>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Tipos de pago: {counts.paymentTypes}</Text>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Inyecciones de capital: {counts.capital}</Text>
            <Text style={[styles.metric, { color: theme.colors.label }]}>Logs contables: {counts.logs}</Text>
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
