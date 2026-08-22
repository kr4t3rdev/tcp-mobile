import type { JSX, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppearance } from '../theme';
import { AppButton } from './AppButton';

interface SectionProps {
  title: string;
  accessibilityLabel?: string;
  error?: Error | null;
  loading?: boolean;
  onRetry?: () => void;
  children: ReactNode;
}

/**
 * @description Renders an iOS inset-grouped card with states for loading, error, and retry.
 * @param {SectionProps} props - Section title, optional state, and content.
 * @returns {JSX.Element} Themed grouped section card.
 */
export function Section({ title, accessibilityLabel, error, loading, onRetry, children }: SectionProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? title}
      style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.separator }]}
    >
      <Text style={[styles.header, { color: theme.colors.secondaryLabel }]}>{title}</Text>
      {loading ? <Text accessibilityRole="text" style={[styles.loading, { color: theme.colors.label }]}>{'Cargando…'}</Text> : null}
      {error ? (
        <View style={styles.errorBox}>
          <Text accessibilityRole="alert" style={[styles.errorText, { color: theme.colors.label }]}>
            No se pudo cargar esta sección.
          </Text>
          {onRetry ? <AppButton label="Reintentar" onPress={onRetry} variant="secondary" /> : null}
        </View>
      ) : children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    gap: 12,
    padding: 16,
  },
  errorBox: { gap: 10 },
  errorText: { fontWeight: '600' },
  loading: { fontWeight: '500' },
  header: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});