import { useCallback, useEffect, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppearance } from './theme';
import { Screen, Section } from './components';

interface PosSurfaceProps {
  onBack?: () => void;
}

/**
 * @description Displays the points of sale management surface.
 * @param {PosSurfaceProps} props - Optional back callback.
 * @returns {JSX.Element} Accessible themed POS surface.
 */
export function PosSurface({ onBack }: PosSurfaceProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <Screen title="Puntos de Venta" accessibilityLabel="Puntos de Venta">
      <Section title="Proximamente">
        <View style={styles.container}>
          <Text style={[styles.message, { color: theme.colors.secondaryLabel }]}>
            Esta seccion estara disponible proximamente.
          </Text>
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 24 },
  message: { fontSize: 17, textAlign: 'center' },
});
