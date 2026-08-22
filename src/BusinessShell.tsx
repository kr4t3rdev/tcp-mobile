import { useEffect, useRef, useState, type JSX, type ReactNode } from 'react';
import { Animated, BackHandler, SafeAreaView, StyleSheet, View } from 'react-native';
import type { AuthenticatedUser } from '../sdks/mobile-v1/typescript/src/models';
import type { BusinessApi } from './business-api';
import type { SalesApiClient } from './sales-api';
import type { ProductsApiClient } from './products-api';
import type { ClientsApiClient } from './clients-api';
import type { ProvidersApiClient } from './providers-api';
import type { WarehousesApiClient } from './warehouses-api';
import type { CategoriesApiClient } from './categories-api';
import type { UnitsApiClient } from './units-api';
import type { TransfersApiClient } from './transfers-api';
import type { MermasApiClient } from './mermas-api';
import type { ComprasApiClient } from './purchases-api';
import type { FacturasApiClient } from './invoicing-api';
import type { OfertasApiClient } from './offers-api';
import type { ServiciosApiClient } from './services-api';
import type { ContratosApiClient } from './contracts-api';
import type { EmpleadosApiClient } from './employees-api';
import type { AsistenciaApiClient } from './attendance-api';
import type { VacacionesApiClient } from './vacations-api';
import type { NominaApiClient } from './payroll-api';
import type { GastosApiClient } from './expenses-api';
import type { ConceptosGastoApiClient } from './expense-concepts-api';
import type { ProduccionApiClient } from './production-api';
import type { MiEmpresaApiClient } from './company-api';
import type { UsuariosApiClient } from './users-api';
import type { ReferidosApiClient } from './referrals-api';
import type { LicenciasApiClient } from './licenses-api';
import type { PlanesApiClient } from './plans-api';
import type { CuentasBancariasApiClient } from './bank-accounts-api';
import type { CuentasXCobrarApiClient } from './accounts-receivable-api';
import type { CuentasXPagarApiClient } from './accounts-payable-api';
import type { ExchangeConverterApiClient } from './exchange-converter-api';
import type { AnticiposApiClient } from './advances-api';
import type { DashboardApiClient } from './dashboard-api';
import { DashboardSurface } from './DashboardSurface';
import { GestionSurface } from './GestionSurface';
import { AccionesSurface } from './AccionesSurface';
import { ContabilidadSurface } from './ContabilidadSurface';
import { ConfiguracionSurface } from './ConfiguracionSurface';
import { ProductsSurface } from './ProductsSurface';
import { ClientesSurface } from './ClientesSurface';
import { ProveedoresSurface } from './ProveedoresSurface';
import { AlmacenesSurface } from './AlmacenesSurface';
import { CategoriesSurface } from './CategoriesSurface';
import { UnitsSurface } from './UnitsSurface';
import { PriceListSurface } from './PriceListSurface';
import { PosSurface } from './PosSurface';
import { TransfersSurface } from './TransfersSurface';
import { MermasSurface } from './MermasSurface';
import { PurchasesSurface } from './PurchasesSurface';
import { InvoicingSurface } from './InvoicingSurface';
import { OffersSurface } from './OffersSurface';
import { ServicesSurface } from './ServicesSurface';
import { ContractsSurface } from './ContractsSurface';
import { SalesSurface } from './SalesSurface';
import { EmployeesSurface } from './EmployeesSurface';
import { AttendanceSurface } from './AttendanceSurface';
import { VacationsSurface } from './VacationsSurface';
import { PayrollSurface } from './PayrollSurface';
import { ExpensesSurface } from './ExpensesSurface';
import { ExpenseConceptsSurface } from './ExpenseConceptsSurface';
import { ProductionSurface } from './ProductionSurface';
import { BankAccountsSurface } from './BankAccountsSurface';
import { ExchangeSurface } from './ExchangeSurface';
import { AdvancesSurface } from './AdvancesSurface';
import { MiEmpresaSurface } from './MiEmpresaSurface';
import { UsuariosSurface } from './UsuariosSurface';
import { ReferidosSurface } from './ReferidosSurface';
import { LicenciasSurface } from './LicenciasSurface';
import { PlanesSurface } from './PlanesSurface';
import { BUSINESS_TABS, handleMobileBack, handleGestionBack, handleAccionesBack, TabBar, useReduceMotion, type BusinessTab } from './navigation';
import { useAppearance } from './theme';
import type { AccountingClients } from './accounting-clients';

