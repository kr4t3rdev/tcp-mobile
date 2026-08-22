import type { JSX } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppearance } from '../theme';

interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'decimal-pad';
  placeholder?: string;
}

/**
 * @description Renders a themed labeled input with an iOS rounded-rect style.
 * @param {TextFieldProps} props - Input label, value, and change handler.
 * @returns {JSX.Element} Accessible text field.
 */
export function TextField({ label, value, onChangeText, keyboardType = 'default', placeholder }: TextFieldProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.colors.secondaryLabel }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.placeholder}
        style={[
          styles.input,
          { backgroundColor: theme.colors.background, borderColor: theme.colors.separator, color: theme.colors.label },
        ]}
        value={value}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500' },
  input: {
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: 17,
    minHeight: 44,
    paddingHorizontal: 12,
  },
});