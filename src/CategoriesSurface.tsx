import { type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppearance } from './theme';
import { Screen, Section } from './components';

interface CategoriesSurfaceProps {
  onBack?: () => void;
}

/**
 * @description Displays the categories management surface.
 * @param {CategoriesSurfaceProps} props - Optional back callback.
 * @returns {JSX.Element} Accessible themed categories surface.
 */
export function CategoriesSurface({ onBack }: CategoriesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <Screen title="Categorias" accessibilityLabel="Categorias">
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
