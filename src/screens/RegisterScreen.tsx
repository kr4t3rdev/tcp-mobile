import type { JSX } from 'react';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, type TextInput as TextInputType, View } from 'react-native';
import { useAppearance } from '../theme';
import { AppButton } from '../components';
import type { SessionManager } from '../session-manager';
import { SessionAuthError } from '../session-manager';

interface RegisterScreenProps {
  manager: SessionManager;
  onBack: () => void;
  onLogin: () => void;
}

/**
 * @description User registration form with name, email, and password fields.
 * @description Creates the account through POST /auth/register (web-mirror flow:
 * inactive user pending email verification) and guides the user to login.
 * @param {RegisterScreenProps} props - Session manager and navigation callbacks.
 * @returns {JSX.Element} Themed registration surface.
 */
export function RegisterScreen({ manager, onBack, onLogin }: RegisterScreenProps): JSX.Element {
  const { theme } = useAppearance();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [succeeded, setSucceeded] = useState(false);
  const [loading, setLoading] = useState(false);
  const emailRef = useRef<TextInputType>(null);
  const passwordRef = useRef<TextInputType>(null);
  const confirmRef = useRef<TextInputType>(null);

  const handleRegister = () => {
    if (loading) return;
    if (!name.trim() || !email.trim() || !password.trim() || !confirm.trim()) {
      setMessage('Completa todos los campos.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage('Ingresa un correo electrónico válido.');
      return;
    }
    if (password !== confirm) {
      setMessage('Las contraseñas no coinciden.');
      return;
    }
    if (password.length < 8) {
      setMessage('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setMessage('');
    setSucceeded(false);
    setLoading(true);
    manager.register(name.trim(), email.trim(), password).then((result) => {
      setLoading(false);
      setSucceeded(true);
      setMessage(result.message);
    }).catch((error: unknown) => {
      setLoading(false);
      setSucceeded(false);
      setMessage(formatRegisterError(error));
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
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
          <Text accessibilityRole="header" style={[styles.title, { color: theme.colors.label }]}>Crear cuenta</Text>
          <Text style={[styles.subtitle, { color: theme.colors.secondaryLabel }]}>
            Regístrate para empezar a usar TCP Mobile.
          </Text>

          <View style={styles.fields}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.colors.secondaryLabel }]}>Nombre completo</Text>
              <TextInput
                accessibilityLabel="Nombre completo"
                autoCapitalize="words"
                autoComplete="name"
                onChangeText={setName}
                onSubmitEditing={() => emailRef.current?.focus()}
                placeholder="Juan Pérez"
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
                textContentType="name"
                value={name}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.colors.secondaryLabel }]}>Correo electrónico</Text>
              <TextInput
                ref={emailRef}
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
                autoComplete="new-password"
                onChangeText={setPassword}
                onSubmitEditing={() => confirmRef.current?.focus()}
                placeholder="Mínimo 8 caracteres"
                placeholderTextColor={theme.colors.placeholder}
                returnKeyType="next"
                secureTextEntry
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.separator,
                    color: theme.colors.label,
                  },
                ]}
                textContentType="newPassword"
                value={password}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.colors.secondaryLabel }]}>Confirmar contraseña</Text>
              <TextInput
                ref={confirmRef}
                accessibilityLabel="Confirmar contraseña"
                autoComplete="new-password"
                onChangeText={setConfirm}
                onSubmitEditing={handleRegister}
                placeholder="Repite tu contraseña"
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
                textContentType="newPassword"
                value={confirm}
              />
            </View>
          </View>

          {message ? (
            <Text
              accessibilityRole="alert"
              style={[
                styles.message,
                { color: succeeded ? theme.colors.success : theme.colors.destructive },
              ]}
            >
              {message}
            </Text>
          ) : null}

          <View style={styles.actions}>
            {succeeded ? (
              <AppButton label="Ir a iniciar sesión" onPress={onLogin} />
            ) : (
              <AppButton label={loading ? 'Creando cuenta…' : 'Crear cuenta'} onPress={handleRegister} disabled={loading} />
            )}
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.colors.secondaryLabel }]}>
            ¿Ya tienes cuenta?{' '}
          </Text>
          <Pressable accessibilityRole="link" hitSlop={12} onPress={onLogin} style={styles.footerLinkHit}>
            <Text style={[styles.footerLink, { color: theme.colors.tint }]}>Iniciar sesión</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function formatRegisterError(error: unknown): string {
  if (error instanceof SessionAuthError) {
    const { message, code } = error.info;
    return code ? `${message} (${code})` : message;
  }
  return 'No se pudo crear la cuenta. Verifica tus datos.';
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
    gap: 20,
    justifyContent: 'center',
    minHeight: 380,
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
    gap: 14,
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
  message: {
    fontSize: 15,
    fontWeight: '500',
  },
  actions: {
    marginTop: 4,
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
