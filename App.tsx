import { useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import type { AuthenticatedUser } from './sdks/mobile-v1/typescript/src/models';
import { createAppSessionManager } from './src/app-session';
import { AdminPanel } from './src/AdminPanel';
import { BusinessShell } from './src/BusinessShell';
import { WelcomeScreen, LoginScreen, RegisterScreen } from './src/screens';
import { createGeneratedAdminApi } from './src/admin-api';
import { createGeneratedBusinessApi } from './src/business-api';
import { createGeneratedSalesApi } from './src/sales-api';
import { createGeneratedProductsApi } from './src/products-api';
import { createGeneratedClientsApi } from './src/clients-api';
import { createGeneratedProvidersApi } from './src/providers-api';
import { createGeneratedWarehousesApi } from './src/warehouses-api';
import { createCategoriesApiClient } from './src/categories-api';
import { createUnitsApiClient } from './src/units-api';
import { createTransfersApiClient } from './src/transfers-api';
import { createMermasApiClient } from './src/mermas-api';
import { createComprasApiClient } from './src/purchases-api';
import { createFacturasApiClient } from './src/invoicing-api';
import { createOfertasApiClient } from './src/offers-api';
import { createServiciosApiClient } from './src/services-api';
import { createContratosApiClient } from './src/contracts-api';
import { createEmpleadosApiClient } from './src/employees-api';
import { createAsistenciaApiClient } from './src/attendance-api';
import { createVacacionesApiClient } from './src/vacations-api';
import { createNominaApiClient } from './src/payroll-api';
import { createGastosApiClient } from './src/expenses-api';
import { createConceptosGastoApiClient } from './src/expense-concepts-api';
import { createProduccionApiClient } from './src/production-api';
import { createCuentasBancariasApiClient } from './src/bank-accounts-api';
import { createCuentasXCobrarApiClient } from './src/accounts-receivable-api';
import { createCuentasXPagarApiClient } from './src/accounts-payable-api';
import { createExchangeConverterApiClient } from './src/exchange-converter-api';
import { createAnticiposApiClient } from './src/advances-api';
import { createCompanyApiClient } from './src/company-api';
import { createGeneratedUsersApi } from './src/users-api';
import { createReferidosApiClient } from './src/referrals-api';
import { createGeneratedLicensesApi } from './src/licenses-api';
import { createPlanesApiClient } from './src/plans-api';
import { createGeneratedDashboardApi } from './src/dashboard-api';
import { createAccountingClients } from './src/accounting-clients';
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
  const [authScreen, setAuthScreen] = useState<'welcome' | 'login' | 'register'>('welcome');
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const manager = useMemo(() => apiBaseUrl ? createAppSessionManager(apiBaseUrl) : null, [apiBaseUrl]);
  const handleUnauthorized = useCallback(async () => {
    if (!manager) return;
    await manager.clearLocalSession();
    setCurrentUser(null);
    setStatus('signed-out');
    setAuthScreen('welcome');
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
  const getTokenAsync = useCallback(async () => manager?.getAccessToken() ?? '', [manager]);
  const refreshOnUnauthorized = useCallback(async () => { await manager?.refresh(); }, [manager]);
  const httpOptions = useMemo(() => ({
    refreshOnUnauthorized,
    retry: { maxAttempts: 3 },
  }), [refreshOnUnauthorized]);
  const categoriesApi = useMemo(() => manager && apiBaseUrl ? createCategoriesApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const unitsApi = useMemo(() => manager && apiBaseUrl ? createUnitsApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const transfersApi = useMemo(() => manager && apiBaseUrl ? createTransfersApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const mermasApi = useMemo(() => manager && apiBaseUrl ? createMermasApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const comprasApi = useMemo(() => manager && apiBaseUrl ? createComprasApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const facturasApi = useMemo(() => manager && apiBaseUrl
    ? createFacturasApiClient(
      apiBaseUrl,
      getTokenAsync,
      undefined,
      handleUnauthorized,
      httpOptions,
    )
    : null, [apiBaseUrl, manager, getTokenAsync, handleUnauthorized, httpOptions]);
  const ofertasApi = useMemo(() => manager && apiBaseUrl
    ? createOfertasApiClient(
      apiBaseUrl,
      getTokenAsync,
      undefined,
      handleUnauthorized,
      httpOptions,
    )
    : null, [apiBaseUrl, manager, getTokenAsync, handleUnauthorized, httpOptions]);
  const serviciosApi = useMemo(() => manager && apiBaseUrl ? createServiciosApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const contratosApi = useMemo(() => manager && apiBaseUrl ? createContratosApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const empleadosApi = useMemo(() => manager && apiBaseUrl ? createEmpleadosApiClient(apiBaseUrl, getTokenAsync, undefined, undefined, httpOptions) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const asistenciaApi = useMemo(() => manager && apiBaseUrl ? createAsistenciaApiClient(apiBaseUrl, getTokenAsync, undefined, undefined, httpOptions) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const vacacionesApi = useMemo(() => manager && apiBaseUrl ? createVacacionesApiClient(apiBaseUrl, getTokenAsync, undefined, undefined, httpOptions) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const nominaApi = useMemo(() => manager && apiBaseUrl ? createNominaApiClient(apiBaseUrl, getTokenAsync, undefined, undefined, httpOptions) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const gastosApi = useMemo(() => manager && apiBaseUrl ? createGastosApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync]);
  const conceptosGastoApi = useMemo(() => manager && apiBaseUrl ? createConceptosGastoApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync]);
  const produccionApi = useMemo(() => manager && apiBaseUrl ? createProduccionApiClient(apiBaseUrl, getTokenAsync, undefined, undefined, httpOptions) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const bankAccountsApi = useMemo(() => manager && apiBaseUrl ? createCuentasBancariasApiClient(apiBaseUrl, () => manager.getAccessToken()) : null, [apiBaseUrl, manager]);
  const accountsReceivableApi = useMemo(() => manager && apiBaseUrl ? createCuentasXCobrarApiClient(apiBaseUrl, () => manager.getAccessToken()) : null, [apiBaseUrl, manager]);
  const accountsPayableApi = useMemo(() => manager && apiBaseUrl ? createCuentasXPagarApiClient(apiBaseUrl, () => manager.getAccessToken()) : null, [apiBaseUrl, manager]);
  const exchangeApi = useMemo(() => manager && apiBaseUrl ? createExchangeConverterApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync]);
  const advancesApi = useMemo(() => manager && apiBaseUrl ? createAnticiposApiClient(apiBaseUrl, () => manager.getAccessToken()) : null, [apiBaseUrl, manager]);
  const companyApi = useMemo(() => manager && apiBaseUrl ? createCompanyApiClient(apiBaseUrl, getTokenAsync, undefined, undefined, httpOptions) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const usersApi = useMemo(() => manager && apiBaseUrl ? createGeneratedUsersApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized) : null, [apiBaseUrl, manager, handleUnauthorized]);
  const referralsApi = useMemo(() => manager && apiBaseUrl ? createReferidosApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync]);
  const licensesApi = useMemo(() => manager && apiBaseUrl ? createGeneratedLicensesApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized) : null, [apiBaseUrl, manager, handleUnauthorized]);
  const plansApi = useMemo(() => manager && apiBaseUrl ? createPlanesApiClient(apiBaseUrl, getTokenAsync) : null, [apiBaseUrl, manager, getTokenAsync, httpOptions]);
  const dashboardApi = useMemo(() => manager && apiBaseUrl ? createGeneratedDashboardApi(apiBaseUrl, () => manager.getAccessToken(), undefined, handleUnauthorized) : null, [apiBaseUrl, manager, handleUnauthorized]);
  const handleLogout = useCallback(async () => {
    if (!manager) return;
    await manager.logout();
    setCurrentUser(null);
    setAuthScreen('welcome');
    setStatus('signed-out');
  }, [manager]);

  useEffect(() => {
    if (!manager) {
      setStatus('error');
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
    });
  }, [manager]);

  if (status === 'loading') return <StatusScreen message="Cargando sesión…" />;
  if (status === 'error') return <StatusScreen message="Configura EXPO_PUBLIC_API_BASE_URL para iniciar la aplicación." />;
  if (status === 'signed-in' && currentUser && businessApi && salesApi && productsApi && clientsApi && providersApi && warehousesApi && adminApi && accountingClients
    && categoriesApi && unitsApi && transfersApi && mermasApi && comprasApi && facturasApi && ofertasApi && serviciosApi && contratosApi
    && empleadosApi && asistenciaApi && vacacionesApi && nominaApi && gastosApi && conceptosGastoApi && produccionApi
    && bankAccountsApi && accountsReceivableApi && accountsPayableApi && exchangeApi && advancesApi
    && companyApi && usersApi && referralsApi && licensesApi && plansApi && dashboardApi) {
    const isAdmin = currentUser.role === 'admin' && !currentUser.tenantId;
    if (isAdmin) return <AdminPanel api={adminApi} onLogout={() => void handleLogout()} />;
    return (
      <BusinessShell
        businessApi={businessApi}
        salesApi={salesApi}
        productsApi={productsApi}
        clientsApi={clientsApi}
        providersApi={providersApi}
        warehousesApi={warehousesApi}
        categoriesApi={categoriesApi}
        unitsApi={unitsApi}
        transfersApi={transfersApi}
        mermasApi={mermasApi}
        comprasApi={comprasApi}
        facturasApi={facturasApi}
        ofertasApi={ofertasApi}
        serviciosApi={serviciosApi}
        contratosApi={contratosApi}
        empleadosApi={empleadosApi}
        asistenciaApi={asistenciaApi}
        vacacionesApi={vacacionesApi}
        nominaApi={nominaApi}
        gastosApi={gastosApi}
        conceptosGastoApi={conceptosGastoApi}
        produccionApi={produccionApi}
        bankAccountsApi={bankAccountsApi}
        accountsReceivableApi={accountsReceivableApi}
        accountsPayableApi={accountsPayableApi}
        exchangeApi={exchangeApi}
        advancesApi={advancesApi}
        companyApi={companyApi}
        usersApi={usersApi}
        referralsApi={referralsApi}
        licensesApi={licensesApi}
        plansApi={plansApi}
        dashboardApi={dashboardApi}
        user={currentUser}
        onLogout={() => void handleLogout()}
      />
    );
  }

  if (authScreen === 'login' && manager) {
    return (
      <LoginScreen
        manager={manager}
        onLogin={(user) => {
          setCurrentUser(user);
          setStatus('signed-in');
        }}
        onBack={() => setAuthScreen('welcome')}
        onRegister={() => setAuthScreen('register')}
      />
    );
  }

  if (authScreen === 'register' && manager) {
    return (
      <RegisterScreen
        manager={manager}
        onBack={() => setAuthScreen('welcome')}
        onLogin={() => setAuthScreen('login')}
      />
    );
  }

  return (
    <WelcomeScreen
      onLogin={() => setAuthScreen('login')}
      onRegister={() => setAuthScreen('register')}
    />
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', gap: 16, padding: 24 },
  status: { fontSize: 17, textAlign: 'center' },
});
