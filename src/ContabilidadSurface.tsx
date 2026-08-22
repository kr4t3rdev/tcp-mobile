import { type JSX } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { CuentasBancariasApiClient } from './bank-accounts-api';
import type { CuentasXCobrarApiClient } from './accounts-receivable-api';
import type { CuentasXPagarApiClient } from './accounts-payable-api';
import type { ExchangeConverterApiClient } from './exchange-converter-api';
import type { AnticiposApiClient } from './advances-api';
import { useAppearance } from './theme';
import type { ThemeTokens } from './theme/types';

const themeShape = {} as unknown as ThemeTokens;

interface ContabilidadSurfaceProps {
  bankAccountsApi: CuentasBancariasApiClient;
  accountsReceivableApi: CuentasXCobrarApiClient;
  accountsPayableApi: CuentasXPagarApiClient;
  exchangeApi: ExchangeConverterApiClient;
  advancesApi: AnticiposApiClient;
  onSelectBankAccounts: () => void;
  onSelectAccountsReceivable: () => void;
  onSelectAccountsPayable: () => void;
  onSelectExchange: () => void;
  onSelectAdvances: () => void;
}

const contabilidadModules = (t: typeof themeShape) => [
  { id: 'bankAccounts', title: 'Cuentas Bancarias', color: t.colors.tint },
  { id: 'accountsReceivable', title: 'Cuentas por Cobrar', color: t.colors.success },
  { id: 'accountsPayable', title: 'Cuentas por Pagar', color: t.colors.warning },
  { id: 'exchange', title: 'Exchange', color: '#5856d6' },
  { id: 'advances', title: 'Anticipos', color: '#ff2d55' },
  { id: 'prestamos', title: 'Préstamos en Efectivo', color: '#af52de' },
  { id: 'deudas', title: 'Deudas en Efectivo', color: t.colors.destructive },
  { id: 'transferenciasBancarias', title: 'Transferencias Bancarias', color: '#00c7be' },
  { id: 'ajustes', title: 'Ajustes Bancarios', color: t.colors.warning },
  { id: 'reconciliacion', title: 'Reconciliación', color: t.colors.success },
  { id: 'inyeccionCapital', title: 'Inyección Capital', color: '#64d2ff' },
  { id: 'analisisCuenta', title: 'Analisis Estado Cuenta', color: '#bf5af2' },
  { id: 'facturasVencidas', title: 'Facturas Vencidas', color: t.colors.destructive },
  { id: 'balance', title: 'Balance y Resultados', color: t.colors.tint },
  { id: 'reportesContables', title: 'Reportes Contables', color: '#32d74b' },
  { id: 'configContable', title: 'Configuracion Contable', color: t.colors.neutral },
  { id: 'periodos', title: 'Períodos Contables', color: t.colors.warning },
  { id: 'logs', title: 'Logs', color: '#636366' },
];

const MODULE_MAP: Record<string, () => void> = {};

export function ContabilidadSurface({
  bankAccountsApi,
  onSelectBankAccounts,
  onSelectAccountsReceivable,
  onSelectAccountsPayable,
  onSelectExchange,
  onSelectAdvances,
}: ContabilidadSurfaceProps): JSX.Element {
  const { theme } = useAppearance();

  const handleSelect = (id: string) => {
    MODULE_MAP[id]?.();
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}
      accessibilityLabel="Contabilidad"
    >
      <Text style={[styles.title, { color: theme.colors.label }]}>Contabilidad</Text>
      <Text style={[styles.subtitle, { color: theme.colors.secondaryLabel }]}>
        {contabilidadModules(theme).length} módulos disponibles
      </Text>
      <View style={styles.grid}>
        {contabilidadModules(theme).map((mod, i) => (
          <TouchableOpacity
            key={mod.id}
            style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.separator }]}
            onPress={() => {
              if (mod.id === 'bankAccounts') onSelectBankAccounts();
              else if (mod.id === 'accountsReceivable') onSelectAccountsReceivable();
              else if (mod.id === 'accountsPayable') onSelectAccountsPayable();
              else if (mod.id === 'exchange') onSelectExchange();
              else if (mod.id === 'advances') onSelectAdvances();
            }}
            accessibilityLabel={mod.title}
            accessibilityRole="button"
          >
            <View style={[styles.iconContainer, { backgroundColor: mod.color + '20' }]}>  
              <Text style={[styles.iconText, { color: mod.color }]}></Text>
            </View>
            <Text style={[styles.cardTitle, { color: theme.colors.label }]} numberOfLines={2}>{mod.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 15, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '47%', padding: 16, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  iconContainer: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  iconText: { fontSize: 20, fontWeight: '700' },
  cardTitle: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
