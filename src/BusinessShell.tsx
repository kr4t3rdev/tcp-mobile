import { useEffect, useRef, useState, type JSX, type ReactNode } from 'react';
import { Animated, BackHandler, SafeAreaView, StyleSheet, View } from 'react-native';
import type { AuthenticatedUser } from '../sdks/mobile-v1/typescript/src/models';
import type { BusinessApi } from './business-api';
import type { SalesApiClient } from './sales-api';
import type { ProductsApiClient } from './products-api';
import type { ClientsApiClient } from './clients-api';
import type { ProvidersApiClient } from './providers-api';
import type { WarehousesApiClient } from './warehouses-api';
import { BusinessDashboard } from './BusinessDashboard';
import { AccountingShell, type AccountingModule } from './AccountingShell';
import { ProfileSurface } from './ProfileSurface';
import { ProductsSurface } from './ProductsSurface';
import { ClientesSurface } from './ClientesSurface';
import { ProveedoresSurface } from './ProveedoresSurface';
import { AlmacenesSurface } from './AlmacenesSurface';
import { SalesSurface } from './SalesSurface';
import { BUSINESS_TABS, handleMobileBack, TabBar, useReduceMotion, type BusinessTab } from './navigation';
import { useAppearance } from './theme';
import type { AccountingClients } from './accounting-clients';

interface BusinessShellProps {
  businessApi: BusinessApi;
  salesApi: SalesApiClient;
  productsApi: ProductsApiClient;
  clientsApi: ClientsApiClient;
  providersApi: ProvidersApiClient;
  warehousesApi: WarehousesApiClient;
  user: AuthenticatedUser;
  onLogout: () => void;
  onSelectAccountingModule?: (module: AccountingModule) => void;
  accountingClients?: AccountingClients;
}

/**
 * @description Hosts the five authenticated business sections with a themed tab bar.
 * @param {BusinessShellProps} props - Business, sales, and clients APIs, session user, and logout.
 * @returns {JSX.Element} Safe-area shell with animated surface transitions.
 */
export function BusinessShell({
  businessApi,
  salesApi,
  productsApi,
  clientsApi,
  providersApi,
  warehousesApi,
  user,
  onLogout,
  onSelectAccountingModule,
  accountingClients,
}: BusinessShellProps): JSX.Element {
  const { theme } = useAppearance();
  const [activeTab, setActiveTab] = useState<BusinessTab>('dashboard');

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => handleMobileBack(activeTab, setActiveTab),
    );
    return () => subscription.remove();
  }, [activeTab]);

  return (
    <SafeAreaView style={[styles.shell, { backgroundColor: theme.colors.background }]}>
      <AnimatedSurface key={activeTab}>
        {activeTab === 'sales' ? (
          <SalesSurface api={salesApi} />
        ) : activeTab === 'products' ? (
          <ProductsSurface api={productsApi} />
        ) : activeTab === 'clients' ? (
          <ClientesSurface api={clientsApi} />
        ) : activeTab === 'providers' ? (
          <ProveedoresSurface api={providersApi} />
        ) : activeTab === 'warehouses' ? (
          <AlmacenesSurface api={warehousesApi} />
        ) : activeTab === 'accounting' ? (
          <AccountingShell
            bankingApi={accountingClients?.banking}
            reconciliationApi={accountingClients?.reconciliation}
            receivablesPayablesApi={accountingClients?.receivablesPayables}
            cashFinancingApi={accountingClients?.cashFinancing}
            advancesApi={accountingClients?.advances}
            exchangeApi={accountingClients?.exchange}
            paymentTypesApi={accountingClients?.paymentTypes}
            capitalApi={accountingClients?.capital}
            logsApi={accountingClients?.logs}
            onSelectModule={onSelectAccountingModule ?? (() => undefined)}
          />
        ) : activeTab === 'profile' ? (
          <ProfileSurface user={user} onLogout={onLogout} />
        ) : (
          <BusinessDashboard api={businessApi} />
        )}
      </AnimatedSurface>
      <TabBar tabs={BUSINESS_TABS} activeTab={activeTab} onSelect={setActiveTab} />
    </SafeAreaView>
  );
}

interface AnimatedSurfaceProps {
  children: ReactNode;
}

/**
 * @description Fades the surface in with a subtle rise, snapping when Reduce Motion is active.
 * @param {AnimatedSurfaceProps} props - Surface content.
 * @returns {JSX.Element} Animated surface container.
 */
function AnimatedSurface({ children }: AnimatedSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : 8)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [opacity, reduceMotion, translateY]);

  return (
    <Animated.View
      style={[styles.surface, { backgroundColor: theme.colors.background, opacity, transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  surface: { flex: 1 },
});
