import { useCallback, useEffect, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppearance } from './theme';
import { Screen, Section } from './components';

interface PriceListSurfaceProps {
  onBack?: () => void;
}

/**
 * @description Displays the price list management surface.
 * @param {PriceListSurfaceProps} props - Optional back callback.
 * @returns {JSX.Element} Accessible themed price list surface.
 */
export function PriceListSurface({ onBack }: PriceListSurfaceProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <Screen title="Listado de Precio" accessibilityLabel="Listado de Precio">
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
