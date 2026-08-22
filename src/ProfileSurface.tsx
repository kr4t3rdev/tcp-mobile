import type { JSX } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import type { AuthenticatedUser } from '../sdks/mobile-v1/typescript/src/models';
import { useAppearance, type Appearance } from './theme';
import { Screen, Section } from './components';

interface ProfileSurfaceProps {
  user: AuthenticatedUser;
  onLogout: () => void;
}

const appearanceOptions: Array<{ value: Appearance; label: string }> = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Sistema' },
];

/**
 * @description Provides the authenticated user profile with appearance and session controls.
 * @param {ProfileSurfaceProps} props - Session user and logout callback.
 * @returns {JSX.Element} Accessible themed profile surface.
 */
export function ProfileSurface({ user, onLogout }: ProfileSurfaceProps): JSX.Element {
  const { theme, appearance, setAppearance } = useAppearance();

  return (
    <Screen title="Perfil" accessibilityLabel="Perfil">
      <Section title="Cuenta">
        <View accessible accessibilityLabel="Cuenta de usuario" style={styles.accountRow}>
          <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{user.name ?? 'Usuario'}</Text>
          <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>{user.email}</Text>
        </View>
      </Section>

      <Section title="Apariencia">
        {appearanceOptions.map((option) => {
          const selected = option.value === appearance;
          return (
            <Pressable
              key={option.value}
              accessible
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              onPress={() => setAppearance(option.value)}
              style={styles.optionRow}
            >
              <Text style={[styles.optionLabel, { color: theme.colors.label }]}>{option.label}</Text>
              {selected ? <SymbolView name="checkmark" tintColor={theme.colors.tint} /> : null}
            </Pressable>
          );
        })}
      </Section>

      <Section title="Sesión">
        <Pressable accessible accessibilityRole="button" accessibilityLabel="Cerrar sesión" onPress={onLogout} style={styles.logoutRow}>
          <Text style={[styles.logoutLabel, { color: theme.colors.destructive }]}>Cerrar sesión</Text>
        </Pressable>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  accountRow: { gap: 2 },
  logoutLabel: { fontSize: 17, fontWeight: '600' },
  logoutRow: { justifyContent: 'center', minHeight: 44 },
  muted: { fontSize: 15 },
  optionLabel: { fontSize: 17 },
  optionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  rowTitle: { fontSize: 17, fontWeight: '600' },
});