interface BusinessShellProps {
  businessApi: BusinessApi;
  salesApi: SalesApiClient;
  productsApi: ProductsApiClient;
  clientsApi: ClientsApiClient;
  providersApi: ProvidersApiClient;
  warehousesApi: WarehousesApiClient;
  categoriesApi: CategoriesApiClient;
  unitsApi: UnitsApiClient;
  transfersApi: TransfersApiClient;
  mermasApi: MermasApiClient;
  comprasApi: ComprasApiClient;
  facturasApi: FacturasApiClient;
  ofertasApi: OfertasApiClient;
  serviciosApi: ServiciosApiClient;
  contratosApi: ContratosApiClient;
  empleadosApi: EmpleadosApiClient;
  asistenciaApi: AsistenciaApiClient;
  vacacionesApi: VacacionesApiClient;
  nominaApi: NominaApiClient;
  gastosApi: GastosApiClient;
  conceptosGastoApi: ConceptosGastoApiClient;
  produccionApi: ProduccionApiClient;
  bankAccountsApi: CuentasBancariasApiClient;
  accountsReceivableApi: CuentasXCobrarApiClient;
  accountsPayableApi: CuentasXPagarApiClient;
  exchangeApi: ExchangeConverterApiClient;
  advancesApi: AnticiposApiClient;
  companyApi: MiEmpresaApiClient;
  usersApi: UsuariosApiClient;
  referralsApi: ReferidosApiClient;
  licensesApi: LicenciasApiClient;
  plansApi: PlanesApiClient;
  dashboardApi: DashboardApiClient;
  user: AuthenticatedUser;
  onLogout: () => void;
  accountingClients?: AccountingClients;
}

