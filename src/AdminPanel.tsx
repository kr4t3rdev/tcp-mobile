import { useCallback, useEffect, useState, type JSX, type ReactNode } from 'react';
import {
  Alert,
  Button,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import type {
  AdminHealthResponse,
  AdminLicenseItem,
  AdminTenantItem,
  AdminUserItem,
  GetAdminLicenseStatsResponse,
  GetAdminLicensesResponse,
  PendingMembershipItem,
} from '../sdks/mobile-v1/typescript/src';
import type { AdminApiClient } from './admin-api';
import { useAdminSurface, type AdminSurface } from './use-admin-surface';

export type AdminTab = 'resumen' | 'usuarios' | 'empresas' | 'licencias' | 'solicitudes';

const adminTabs: Array<{ value: AdminTab; label: string }> = [
  { value: 'resumen', label: 'Resumen' },
  { value: 'usuarios', label: 'Usuarios' },
  { value: 'empresas', label: 'Empresas' },
  { value: 'licencias', label: 'Licencias' },
  { value: 'solicitudes', label: 'Solicitudes' },
];

const lightTheme = {
  background: '#ffffff',
  text: '#1f2937',
  muted: '#4b5563',
  border: '#6b7280',
  surface: '#f9fafb',
};

const darkTheme = {
  background: '#111827',
  text: '#f9fafb',
  muted: '#d1d5db',
  border: '#9ca3af',
  surface: '#1f2937',
};

type Theme = typeof lightTheme;

interface AdminPanelProps {
  api: AdminApiClient;
  onLogout?: () => void;
}

/**
 * @description Shows the global administration panel for platform admins without a tenant.
 * @param {AdminPanelProps} props - Typed admin API adapter and logout callback.
 * @returns {JSX.Element} Accessible global administration surface.
 */
export function AdminPanel({ api, onLogout }: AdminPanelProps): JSX.Element {
  const [tab, setTab] = useState<AdminTab>('resumen');
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? darkTheme : lightTheme;
  const surface = useAdminSurface(api);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0 }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Panel admin</Text>
        {onLogout ? <Button title="Cerrar sesión" onPress={onLogout} accessibilityLabel="Cerrar sesión" /> : null}
      </View>
      <View style={styles.tabs} accessibilityLabel="Secciones del panel admin">
        {adminTabs.map((item) => (
          <TabButton key={item.value} label={item.label} active={tab === item.value} onPress={() => setTab(item.value)} theme={theme} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.content} accessibilityLabel={`Sección ${adminTabs.find((item) => item.value === tab)?.label ?? ''}`}>
        {tab === 'resumen' ? <OverviewSection theme={theme} surface={surface} /> : null}
        {tab === 'usuarios' ? <UsersSection api={api} theme={theme} surface={surface} /> : null}
        {tab === 'empresas' ? <TenantsSection theme={theme} surface={surface} /> : null}
        {tab === 'licencias' ? <LicensesSection api={api} theme={theme} /> : null}
        {tab === 'solicitudes' ? <MembershipsSection api={api} theme={theme} surface={surface} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * @description Renders a tab with an active indicator for the admin panel.
 * @param {{ label: string; active: boolean; onPress: () => void; theme: Theme }} props - Tab state.
 * @returns {JSX.Element} Accessible tab control.
 */
function TabButton({ label, active, onPress, theme }: { label: string; active: boolean; onPress: () => void; theme: Theme }): JSX.Element {
  return (
    <View style={[styles.tab, active && { borderColor: theme.text }]}>
      <Button title={label} onPress={onPress} accessibilityLabel={`Abrir sección ${label}`} />
    </View>
  );
}

/**
 * @description Renders the platform overview: users, tenants, sessions, and license metrics.
 * @param {{ theme: Theme; surface: AdminSurface }} props - Theme and shared panel state.
 * @returns {JSX.Element} Overview metrics.
 */
function OverviewSection({ theme, surface }: { theme: Theme; surface: AdminSurface }): JSX.Element {
  const { data, errors, loading, retry } = surface;
  return (
    <Section theme={theme} title="Indicadores" loading={loading} error={errors.health || errors.licenseStats} onRetry={retry}>
      {data.health ? <OverviewMetrics theme={theme} health={data.health} /> : null}
      {data.licenseStats ? <LicenseStats theme={theme} stats={data.licenseStats} /> : null}
      {data.health?.users.byRole?.length ? <RoleBreakdown theme={theme} health={data.health} /> : null}
    </Section>
  );
}

/**
 * @description Displays the health metrics of the global administration.
 * @param {{ theme: Theme; health: AdminHealthResponse }} props - Theme and health response.
 * @returns {JSX.Element} Health metric cards.
 */
function OverviewMetrics({ theme, health }: { theme: Theme; health: AdminHealthResponse }): JSX.Element {
  const roles = health.users.byRole?.map((item) => `${item.role}: ${item.count}`).join(' · ') ?? '';
  return (
    <View style={styles.metrics}>
      <Metric theme={theme} label="Usuarios" value={health.users.total} />
      <Metric theme={theme} label="Empresas" value={health.tenants.total} />
      <Metric theme={theme} label="Sesiones" value={health.sessions.active} />
      <Metric theme={theme} label="Licencias activas" value={health.licenses.active} />
      <View style={styles.metric}>
        <Text style={[styles.metricValue, { color: theme.text }]}>Últimos 14 días</Text>
        <Text style={[styles.muted, { color: theme.muted }]}>
          Nuevos: {health.usersTrend.reduce((sum, item) => sum + (item.usuarios ?? 0), 0)} · Esta semana: {health.usersComparison.current7DaysUsers} vs {health.usersComparison.previous7DaysUsers}
        </Text>
        {roles ? <Text style={[styles.muted, { color: theme.muted }]}>Por rol: {roles}</Text> : null}
      </View>
    </View>
  );
}

/**
 * @description Displays the license distribution metrics of the platform.
 * @param {{ theme: Theme; stats: GetAdminLicenseStatsResponse }} props - Theme and license stats.
 * @returns {JSX.Element} License stats cards.
 */
function LicenseStats({ theme, stats }: { theme: Theme; stats: GetAdminLicenseStatsResponse }): JSX.Element {
  return (
    <View style={styles.metrics}>
      <Metric theme={theme} label="Licencias" value={stats.total} />
      <Metric theme={theme} label="Activas" value={stats.activas} />
      <Metric theme={theme} label="Expiradas" value={stats.expiradas} />
      <Metric theme={theme} label="Por vencer" value={stats.porVencer} />
      <Metric theme={theme} label="Demostración" value={stats.demos} />
      <Metric theme={theme} label="Admin de prueba" value={stats.adminTest} />
    </View>
  );
}

/**
 * @description Lists user roles from the health response.
 * @param {{ theme: Theme; health: AdminHealthResponse }} props - Theme and health response.
 * @returns {JSX.Element} Role breakdown rows.
 */
function RoleBreakdown({ theme, health }: { theme: Theme; health: AdminHealthResponse }): JSX.Element {
  return (
    <View style={styles.rows}>
      {health.users.byRole?.map((item) => (
        <View key={item.role} style={styles.row} accessible accessibilityLabel={`Rol ${item.role}`}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>{item.role}</Text>
          <Text style={[styles.muted, { color: theme.muted }]}>Usuarios: {item.count}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * @description Lists global users with lock and unlock controls.
 * @param {{ api: AdminApiClient; theme: Theme; surface: AdminSurface }} props - Admin API, theme, and shared panel state.
 * @returns {JSX.Element} User list with moderation controls.
 */
function UsersSection({ api, theme, surface }: { api: AdminApiClient; theme: Theme; surface: AdminSurface }): JSX.Element {
  const { data, errors, loading, retry } = surface;
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const lockUser = (user: AdminUserItem) => {
    if (!user.userId) return;
    Alert.alert(
      'Bloquear usuario',
      `Se bloqueará el acceso de ${user.email ?? user.name ?? 'este usuario'}. ¿Deseas continuar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Bloquear', style: 'destructive', onPress: () => void runLock(user.userId as string, true) },
      ],
    );
  };

  const runLock = async (userId: string, lock: boolean) => {
    setActionLoading(true);
    setActionError(null);
    try {
      await (lock ? api.lock(userId) : api.unlock(userId));
      retry();
    } catch {
      setActionError('No se pudo actualizar el estado del usuario. Intenta nuevamente.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Section theme={theme} title="Usuarios" loading={loading && !data.users} error={errors.users} onRetry={retry}>
      {actionError ? <Text accessibilityRole="alert" style={[styles.error, { color: theme.text }]}>{actionError}</Text> : null}
      {data.users?.users.length ? data.users.users.map((user, index) => (
        <UserRow key={user.userId ?? `usuario-${index}`} user={user} theme={theme} actionLoading={actionLoading} onLock={() => lockUser(user)} onUnlock={() => runLock(user.userId as string, false)} />
      )) : data.users ? <Text style={[styles.muted, { color: theme.muted }]}>No hay usuarios para mostrar.</Text> : null}
    </Section>
  );
}

/**
 * @description Displays one global user with its status and moderation actions.
 * @param {{ user: AdminUserItem; theme: Theme; actionLoading: boolean; onLock: () => void; onUnlock: () => void }} props - User and actions.
 * @returns {JSX.Element} User row.
 */
function UserRow({ user, theme, actionLoading, onLock, onUnlock }: { user: AdminUserItem; theme: Theme; actionLoading: boolean; onLock: () => void; onUnlock: () => void }): JSX.Element {
  const locked = Boolean(user.lockedUntil);
  const status = locked ? 'Bloqueado' : user.isActive ? 'Activo' : 'Inactivo';
  return (
    <View style={[styles.row, { borderColor: theme.border }]} accessible accessibilityLabel={`Usuario ${user.name ?? user.email ?? 'sin nombre'}`}>
      <Text style={[styles.rowTitle, { color: theme.text }]}>{user.name ?? 'Usuario sin nombre'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>Correo: {user.email ?? 'No disponible'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>Rol: {user.role ?? 'No disponible'} · Estado: {status}</Text>
      {user.tenantName ? <Text style={[styles.muted, { color: theme.muted }]}>Empresa: {user.tenantName}</Text> : null}
      {locked
        ? <Button title="Desbloquear" onPress={onUnlock} disabled={actionLoading} accessibilityLabel={`Desbloquear a ${user.name ?? user.email ?? ''}`} />
        : <Button title="Bloquear" onPress={onLock} disabled={actionLoading} accessibilityLabel={`Bloquear a ${user.name ?? user.email ?? ''}`} />}
    </View>
  );
}

/**
 * @description Lists the real platform tenants with plan and usage counts.
 * @param {{ theme: Theme; surface: AdminSurface }} props - Theme and shared panel state.
 * @returns {JSX.Element} Tenant list.
 */
function TenantsSection({ theme, surface }: { theme: Theme; surface: AdminSurface }): JSX.Element {
  const { data, errors, loading, retry } = surface;
  return (
    <Section theme={theme} title="Empresas" loading={loading && !data.tenants} error={errors.tenants} onRetry={retry}>
      {data.tenants?.length ? data.tenants.map((tenant, index) => <TenantRow key={tenant.tenantId ?? `empresa-${index}`} tenant={tenant} theme={theme} />) : data.tenants ? <Text style={[styles.muted, { color: theme.muted }]}>No hay empresas para mostrar.</Text> : null}
    </Section>
  );
}

/**
 * @description Displays one tenant summary.
 * @param {{ tenant: AdminTenantItem; theme: Theme }} props - Tenant and theme.
 * @returns {JSX.Element} Tenant row.
 */
function TenantRow({ tenant, theme }: { tenant: AdminTenantItem; theme: Theme }): JSX.Element {
  return (
    <View style={[styles.row, { borderColor: theme.border }]} accessible accessibilityLabel={`Empresa ${tenant.nombre ?? 'sin nombre'}`}>
      <Text style={[styles.rowTitle, { color: theme.text }]}>{tenant.nombre ?? 'Empresa sin nombre'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>Plan: {tenant.plan ?? 'No asignado'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>Licencia: {tenant.licenseActive ? 'Activa' : 'Inactiva'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>
        Usuarios: {tenant.totalUsers ?? tenant.count?.memberships ?? 0} · Productos: {tenant.count?.productos ?? 0} · Almacenes: {tenant.count?.almacenes ?? 0}
      </Text>
      {tenant.createdAt ? <Text style={[styles.muted, { color: theme.muted }]}>Creada: {formatDate(tenant.createdAt)}</Text> : null}
    </View>
  );
}

/**
 * @description Lists platform licenses with local pagination.
 * @param {{ api: AdminApiClient; theme: Theme }} props - Admin API and theme.
 * @returns {JSX.Element} License list with page controls.
 */
function LicensesSection({ api, theme }: { api: AdminApiClient; theme: Theme }): JSX.Element {
  const [licenses, setLicenses] = useState<GetAdminLicensesResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadPage = useCallback(async (target: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.licenses({ page: target, limit: 25 });
      setLicenses(response);
      setPage(response.page ?? target);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexión'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadPage(1);
  }, [loadPage]);

  const totalPages = licenses ? Math.max(1, Math.ceil((licenses.total ?? 0) / (licenses.limit ?? 25))) : 1;

  return (
    <Section theme={theme} title="Licencias" loading={loading && !licenses} error={error} onRetry={() => void loadPage(page)}>
      {licenses?.total ? <Text style={[styles.muted, { color: theme.muted }]}>Total: {licenses.total}</Text> : null}
      {licenses?.licencias.length ? licenses.licencias.map((license, index) => <LicenseRow key={license.tenantLicenseId ?? `licencia-${index}`} license={license} theme={theme} />) : licenses ? <Text style={[styles.muted, { color: theme.muted }]}>No hay licencias para mostrar.</Text> : null}
      {licenses ? (
        <View style={styles.pagination}>
          <Button title="Anterior" onPress={() => void loadPage(page - 1)} disabled={loading || page <= 1} accessibilityLabel="Página anterior de licencias" />
          <Text style={[styles.muted, { color: theme.muted }]}>{page} de {totalPages}</Text>
          <Button title="Siguiente" onPress={() => void loadPage(page + 1)} disabled={loading || page >= totalPages} accessibilityLabel="Página siguiente de licencias" />
        </View>
      ) : null}
    </Section>
  );
}

/**
 * @description Displays one license summary.
 * @param {{ license: AdminLicenseItem; theme: Theme }} props - License and theme.
 * @returns {JSX.Element} License row.
 */
function LicenseRow({ license, theme }: { license: AdminLicenseItem; theme: Theme }): JSX.Element {
  const type = license.isDemo ? 'Demostración' : license.isAdminTest ? 'Admin de prueba' : 'Estándar';
  return (
    <View style={[styles.row, { borderColor: theme.border }]} accessible accessibilityLabel={`Licencia ${license.tenantLicenseId ?? 'sin identificador'}`}>
      <Text style={[styles.rowTitle, { color: theme.text }]}>{license.plan?.nombre ?? license.planId ?? 'Plan no asignado'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>Empresa: {license.tenant?.nombre ?? license.tenantId ?? 'No disponible'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>Estado: {license.activa ? 'Activa' : 'Inactiva'} · Tipo: {type}</Text>
      {license.inicio || license.expiracion ? <Text style={[styles.muted, { color: theme.muted }]}>Período: {license.inicio ? formatDate(license.inicio) : '—'} a {license.expiracion ? formatDate(license.expiracion) : '—'}</Text> : null}
      {typeof license.maxUsuarios === 'number' ? <Text style={[styles.muted, { color: theme.muted }]}>Usuarios máximos: {license.maxUsuarios}</Text> : null}
    </View>
  );
}

/**
 * @description Lists pending tenant memberships with approve and reject controls.
 * @param {{ api: AdminApiClient; theme: Theme; surface: AdminSurface }} props - Admin API, theme, and shared panel state.
 * @returns {JSX.Element} Pending memberships with moderation controls.
 */
function MembershipsSection({ api, theme, surface }: { api: AdminApiClient; theme: Theme; surface: AdminSurface }): JSX.Element {
  const { data, errors, loading, retry } = surface;
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const approve = (membership: PendingMembershipItem) => {
    if (!membership.membershipId) return;
    Alert.alert(
      'Aprobar solicitud',
      `Se aprobará el ingreso de ${membership.user?.name ?? membership.user?.email ?? 'este usuario'} a ${membership.tenant?.nombre ?? 'la empresa'}. ¿Deseas continuar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Aprobar', onPress: () => void runAction(() => api.approve(membership.membershipId as string, 'manager')) },
      ],
    );
  };

  const reject = (membership: PendingMembershipItem) => {
    if (!membership.membershipId) return;
    Alert.alert(
      'Rechazar solicitud',
      `Se rechazará la solicitud de ${membership.user?.name ?? membership.user?.email ?? 'este usuario'}. ¿Deseas continuar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Rechazar', style: 'destructive', onPress: () => void runAction(() => api.reject(membership.membershipId as string)) },
      ],
    );
  };

  const runAction = async (action: () => Promise<unknown>) => {
    setActionLoading(true);
    setActionError(null);
    try {
      await action();
      retry();
    } catch {
      setActionError('No se pudo procesar la solicitud. Intenta nuevamente.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Section theme={theme} title="Solicitudes pendientes" loading={loading && !data.pendingMemberships} error={errors.pendingMemberships} onRetry={retry}>
      {actionError ? <Text accessibilityRole="alert" style={[styles.error, { color: theme.text }]}>{actionError}</Text> : null}
      {data.pendingMemberships?.length ? data.pendingMemberships.map((membership, index) => (
        <MembershipRow key={membership.membershipId ?? `solicitud-${index}`} membership={membership} theme={theme} actionLoading={actionLoading} onApprove={() => approve(membership)} onReject={() => reject(membership)} />
      )) : data.pendingMemberships ? <Text style={[styles.muted, { color: theme.muted }]}>No hay solicitudes pendientes.</Text> : null}
    </Section>
  );
}

/**
 * @description Displays one pending membership with its moderation actions.
 * @param {{ membership: PendingMembershipItem; theme: Theme; actionLoading: boolean; onApprove: () => void; onReject: () => void }} props - Membership and actions.
 * @returns {JSX.Element} Membership row.
 */
function MembershipRow({ membership, theme, actionLoading, onApprove, onReject }: { membership: PendingMembershipItem; theme: Theme; actionLoading: boolean; onApprove: () => void; onReject: () => void }): JSX.Element {
  return (
    <View style={[styles.row, { borderColor: theme.border }]} accessible accessibilityLabel={`Solicitud de ${membership.user?.name ?? membership.user?.email ?? 'usuario desconocido'}`}>
      <Text style={[styles.rowTitle, { color: theme.text }]}>{membership.user?.name ?? membership.user?.email ?? 'Usuario desconocido'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>Correo: {membership.user?.email ?? 'No disponible'}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>Empresa: {membership.tenant?.nombre ?? membership.tenantId ?? 'No disponible'}</Text>
      {membership.createdAt ? <Text style={[styles.muted, { color: theme.muted }]}>Solicitada: {formatDate(membership.createdAt)}</Text> : null}
      <View style={styles.actionRow}>
        <Button title="Aprobar" onPress={onApprove} disabled={actionLoading} accessibilityLabel={`Aprobar solicitud de ${membership.user?.name ?? membership.user?.email ?? ''}`} />
        <Button title="Rechazar" onPress={onReject} disabled={actionLoading} accessibilityLabel={`Rechazar solicitud de ${membership.user?.name ?? membership.user?.email ?? ''}`} />
      </View>
    </View>
  );
}

/**
 * @description Displays a metric card for the admin panel.
 * @param {{ label: string; value?: number }} props - Metric label and value.
 * @returns {JSX.Element} Metric view.
 */
function Metric({ theme, label, value }: { theme: Theme; label: string; value?: number }): JSX.Element {
  return <View style={styles.metric}><Text style={[styles.metricValue, { color: theme.text }]}>{value ?? '—'}</Text><Text style={[styles.muted, { color: theme.muted }]}>{label}</Text></View>;
}

/**
 * @description Wraps section content with loading, error, and retry states.
 * @param {{ title: string; error: Error | null; loading: boolean; onRetry: () => void; children: React.ReactNode }} props - Section state.
 * @returns {JSX.Element} Section view.
 */
function Section({ theme, title, error, loading, onRetry, children }: { theme: Theme; title: string; error: Error | null; loading: boolean; onRetry: () => void; children: ReactNode }): JSX.Element {
  return <View style={[styles.section, { borderColor: theme.border, backgroundColor: theme.surface }]}><Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>{loading ? <Text accessibilityRole="text" style={{ color: theme.text }}>Cargando…</Text> : null}{error ? <View><Text accessibilityRole="alert" style={{ color: theme.text }}>No se pudo cargar esta sección.</Text><Button title="Reintentar" accessibilityLabel={`Reintentar ${title}`} onPress={onRetry} /></View> : children}</View>;
}

/**
 * @description Formats an ISO date into a display-safe YYYY-MM-DD string.
 * @param {Date | string | null | undefined} value - Date or ISO string.
 * @returns {string} Formatted date or a neutral placeholder.
 */
function formatDate(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
  title: { fontSize: 28, fontWeight: '700' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
  tab: { borderWidth: 1, borderColor: 'transparent', borderRadius: 8 },
  content: { gap: 16, padding: 20 },
  section: { gap: 10, padding: 16, borderWidth: 1, borderColor: '#9ca3af', borderRadius: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '700' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metric: { minWidth: '44%', gap: 4 },
  metricValue: { fontSize: 22, fontWeight: '700' },
  rows: { gap: 8 },
  row: { borderBottomWidth: 1, gap: 4, paddingVertical: 10 },
  rowTitle: { fontSize: 16, fontWeight: '600' },
  muted: {},
  error: { fontWeight: '600' },
  pagination: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  actionRow: { alignItems: 'center', flexDirection: 'row', gap: 8, marginTop: 4 },
});