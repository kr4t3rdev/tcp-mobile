import type { JSX } from 'react';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, type TextInput as TextInputType, View } from 'react-native';
import { useAppearance } from '../theme';
import { AppButton } from '../components';
import type { SessionManager } from '../session-manager';
import { SessionAuthError } from '../session-manager';
import type { AuthenticatedUser } from '../../sdks/mobile-v1/typescript/src/models';

interface LoginScreenProps {
  manager: SessionManager;
  onLogin: (user: AuthenticatedUser) => void;
  onBack: () => void;
  onRegister: () => void;
}

/**
 * @description Dedicated login screen with themed inputs, error handling, and navigation.
 * @param {LoginScreenProps} props - Session manager, success callback, and navigation.
 * @returns {JSX.Element} Themed login surface.
 */
export function LoginScreen({ manager, onLogin, onBack, onRegister }: LoginScreenProps): JSX.Element {
  const { theme } = useAppearance();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<TextInputType>(null);

  const handleLogin = () => {
    if (loading) return;
    if (!email.trim() || !password.trim()) {
      setMessage('Completa todos los campos.');
      return;
    }
    setMessage('');
    setLoading(true);
    manager.login(email.trim(), password).then((session) => {
      if (session.user) {
        onLogin(session.user);
        return;
      }
      setLoading(false);
      setMessage('No se pudo iniciar sesión. Verifica tus datos.');
    }).catch((error: unknown) => {
      setLoading(false);
      setMessage(formatLoginError(error));
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      style={styles.avoider}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Volver"
            accessibilityRole="button"
            hitSlop={12}
            onPress={onBack}
            style={styles.backButton}
          >
            <Text style={[styles.backArrow, { color: theme.colors.tint }]}>‹</Text>
          </Pressable>
        </View>

        <View style={styles.body}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.colors.label }]}>Iniciar sesión</Text>
          <Text style={[styles.subtitle, { color: theme.colors.secondaryLabel }]}>
            Ingresa tus credenciales para acceder.
          </Text>

          <View style={styles.fields}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.colors.secondaryLabel }]}>Correo electrónico</Text>
              <TextInput
                accessibilityLabel="Correo electrónico"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={setEmail}
                onSubmitEditing={() => passwordRef.current?.focus()}
                placeholder="tu@correo.com"
                placeholderTextColor={theme.colors.placeholder}
                returnKeyType="next"
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.separator,
                    color: theme.colors.label,
                  },
                ]}
                textContentType="emailAddress"
                value={email}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.colors.secondaryLabel }]}>Contraseña</Text>
              <TextInput
                ref={passwordRef}
                accessibilityLabel="Contraseña"
                autoComplete="current-password"
                onChangeText={setPassword}
                onSubmitEditing={handleLogin}
                placeholder="••••••••"
                placeholderTextColor={theme.colors.placeholder}
                returnKeyType="go"
                secureTextEntry
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.separator,
                    color: theme.colors.label,
                  },
                ]}
                textContentType="password"
                value={password}
              />
            </View>
          </View>

          {message ? (
            <Text accessibilityRole="alert" style={[styles.error, { color: theme.colors.destructive }]}>
              {message}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <AppButton label={loading ? 'Ingresando…' : 'Iniciar sesión'} onPress={handleLogin} disabled={loading} />
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.colors.secondaryLabel }]}>
            ¿No tienes cuenta?{' '}
          </Text>
          <Pressable accessibilityRole="link" hitSlop={12} onPress={onRegister} style={styles.footerLinkHit}>
            <Text style={[styles.footerLink, { color: theme.colors.tint }]}>Crear cuenta</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function formatLoginError(error: unknown): string {
  if (error instanceof SessionAuthError) {
    const { message, code } = error.info;
    return code ? `${message} (${code})` : message;
  }
  return 'No se pudo iniciar sesión. Verifica tus datos.';
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  avoider: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'space-between', paddingBottom: 24 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  backButton: {
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  backArrow: {
    fontSize: 32,
    fontWeight: '300',
  },
  body: {
    flex: 1,
    gap: 24,
    justifyContent: 'center',
    minHeight: 320,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 24,
    marginTop: -8,
  },
  fields: {
    gap: 16,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  input: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: 17,
    minHeight: 50,
    paddingHorizontal: 16,
  },
  error: {
    fontSize: 15,
    fontWeight: '500',
  },
  actions: {
    marginTop: 8,
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 16,
    paddingTop: 16,
  },
  footerText: {
    fontSize: 15,
  },
  footerLink: {
    fontSize: 15,
    fontWeight: '600',
  },
  footerLinkHit: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
  },
});
