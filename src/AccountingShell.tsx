import { useState, type JSX } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { AppButton, Screen, Section } from './components';
import type { AccountingApiClient } from './accounting-api';
import { BankingSurface } from './BankingSurface';
import type { ReconciliationApiClient } from './reconciliation-api';
import { ReconciliationSurface } from './ReconciliationSurface';
import type { ReceivablesPayablesApiClient } from './receivables-payables-api';
import { ReceivablesPayablesSurface } from './ReceivablesPayablesSurface';
import type { CashFinancingApiClient } from './cash-financing-api';
import { LoansDebtsSurface } from './LoansDebtsSurface';
import type { AccountingAdvancesApiClient } from './accounting-advances-api';
import { anticiposFromAccountingClient } from './advances-api';
import { AdvancesSurface } from './AdvancesSurface';
import { ConfigurationSurface } from './ConfigurationSurface';
import type { ExchangeApiClient } from './exchange-api';
import type { PaymentTypesApiClient } from './payment-types-api';
import type { CapitalApiClient } from './capital-api';
import type { AccountingLogsApiClient } from './accounting-logs-api';
import type { AccountingReportsApiClient } from './accounting-reports-api';
import { AccountingReportsSurface } from './AccountingReportsSurface';
import { useAppearance } from './theme';

export type AccountingModule =
  | 'banking'
  | 'reconciliation'
  | 'receivables-payables'
  | 'loans-debts'
  | 'advances'
  | 'reports'
  | 'configuration';

interface AccountingModuleDefinition {
  id: AccountingModule;
  label: string;
  symbol:
    | 'banknote.fill'
    | 'arrow.triangle.2.circlepath'
    | 'person.2.fill'
    | 'creditcard.fill'
    | 'arrow.down.circle.fill'
    | 'slider.horizontal.3';
}

const ACCOUNTING_MODULES: AccountingModuleDefinition[] = [
  { id: 'banking', label: 'Bancos', symbol: 'banknote.fill' },
  {
    id: 'reconciliation',
    label: 'Reconciliaciones',
    symbol: 'arrow.triangle.2.circlepath',
  },
  { id: 'receivables-payables', label: 'Cuentas por cobrar y pagar', symbol: 'person.2.fill' },
  { id: 'loans-debts', label: 'Préstamos y deudas', symbol: 'creditcard.fill' },
  { id: 'advances', label: 'Anticipos', symbol: 'arrow.down.circle.fill' },
  { id: 'reports', label: 'Reportes', symbol: 'arrow.down.circle.fill' },
  { id: 'configuration', label: 'Configuración', symbol: 'slider.horizontal.3' },
];

interface AccountingShellProps {
  onSelectModule: (module: AccountingModule) => void;
  bankingApi?: AccountingApiClient;
  reconciliationApi?: ReconciliationApiClient;
  receivablesPayablesApi?: ReceivablesPayablesApiClient;
  cashFinancingApi?: CashFinancingApiClient;
  advancesApi?: AccountingAdvancesApiClient;
  reportsApi?: AccountingReportsApiClient;
  exchangeApi?: ExchangeApiClient;
  paymentTypesApi?: PaymentTypesApiClient;
  capitalApi?: CapitalApiClient;
  logsApi?: AccountingLogsApiClient;
}

/**
 * @description Presents the top-level accounting modules as an iOS grouped navigation surface.
 * @param {AccountingShellProps} props - Navigation callback for the selected module.
 * @returns {JSX.Element} Accounting navigation shell.
 */
export function AccountingShell({
  onSelectModule,
  bankingApi,
  reconciliationApi,
  receivablesPayablesApi,
  cashFinancingApi,
  advancesApi,
  reportsApi,
  exchangeApi,
  paymentTypesApi,
  capitalApi,
  logsApi,
}: AccountingShellProps): JSX.Element {
  const { theme } = useAppearance();
  const [selectedModule, setSelectedModule] = useState<AccountingModule | null>(null);

  if (selectedModule === 'banking' && bankingApi) {
    return <BankingSurface api={bankingApi} onBack={() => setSelectedModule(null)} />;
  }
  if (selectedModule === 'reconciliation' && reconciliationApi) {
    return <ReconciliationSurface api={reconciliationApi} onBack={() => setSelectedModule(null)} />;
  }
  if (selectedModule === 'receivables-payables' && receivablesPayablesApi) {
    return <ReceivablesPayablesSurface api={receivablesPayablesApi} onBack={() => setSelectedModule(null)} />;
  }
  if (selectedModule === 'loans-debts' && cashFinancingApi) {
    return <LoansDebtsSurface api={cashFinancingApi} onBack={() => setSelectedModule(null)} />;
  }
  if (selectedModule === 'advances' && advancesApi) {
    return <AdvancesSurface api={anticiposFromAccountingClient(advancesApi)} onBack={() => setSelectedModule(null)} />;
  }
  if (selectedModule === 'reports' && reportsApi) {
    return <AccountingReportsSurface api={reportsApi} onBack={() => setSelectedModule(null)} />;
  }
  if (selectedModule === 'configuration' && exchangeApi && paymentTypesApi && capitalApi && logsApi) {
    return (
      <ConfigurationSurface
        exchange={exchangeApi}
        paymentTypes={paymentTypesApi}
        capital={capitalApi}
        logs={logsApi}
        onBack={() => setSelectedModule(null)}
      />
    );
  }

  return (
    <Screen title="Contabilidad" accessibilityLabel="Contabilidad">
      <Section title="Áreas">
        <View accessibilityRole="list" style={styles.list}>
          {ACCOUNTING_MODULES.map((module, index) => (
            <Pressable
              accessible
              key={module.id}
              accessibilityLabel={module.label}
              accessibilityRole="button"
              hitSlop={6}
              onPress={() => {
                onSelectModule(module.id);
                if (module.id === 'banking' && bankingApi) setSelectedModule(module.id);
                if (module.id === 'reconciliation' && reconciliationApi) setSelectedModule(module.id);
                if (module.id === 'receivables-payables' && receivablesPayablesApi) setSelectedModule(module.id);
                if (module.id === 'loans-debts' && cashFinancingApi) setSelectedModule(module.id);
                if (module.id === 'advances' && advancesApi) setSelectedModule(module.id);
                if (module.id === 'reports' && reportsApi) setSelectedModule(module.id);
                if (
                  module.id === 'configuration' &&
                  exchangeApi &&
                  paymentTypesApi &&
                  capitalApi &&
                  logsApi
                ) {
                  setSelectedModule(module.id);
                }
              }}
              style={({ pressed }) => [
                styles.row,
                index < ACCOUNTING_MODULES.length - 1 && styles.withSeparator,
                {
                  borderBottomColor: theme.colors.separator,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <SymbolView name={module.symbol} tintColor={theme.colors.tint} />
              <Text style={[styles.label, { color: theme.colors.label }]}>{module.label}</Text>
              <SymbolView name="chevron.right" tintColor={theme.colors.secondaryLabel} />
            </Pressable>
          ))}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { marginHorizontal: -16 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
  },
  withSeparator: { borderBottomWidth: StyleSheet.hairlineWidth },
  label: { flex: 1, fontSize: 17 },
});
