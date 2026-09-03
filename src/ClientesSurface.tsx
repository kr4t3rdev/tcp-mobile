import { useCallback, useEffect, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Cliente } from '../sdks/mobile-v1/typescript/src/models/Cliente';
import type { ClientsApiClient } from './clients-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ClientesSurfaceProps {
  api: ClientsApiClient;
  onEdit?: (client: Cliente) => void;
  onNew?: () => void;
}

/**
 * @description Lists clients with search, metrics, and CRUD actions.
 * @param {ClientesSurfaceProps} props - Authenticated clients API adapter.
 * @returns {JSX.Element} Accessible themed clients surface.
 */
export function ClientesSurface({ api, onEdit, onNew }: ClientesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [clients, setClients] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setClients(response.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  const filtered = clients.filter((c) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (c.nombre?.toLowerCase().includes(term)) ||
      (c.direccion?.toLowerCase().includes(term)) ||
      (c.telefono?.toLowerCase().includes(term))
    );
  });

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await api.remove(id);
      setClients((prev) => prev.filter((c) => c.clienteId !== id));
    } catch {
      setDeletingId(null);
    } finally {
      setDeletingId(null);
    }
  }, [api]);

  return (
    <Screen title="Clientes" accessibilityLabel="Clientes">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Con telefono" value={filtered.filter((c) => c.telefono).length} />
          <MetricCard label="Con direccion" value={filtered.filter((c) => c.direccion).length} />
        </View>
      </Section>

      <Section title="Buscar">
        <TextField
          label="Buscar cliente"
          value={search}
          onChangeText={setSearch}
          placeholder="Nombre, direccion o telefono"
        />
      </Section>

      <Section
        title="Lista"
        error={error}
        loading={loading}
        onRetry={() => void loadClients()}
        accessibilityLabel="Lista de clientes"
      >
        <View style={styles.actions}>
          <AppButton label="Nuevo cliente" onPress={() => onNew?.()} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadClients()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            No hay clientes para mostrar.
          </Text>
        ) : null}
        {!loading && !error ? filtered.map((client, index) => (
          <ClientRow
            key={client.clienteId ?? `client-${index}`}
            client={client}
            onEdit={() => onEdit?.(client)}
            onDelete={() => handleDelete(client.clienteId ?? '')}
            isDeleting={deletingId === client.clienteId}
          />
        )) : null}
      </Section>
    </Screen>
  );
}

interface ClientRowProps {
  client: Cliente;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}

/**
 * @description Displays a client summary row with edit and delete actions.
 * @param {ClientRowProps} props - Client data and callbacks.
 * @returns {JSX.Element} Client row with name, contact info, and action buttons.
 */
function ClientRow({ client, onEdit, onDelete, isDeleting }: ClientRowProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <View accessible accessibilityLabel={`Cliente ${client.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>
          {client.nombre ?? 'Sin nombre'}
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
      {client.direccion ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Direccion: {client.direccion}
        </Text>
      ) : null}
      {client.telefono ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Tel: {client.telefono}
        </Text>
      ) : null}
      {client.numeroContrato ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Contrato: {client.numeroContrato}
        </Text>
      ) : null}
    </View>
  );
}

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
