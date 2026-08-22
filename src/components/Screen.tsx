import type { JSX, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppearance } from '../theme';

interface ScreenProps {
  title?: string;
  accessibilityLabel?: string;
  children: ReactNode;
}

/**
 * @description Provides the themed iOS screen shell with a large title and safe area.
 * @param {ScreenProps} props - Optional title, accessibility label, and content.
 * @returns {JSX.Element} Accessible themed screen container.
 */
export function Screen({ title, accessibilityLabel, children }: ScreenProps): JSX.Element {
  const { theme } = useAppearance();
  const label = accessibilityLabel ?? title;

  return (
    <View accessibilityLabel={label} style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {title ? <Text style={[styles.title, { color: theme.colors.label }]}>{title}</Text> : null}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { gap: 16, paddingHorizontal: 20, paddingVertical: 12 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: 0.3 },
});