export function BusinessShell({
  businessApi,
  salesApi,
  productsApi,
  clientsApi,
  providersApi,
  warehousesApi,
  categoriesApi,
  unitsApi,
  transfersApi,
  mermasApi,
  comprasApi,
  facturasApi,
  ofertasApi,
  serviciosApi,
  contratosApi,
  empleadosApi,
  asistenciaApi,
  vacacionesApi,
  nominaApi,
  gastosApi,
  conceptosGastoApi,
  produccionApi,
  bankAccountsApi,
  accountsReceivableApi,
  accountsPayableApi,
  exchangeApi,
  advancesApi,
  companyApi,
  usersApi,
  referralsApi,
  licensesApi,
  plansApi,
  dashboardApi,
  user,
  onLogout,
  accountingClients,
}: BusinessShellProps): JSX.Element {
  const { theme } = useAppearance();
  const [activeTab, setActiveTab] = useState<BusinessTab>('dashboard');
  const [gestionScreen, setGestionScreen] = useState<string>('menu');
  const [accionesScreen, setAccionesScreen] = useState<string>('menu');
  const [contabilidadScreen, setContabilidadScreen] = useState<string>('menu');
  const [configuracionScreen, setConfiguracionScreen] = useState<string>('menu');

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (activeTab === 'gestion' && gestionScreen !== 'menu') return handleGestionBack(gestionScreen, setGestionScreen);
        if (activeTab === 'acciones' && accionesScreen !== 'menu') return handleAccionesBack(accionesScreen, setAccionesScreen);
        if (activeTab === 'contabilidad' && contabilidadScreen !== 'menu') {
          setContabilidadScreen('menu');
          return true;
        }
        if (activeTab === 'configuracion' && configuracionScreen !== 'menu') {
          setConfiguracionScreen('menu');
          return true;
        }
        return handleMobileBack(activeTab, setActiveTab);
      },
    );
    return () => subscription.remove();
  }, [activeTab, gestionScreen, accionesScreen, contabilidadScreen, configuracionScreen]);

  const renderGestionScreen = (): JSX.Element => {
    switch (gestionScreen) {
      case 'products': return <ProductsSurface api={productsApi} />;
      case 'categories': return <CategoriesSurface api={categoriesApi} />;
      case 'units': return <UnitsSurface api={unitsApi} />;
      case 'warehouses': return <AlmacenesSurface api={warehousesApi} />;
      case 'pos': return <PosSurface />;
      case 'priceList': return <PriceListSurface />;
      case 'providers': return <ProveedoresSurface api={providersApi} />;
      default: return (
        <GestionSurface providersApi={providersApi} warehousesApi={warehousesApi} categoriesApi={categoriesApi} unitsApi={unitsApi}
          onSelectProducts={() => setGestionScreen('products')} onSelectCategories={() => setGestionScreen('categories')}
          onSelectUnits={() => setGestionScreen('units')} onSelectWarehouses={() => setGestionScreen('warehouses')}
          onSelectPos={() => setGestionScreen('pos')} onSelectPriceList={() => setGestionScreen('priceList')}
          onSelectProviders={() => setGestionScreen('providers')} />
      );
    }
  };

  const renderAccionesScreen = (): JSX.Element => {
    switch (accionesScreen) {
      case 'clients': return <ClientesSurface api={clientsApi} />;
      case 'transfers': return <TransfersSurface api={transfersApi} />;
      case 'mermas': return <MermasSurface api={mermasApi} />;
      case 'purchases': return <PurchasesSurface api={comprasApi} />;
      case 'invoicing': return <InvoicingSurface api={facturasApi} />;
      case 'offers': return <OffersSurface api={ofertasApi} />;
      case 'services': return <ServicesSurface api={serviciosApi} />;
      case 'contracts': return <ContractsSurface api={contratosApi} />;
      case 'sales': return <SalesSurface api={salesApi} />;
      case 'employees': return <EmployeesSurface api={empleadosApi} onSelectAttendance={() => setAccionesScreen('attendance')} onSelectVacations={() => setAccionesScreen('vacations')} onSelectPayroll={() => setAccionesScreen('payroll')} />;
      case 'attendance': return <AttendanceSurface api={asistenciaApi} />;
      case 'vacations': return <VacationsSurface api={vacacionesApi} />;
      case 'payroll': return <PayrollSurface api={nominaApi} />;
      case 'expenses': return <ExpensesSurface api={gastosApi} onSelectConcepts={() => setAccionesScreen('expense-concepts')} />;
      case 'expense-concepts': return <ExpenseConceptsSurface api={conceptosGastoApi} />;
      case 'production': return <ProductionSurface api={produccionApi} />;
      default: return (
        <AccionesSurface clientsApi={clientsApi} transfersApi={transfersApi}
          onSelectClients={() => setAccionesScreen('clients')} onSelectTransfers={() => setAccionesScreen('transfers')}
          onSelectMermas={() => setAccionesScreen('mermas')} onSelectPurchases={() => setAccionesScreen('purchases')}
          onSelectInvoicing={() => setAccionesScreen('invoicing')} onSelectOffers={() => setAccionesScreen('offers')}
          onSelectServices={() => setAccionesScreen('services')} onSelectContracts={() => setAccionesScreen('contracts')}
          onSelectSales={() => setAccionesScreen('sales')} onSelectEmployees={() => setAccionesScreen('employees')}
          onSelectExpenses={() => setAccionesScreen('expenses')} onSelectProduction={() => setAccionesScreen('production')} />
      );
    }
  };

  const renderContabilidadScreen = (): JSX.Element => {
    switch (contabilidadScreen) {
      case 'bankAccounts': return <BankAccountsSurface api={bankAccountsApi} />;
      case 'exchange': return <ExchangeSurface api={exchangeApi} />;
      case 'advances': return <AdvancesSurface api={advancesApi} />;
      default: return (
        <ContabilidadSurface bankAccountsApi={bankAccountsApi} accountsReceivableApi={accountsReceivableApi}
          accountsPayableApi={accountsPayableApi} exchangeApi={exchangeApi} advancesApi={advancesApi}
          onSelectBankAccounts={() => setContabilidadScreen('bankAccounts')}
          onSelectAccountsReceivable={() => setContabilidadScreen('accountsReceivable')}
          onSelectAccountsPayable={() => setContabilidadScreen('accountsPayable')}
          onSelectExchange={() => setContabilidadScreen('exchange')}
          onSelectAdvances={() => setContabilidadScreen('advances')} />
      );
    }
  };

  const renderConfiguracionScreen = (): JSX.Element => {
    switch (configuracionScreen) {
      case 'miEmpresa': return <MiEmpresaSurface api={companyApi} />;
      case 'usuarios': return <UsuariosSurface api={usersApi} />;
      case 'referidos': return <ReferidosSurface api={referralsApi} />;
      case 'licencias': return <LicenciasSurface api={licensesApi} />;
      case 'planes': return <PlanesSurface api={plansApi} />;
      default: return (
        <ConfiguracionSurface companyApi={companyApi} usersApi={usersApi} referralsApi={referralsApi}
          licensesApi={licensesApi} plansApi={plansApi}
          onSelectMiEmpresa={() => setConfiguracionScreen('miEmpresa')}
          onSelectUsuarios={() => setConfiguracionScreen('usuarios')}
          onSelectReferidos={() => setConfiguracionScreen('referidos')}
          onSelectContratos={() => setConfiguracionScreen('contratos')}
          onSelectLicencias={() => setConfiguracionScreen('licencias')}
          onSelectPlanes={() => setConfiguracionScreen('planes')} />
      );
    }
  };

  const renderActiveScreen = (): JSX.Element => {
    switch (activeTab) {
      case 'dashboard': return <DashboardSurface api={dashboardApi} />;
      case 'gestion': return renderGestionScreen();
      case 'acciones': return renderAccionesScreen();
      case 'contabilidad': return renderContabilidadScreen();
      case 'configuracion': return renderConfiguracionScreen();
      default: return <DashboardSurface />;
    }
  };

  return (
    <SafeAreaView style={[styles.shell, { backgroundColor: theme.colors.background }]}>
      <AnimatedSurface key={activeTab + gestionScreen + accionesScreen + contabilidadScreen + configuracionScreen}>
        {renderActiveScreen()}
      </AnimatedSurface>
      <TabBar tabs={BUSINESS_TABS} activeTab={activeTab} onSelect={(tab) => {
        setActiveTab(tab); setGestionScreen('menu'); setAccionesScreen('menu'); setContabilidadScreen('menu'); setConfiguracionScreen('menu');
      }} />
    </SafeAreaView>
  );
}

function AnimatedSurface({ children }: { children: ReactNode }): JSX.Element {
  const { theme } = useAppearance();
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : 8)).current;

  useEffect(() => {
    if (reduceMotion) { opacity.setValue(1); translateY.setValue(0); return; }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [opacity, reduceMotion, translateY]);

  return (
    <Animated.View style={[styles.surface, { backgroundColor: theme.colors.background, opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  surface: { flex: 1 },
});
