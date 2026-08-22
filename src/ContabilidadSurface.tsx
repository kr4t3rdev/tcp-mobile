import { type JSX } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { CuentasBancariasApiClient } from './bank-accounts-api';
import type { CuentasXCobrarApiClient } from './accounts-receivable-api';
import type { CuentasXPagarApiClient } from './accounts-payable-api';
import type { ExchangeConverterApiClient } from './exchange-converter-api';
import type { AnticiposApiClient } from './advances-api';
import { useAppearance } from './theme';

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

const CONTABILIDAD_MODULES = [
  { id: 'bankAccounts', title: 'Cuentas Bancarias', color: '#007aff' },
  { id: 'accountsReceivable', title: 'Cuentas por Cobrar', color: '#34c759' },
  { id: 'accountsPayable', title: 'Cuentas por Pagar', color: '#ff9500' },
  { id: 'exchange', title: 'Exchange', color: '#5856d6' },
  { id: 'advances', title: 'Anticipos', color: '#ff2d55' },
  { id: 'prestamos', title: 'Préstamos en Efectivo', color: '#af52de' },
  { id: 'deudas', title: 'Deudas en Efectivo', color: '#ff3b30' },
  { id: 'transferenciasBancarias', title: 'Transferencias Bancarias', color: '#00c7be' },
  { id: 'ajustes', title: 'Ajustes Bancarios', color: '#ff9f0a' },
  { id: 'reconciliacion', title: 'Reconciliación', color: '#30d158' },
  { id: 'inyeccionCapital', title: 'Inyección Capital', color: '#64d2ff' },
  { id: 'analisisCuenta', title: 'Analisis Estado Cuenta', color: '#bf5af2' },
  { id: 'facturasVencidas', title: 'Facturas Vencidas', color: '#ff453a' },
  { id: 'balance', title: 'Balance y Resultados', color: '#0a84ff' },
  { id: 'reportesContables', title: 'Reportes Contables', color: '#32d74b' },
  { id: 'configContable', title: 'Configuracion Contable', color: '#8e8e93' },
  { id: 'periodos', title: 'Períodos Contables', color: '#ff9f0a' },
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
        {CONTABILIDAD_MODULES.length} módulos disponibles
      </Text>
      <View style={styles.grid}>
        {CONTABILIDAD_MODULES.map((mod, i) => (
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
