import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Usuario } from './users-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface UsuariosSurfaceProps {
  api: { list(): Promise<{ items: Usuario[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}

const ROLE_COLORS: Record<string, string> = { admin: '#ff3b30', manager: '#007aff', dependiente: '#34c759', economico: '#ff9500' };

export function UsuariosSurface({ api }: UsuariosSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadUsuarios = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setUsuarios(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadUsuarios(); }, [loadUsuarios]);

  const filtered = useMemo(() => usuarios.filter((u) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (u.nombre?.toLowerCase().includes(t)) || (u.email?.toLowerCase().includes(t)) || (u.role?.toLowerCase().includes(t));
  }), [usuarios, search]);

  const activos = filtered.filter((u) => u.estado === 'ACTIVO').length;

  return (
    <Screen title="Usuarios" accessibilityLabel="Usuarios">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Activos" value={activos} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar usuario" value={search} onChangeText={setSearch} placeholder="Nombre, email o rol" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadUsuarios()} accessibilityLabel="Lista de usuarios">
        <View style={styles.actions}>
          <AppButton label="Nuevo usuario" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadUsuarios()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay usuarios para mostrar.</Text> : null}
        {!loading && !error ? filtered.map((usuario, i) => (
          <UsuarioRow key={usuario.usuarioId ?? `u-${i}`} usuario={usuario} />
        )) : null}
      </Section>
    </Screen>
  );
}

const UsuarioRow = memo(function UsuarioRow({ usuario }: { usuario: Usuario }): JSX.Element {
  const { theme } = useAppearance();
  const roleColor = ROLE_COLORS[usuario.role] ?? '#8e8e93';
  return (
    <View accessible accessibilityLabel={`Usuario ${usuario.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{usuario.nombre}</Text>
        <View style={[styles.badge, { backgroundColor: roleColor }]}><Text style={styles.badgeText}>{usuario.role}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>{usuario.email}</Text>
      {usuario.ultimoAcceso ? <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Último acceso: {usuario.ultimoAcceso}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  empty: { fontWeight: '500' },
  muted: { fontSize: 15 },
  row: { gap: 4, paddingVertical: 10 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
