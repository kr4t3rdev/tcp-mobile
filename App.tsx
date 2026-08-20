import { useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import type { AuthenticatedUser } from './sdks/mobile-v1/typescript/src/models';
import { createAppSessionManager } from './src/app-session';
import { SessionAuthError } from './src/session-manager';
import { AdminPanel } from './src/AdminPanel';
import { BusinessShell } from './src/BusinessShell';
import { createGeneratedAdminApi } from './src/admin-api';
import { createGeneratedBusinessApi } from './src/business-api';
import { createGeneratedSalesApi } from './src/sales-api';
import { createGeneratedProductsApi } from './src/products-api';
import { createGeneratedClientsApi } from './src/clients-api';
import { createGeneratedProvidersApi } from './src/providers-api';
import { createGeneratedWarehousesApi } from './src/warehouses-api';
import { createAccountingClients } from './src/accounting-clients';
import { AppButton } from './src/components';
import { AppearanceProvider, createSecureAppearanceStorage, useAppearance } from './src/theme';

/**
 * @description Provides the resolved appearance and bootstraps the reference client.
 * @returns {JSX.Element} Appearance-scoped application root.
 */
export default function App(): JSX.Element {
  return (
    <AppearanceProvider storage={createSecureAppearanceStorage()}>
      <AppRoot />
    </AppearanceProvider>
  );
}

/**
 * @description Handles session state and renders login, status, admin, or business surfaces.
 * @returns {JSX.Element} The active application surface.
 */
function AppRoot(): JSX.Element {
  const { theme } = useAppearance();
  const apiBaseUrl = String(Constants.expoConfig?.extra?.apiBaseUrl ?? '');
  const [status, setStatus] = useState<'loading' | 'signed-out' | 'signed-in' | 'error'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const manager = useMemo(() => apiBaseUrl ? createAppSessionManager(apiBaseUrl) : null, [apiBaseUrl]);
  const handleUnauthorized = useCallback(async () => {
    if (!manager) return;
    await manager.clearLocalSession();
    setCurrentUser(null);
    setStatus('signed-out');
    setMessage('La sesión ya no es válida. Inicia sesión nuevamente.');
  }, [manager]);
  const businessApi = useMemo(() => manager && apiBaseUrl
    ? createGeneratedBusinessApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized)
    : null, [apiBaseUrl, handleUnauthorized, manager]);
  const salesApi = useMemo(() => manager && apiBaseUrl
    ? createGeneratedSalesApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized)
    : null, [apiBaseUrl, handleUnauthorized, manager]);
  const productsApi = useMemo(() => manager && apiBaseUrl
    ? createGeneratedProductsApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized)
    : null, [apiBaseUrl, handleUnauthorized, manager]);
  const clientsApi = useMemo(() => manager && apiBaseUrl
    ? createGeneratedClientsApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized)
    : null, [apiBaseUrl, handleUnauthorized, manager]);
  const providersApi = useMemo(() => manager && apiBaseUrl
    ? createGeneratedProvidersApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized)
    : null, [apiBaseUrl, handleUnauthorized, manager]);
  const warehousesApi = useMemo(() => manager && apiBaseUrl
    ? createGeneratedWarehousesApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized)
    : null, [apiBaseUrl, handleUnauthorized, manager]);
  const accountingClients = useMemo(() => manager && apiBaseUrl
    ? createAccountingClients(apiBaseUrl, () => manager.getAccessToken(), handleUnauthorized)
    : null, [apiBaseUrl, handleUnauthorized, manager]);
  const adminApi = useMemo(() => manager && apiBaseUrl
    ? createGeneratedAdminApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized)
    : null, [apiBaseUrl, handleUnauthorized, manager]);
  const handleLogout = useCallback(async () => {
    if (!manager) return;
    await manager.logout();
    setCurrentUser(null);
    setEmail('');
    setPassword('');
    setStatus('signed-out');
  }, [manager]);

  useEffect(() => {
    if (!manager) {
      setStatus('error');
      setMessage('Configura EXPO_PUBLIC_API_BASE_URL para iniciar la aplicación.');
      return;
    }
    manager.restore().then((session) => {
      if (session) {
        setCurrentUser(session.user);
        setStatus('signed-in');
      } else {
        setStatus('signed-out');
      }
    }).catch(() => {
      setStatus('signed-out');
      setMessage('La sesión ya no es válida. Inicia sesión nuevamente.');
    });
  }, [manager]);

  if (status === 'loading') return <StatusScreen message="Cargando sesión…" />;
  if (status === 'error') return <StatusScreen message={message} />;
  if (status === 'signed-in' && currentUser && businessApi && salesApi && productsApi && clientsApi && providersApi && warehousesApi && adminApi && accountingClients) {
    const isAdmin = currentUser.role === 'admin' && !currentUser.tenantId;
    if (isAdmin) return <AdminPanel api={adminApi} onLogout={() => void handleLogout()} />;
    return (
      <BusinessShell
        accountingClients={accountingClients}
        businessApi={businessApi}
        salesApi={salesApi}
        productsApi={productsApi}
        clientsApi={clientsApi}
        providersApi={providersApi}
        warehousesApi={warehousesApi}
        user={currentUser}
        onLogout={() => void handleLogout()}
      />
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.colors.label }]}>TCP Mobile</Text>
        <TextInput
          accessibilityLabel="Correo electrónico"
          autoCapitalize="none"
          onChangeText={setEmail}
          placeholder="Correo electrónico"
          placeholderTextColor={theme.colors.placeholder}
          style={[styles.input, { borderColor: theme.colors.separator, color: theme.colors.label }]}
          value={email}
        />
        <TextInput
          accessibilityLabel="Contraseña"
          onChangeText={setPassword}
          placeholder="Contraseña"
          placeholderTextColor={theme.colors.placeholder}
          secureTextEntry
          style={[styles.input, { borderColor: theme.colors.separator, color: theme.colors.label }]}
          value={password}
        />
        <AppButton label="Iniciar sesión" onPress={() => {
          if (!manager) return;
          setMessage('');
          setStatus('loading');
          manager.login(email, password).then((session) => {
            setCurrentUser(session.user);
            setStatus('signed-in');
          }).catch((error: unknown) => {
            setStatus('signed-out');
            setMessage(loginErrorMessage(error));
          });
        }} />
        {message ? <Text accessibilityRole="alert" style={[styles.error, { color: theme.colors.destructive }]}>{message}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

interface StatusScreenProps {
  message: string;
}

/**
 * @description Displays a centered themed status message.
 * @param {StatusScreenProps} props - Message content.
 * @returns {JSX.Element} Status view.
 */
function StatusScreen({ message }: StatusScreenProps): JSX.Element {
  const { theme } = useAppearance();
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.status, { color: theme.colors.label }]}>{message}</Text>
      </View>
    </SafeAreaView>
  );
}

/**
 * @description Builds a user-facing login error from a session manager failure.
 * @param {unknown} error - Rejected session manager login error.
 * @returns {string} Server message with its code when available, or a safe fallback.
 */
function loginErrorMessage(error: unknown): string {
  if (error instanceof SessionAuthError) {
    const { message, code } = error.info;
    return code ? `${message} (${code})` : message;
  }
  return 'No se pudo iniciar sesión. Verifica tus datos.';
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', gap: 16, padding: 24 },
  error: { marginTop: 12 },
  input: { borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, fontSize: 17, minHeight: 44, paddingHorizontal: 12 },
  status: { fontSize: 17, textAlign: 'center' },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 12 },
});
