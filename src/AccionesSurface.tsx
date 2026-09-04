import { memo, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ClientsApiClient } from './clients-api';
import type { TransfersApiClient } from './transfers-api';
import { useAppearance } from './theme';
import { AppButton, Screen, Section } from './components';

interface AccionesSurfaceProps {
  clientsApi: ClientsApiClient;
  transfersApi: TransfersApiClient;
  onSelectClients?: () => void;
  onSelectTransfers?: () => void;
  onSelectMermas?: () => void;
  onSelectPurchases?: () => void;
  onSelectInvoicing?: () => void;
  onSelectOffers?: () => void;
  onSelectServices?: () => void;
  onSelectContracts?: () => void;
  onSelectSales?: () => void;
  onSelectEmployees?: () => void;
  onSelectExpenses?: () => void;
  onSelectProduction?: () => void;
  onSelectReparaciones?: () => void;
}

const ACCIONES_MODULES = [
  { id: 'clients', title: 'Clientes', description: 'Gestiona tus clientes', icon: '👤', onSelect: 'onSelectClients' as const },
  { id: 'transfers', title: 'Transferencias', description: 'Transferencias de inventario', icon: '🔄', onSelect: 'onSelectTransfers' as const },
  { id: 'mermas', title: 'Mermas', description: 'Control de mermas', icon: '⚠️', onSelect: 'onSelectMermas' as const },
  { id: 'purchases', title: 'Compras de Productos', description: 'Registro de compras', icon: '🛒', onSelect: 'onSelectPurchases' as const },
  { id: 'invoicing', title: 'Facturación', description: 'Gestión de facturas', icon: '📄', onSelect: 'onSelectInvoicing' as const },
  { id: 'offers', title: 'Ofertas', description: 'Promociones y ofertas', icon: '🏷️', onSelect: 'onSelectOffers' as const },
  { id: 'services', title: 'Servicios', description: 'Gestión de servicios', icon: '🔧', onSelect: 'onSelectServices' as const },
  { id: 'contracts', title: 'Contratos', description: 'Contratos y acuerdos', icon: '📋', onSelect: 'onSelectContracts' as const },
  { id: 'sales', title: 'Ventas', description: 'Registro de ventas', icon: '💰', onSelect: 'onSelectSales' as const },
  { id: 'employees', title: 'Empleados', description: 'Gestión de personal', icon: '👥', onSelect: 'onSelectEmployees' as const },
  { id: 'expenses', title: 'Gastos DE', description: 'Control de gastos', icon: '🧾', onSelect: 'onSelectExpenses' as const },
  { id: 'production', title: 'Producción', description: 'Control de producción', icon: '🏭', onSelect: 'onSelectProduction' as const },
  { id: 'reparaciones', title: 'Reparaciones', description: 'Órdenes de reparación', icon: '🛠️', onSelect: 'onSelectReparaciones' as const },
];

export function AccionesSurface({
  onSelectClients,
  onSelectTransfers,
  onSelectMermas,
  onSelectPurchases,
  onSelectInvoicing,
  onSelectOffers,
  onSelectServices,
  onSelectContracts,
  onSelectSales,
  onSelectEmployees,
  onSelectExpenses,
  onSelectProduction,
  onSelectReparaciones,
}: AccionesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();

  const handlers: Record<string, (() => void) | undefined> = {
    onSelectClients,
    onSelectTransfers,
    onSelectMermas,
    onSelectPurchases,
    onSelectInvoicing,
    onSelectOffers,
    onSelectServices,
    onSelectContracts,
    onSelectSales,
    onSelectEmployees,
    onSelectExpenses,
    onSelectProduction,
    onSelectReparaciones,
  };

  return (
    <Screen title="Acciones" accessibilityLabel="Acciones">
      <Section title="Operaciones">
        <View style={styles.grid}>
          {ACCIONES_MODULES.map((mod) => (
            <AccionesCard
              key={mod.id}
              title={mod.title}
              description={mod.description}
              icon={mod.icon}
              onPress={() => handlers[mod.onSelect]?.()}
              theme={theme}
            />
          ))}
        </View>
      </Section>
    </Screen>
  );
}

interface AccionesCardProps {
  title: string;
  description: string;
  icon: string;
  onPress: () => void;
  theme: any;
}

const AccionesCard = memo(function AccionesCard({ title, description, icon, onPress, theme }: AccionesCardProps): JSX.Element {
  return (
    <View
      style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.separator }]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${title}`}
      accessibilityHint={description}
    >
      <Text style={styles.icon}>{icon}</Text>
      <View style={styles.cardContent}>
        <Text style={[styles.cardTitle, { color: theme.colors.label }]}>{title}</Text>
        <Text style={[styles.cardDescription, { color: theme.colors.secondaryLabel }]}>{description}</Text>
      </View>
      <AppButton label="Abrir" onPress={onPress} variant="primary" />
    </View>
  );
});

const styles = StyleSheet.create({
  grid: {
    gap: 12,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    fontSize: 24,
    width: 40,
    height: 40,
    textAlign: 'center',
    lineHeight: 40,
  },
  cardContent: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  cardDescription: {
    fontSize: 13,
  },
});
