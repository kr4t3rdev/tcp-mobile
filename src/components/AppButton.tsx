import type { JSX } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useAppearance } from '../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
}

/**
 * @description Renders an iOS-styled action button with themed variants.
 * @param {AppButtonProps} props - Label, press handler, disabled state, and variant.
 * @returns {JSX.Element} Accessible action button.
 */
export function AppButton({ label, onPress, disabled = false, variant = 'primary' }: AppButtonProps): JSX.Element {
  const { theme } = useAppearance();
  const backgroundColor = variant === 'primary' ? theme.colors.tint : variant === 'destructive' ? theme.colors.destructive : theme.colors.surface;
  const foreground = variant === 'secondary' ? theme.colors.tint : theme.colors.onTint;

  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      hitSlop={6}
      onPress={() => {
        if (!disabled) onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, opacity: disabled ? 0.5 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={[styles.label, { color: foreground }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 20,
  },
  label: { fontSize: 17, fontWeight: '600' },
});