import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Proveedor } from '../sdks/mobile-v1/typescript/src/models/Proveedor';
import type { ProvidersApiClient } from './providers-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ProveedoresSurfaceProps {
  api: ProvidersApiClient;
  onEdit?: (provider: Proveedor) => void;
  onNew?: () => void;
}

/**
 * @description Lists providers with search, metrics, and CRUD actions.
 * @param {ProveedoresSurfaceProps} props - Authenticated providers API adapter.
 * @returns {JSX.Element} Accessible themed providers surface.
 */
export function ProveedoresSurface({ api, onEdit, onNew }: ProveedoresSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [providers, setProviders] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setProviders(response.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadProviders();
  }, [loadProviders]);

  const filtered = useMemo(() => providers.filter((p) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (p.nombre?.toLowerCase().includes(term)) ||
      (p.contacto?.toLowerCase().includes(term)) ||
      (p.direccion?.toLowerCase().includes(term)) ||
      (p.telefono?.toLowerCase().includes(term))
    );
  }), [providers, search]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await api.remove(id);
      setProviders((prev) => prev.filter((p) => p.vendorId !== id));
    } catch {
      setDeletingId(null);
    } finally {
      setDeletingId(null);
    }
  }, [api]);

  return (
    <Screen title="Proveedores" accessibilityLabel="Proveedores">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Con contacto" value={filtered.filter((p) => p.contacto).length} />
          <MetricCard label="Con contrato" value={filtered.filter((p) => p.contrato).length} />
        </View>
      </Section>

      <Section title="Buscar">
        <TextField
          label="Buscar proveedor"
          value={search}
          onChangeText={setSearch}
          placeholder="Nombre, contacto o direccion"
        />
      </Section>

      <Section
        title="Lista"
        error={error}
        loading={loading}
        onRetry={() => void loadProviders()}
        accessibilityLabel="Lista de proveedores"
      >
        <View style={styles.actions}>
          <AppButton label="Nuevo proveedor" onPress={() => onNew?.()} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadProviders()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            No hay proveedores para mostrar.
          </Text>
        ) : null}
        {!loading && !error ? filtered.map((provider, index) => (
          <ProviderRow
            key={provider.vendorId ?? `provider-${index}`}
            provider={provider}
            onEdit={() => onEdit?.(provider)}
            onDelete={() => handleDelete(provider.vendorId ?? '')}
            isDeleting={deletingId === provider.vendorId}
          />
        )) : null}
      </Section>
    </Screen>
  );
}

interface ProviderRowProps {
  provider: Proveedor;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}

/**
 * @description Displays a provider summary row with edit and delete actions.
 * @param {ProviderRowProps} props - Provider data and callbacks.
 * @returns {JSX.Element} Provider row with name, info, and action buttons.
 */
export const ProviderRow = memo(function ProviderRow({ provider, onEdit, onDelete, isDeleting }: ProviderRowProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <View accessible accessibilityLabel={`Proveedor ${provider.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>
          {provider.nombre ?? 'Sin nombre'}
        </Text>
        <View style={styles.rowActions}>
          <AppButton label="Editar" onPress={onEdit} variant="secondary" />
          <AppButton
            label={isDeleting ? '...' : 'Eliminar'}
            onPress={onDelete}
            variant="destructive"
            disabled={isDeleting}
          />
        </View>
      </View>
      {provider.contacto ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Contacto: {provider.contacto}
        </Text>
      ) : null}
      {provider.direccion ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Direccion: {provider.direccion}
        </Text>
      ) : null}
      {provider.telefono ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Tel: {provider.telefono}
        </Text>
      ) : null}
      {provider.vendorCode ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Codigo: {provider.vendorCode}
        </Text>
      ) : null}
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
  rowActions: { flexDirection: 'row', gap: 4 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
