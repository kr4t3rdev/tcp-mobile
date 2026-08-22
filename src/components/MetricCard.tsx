import type { JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppearance } from '../theme';

interface MetricCardProps {
  label: string;
  value?: number | string;
}

/**
 * @description Displays a large operational metric with a secondary label.
 * @param {MetricCardProps} props - Metric label and optional numeric value.
 * @returns {JSX.Element} Accessible metric card.
 */
export function MetricCard({ label, value }: MetricCardProps): JSX.Element {
  const { theme } = useAppearance();
  const displayed = value ?? '—';

  return (
    <View accessible accessibilityLabel={`${label}: ${displayed}`} style={styles.card}>
      <Text style={[styles.value, { color: theme.colors.label }]}>{displayed}</Text>
      <Text style={[styles.label, { color: theme.colors.secondaryLabel }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, minWidth: '44%' },
  value: { fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { fontSize: 13, fontWeight: '500' },
});