import { type JSX } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { MiEmpresaApiClient } from './company-api';
import type { UsuariosApiClient } from './users-api';
import type { ReferidosApiClient } from './referrals-api';
import type { LicenciasApiClient } from './licenses-api';
import type { PlanesApiClient } from './plans-api';
import { useAppearance } from './theme';

interface ConfiguracionSurfaceProps {
  companyApi: MiEmpresaApiClient;
  usersApi: UsuariosApiClient;
  referralsApi: ReferidosApiClient;
  licensesApi: LicenciasApiClient;
  plansApi: PlanesApiClient;
  onSelectMiEmpresa?: () => void;
  onSelectUsuarios?: () => void;
  onSelectReferidos?: () => void;
  onSelectContratos?: () => void;
  onSelectLicencias?: () => void;
  onSelectPlanes?: () => void;
}

const CONFIGURACION_MODULES = [
  { id: 'miEmpresa', title: 'Mi Empresa', description: 'Información de la empresa', icon: '🏢', onSelect: 'onSelectMiEmpresa' as const },
  { id: 'usuarios', title: 'Usuarios', description: 'Gestión de usuarios', icon: '👥', onSelect: 'onSelectUsuarios' as const },
  { id: 'referidos', title: 'Referidos', description: 'Programa de referidos', icon: '🎁', onSelect: 'onSelectReferidos' as const },
  { id: 'contratos', title: 'Contratos', description: 'Contratos y acuerdos', icon: '📋', onSelect: 'onSelectContratos' as const },
  { id: 'licencias', title: 'Licencias', description: 'Gestión de licencias', icon: '🔑', onSelect: 'onSelectLicencias' as const },
  { id: 'planes', title: 'Planes', description: 'Planes de suscripción', icon: '📊', onSelect: 'onSelectPlanes' as const },
];

export function ConfiguracionSurface({
  onSelectMiEmpresa,
  onSelectUsuarios,
  onSelectReferidos,
  onSelectContratos,
  onSelectLicencias,
  onSelectPlanes,
}: ConfiguracionSurfaceProps): JSX.Element {
  const { theme } = useAppearance();

  const handlers: Record<string, (() => void) | undefined> = {
    onSelectMiEmpresa,
    onSelectUsuarios,
    onSelectReferidos,
    onSelectContratos,
    onSelectLicencias,
    onSelectPlanes,
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}
      accessibilityLabel="Configuración"
    >
      <Text style={[styles.title, { color: theme.colors.label }]}>Configuración</Text>
      <Text style={[styles.subtitle, { color: theme.colors.secondaryLabel }]}>
        {CONFIGURACION_MODULES.length} módulos disponibles
      </Text>
      <View style={styles.grid}>
        {CONFIGURACION_MODULES.map((mod) => (
          <ConfigCard
            key={mod.id}
            title={mod.title}
            description={mod.description}
            icon={mod.icon}
            onPress={() => handlers[mod.onSelect]?.()}
            theme={theme}
          />
        ))}
      </View>
    </ScrollView>
  );
}

interface ConfigCardProps {
  title: string;
  description: string;
  icon: string;
  onPress: () => void;
  theme: any;
}

function ConfigCard({ title, description, icon, onPress, theme }: ConfigCardProps): JSX.Element {
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.separator }]}
      onPress={onPress}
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
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 15, marginBottom: 16 },
  grid: { gap: 12 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, borderWidth: 1, gap: 12 },
  icon: { fontSize: 24, width: 48, height: 48, textAlign: 'center', lineHeight: 48 },
  cardContent: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  cardDescription: { fontSize: 13 },
});
