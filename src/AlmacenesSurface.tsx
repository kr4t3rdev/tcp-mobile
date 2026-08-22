import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Warehouse } from '../sdks/mobile-v1/typescript/src/models/Warehouse';
import type { WarehousesApiClient } from './warehouses-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface AlmacenesSurfaceProps {
  api: WarehousesApiClient;
  onEdit?: (warehouse: Warehouse) => void;
  onNew?: () => void;
}

/**
 * @description Lists warehouses with search, metrics, and CRUD actions.
 * @param {AlmacenesSurfaceProps} props - Authenticated warehouses API adapter.
 * @returns {JSX.Element} Accessible themed warehouses surface.
 */
export function AlmacenesSurface({ api, onEdit, onNew }: AlmacenesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadWarehouses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setWarehouses(response.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadWarehouses();
  }, [loadWarehouses]);

  const filtered = useMemo(() => warehouses.filter((w) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (w.nombre?.toLowerCase().includes(term))
    );
  }), [warehouses, search]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await api.remove(id);
      setWarehouses((prev) => prev.filter((w) => w.almacenId !== id));
    } catch {
      setDeletingId(null);
    } finally {
      setDeletingId(null);
    }
  }, [api]);

  return (
    <Screen title="Almacenes" accessibilityLabel="Almacenes">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
        </View>
      </Section>

      <Section title="Buscar">
        <TextField
          label="Buscar almacen"
          value={search}
          onChangeText={setSearch}
          placeholder="Nombre del almacen"
        />
      </Section>

      <Section
        title="Lista"
        error={error}
        loading={loading}
        onRetry={() => void loadWarehouses()}
        accessibilityLabel="Lista de almacenes"
      >
        <View style={styles.actions}>
          <AppButton label="Nuevo almacen" onPress={() => onNew?.()} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadWarehouses()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            No hay almacenes para mostrar.
          </Text>
        ) : null}
        {!loading && !error ? filtered.map((warehouse, index) => (
          <WarehouseRow
            key={warehouse.almacenId ?? `warehouse-${index}`}
            warehouse={warehouse}
            onEdit={() => onEdit?.(warehouse)}
            onDelete={() => handleDelete(warehouse.almacenId ?? '')}
            isDeleting={deletingId === warehouse.almacenId}
          />
        )) : null}
      </Section>
    </Screen>
  );
}

interface WarehouseRowProps {
  warehouse: Warehouse;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}

/**
 * @description Displays a warehouse summary row with edit and delete actions.
 * @param {WarehouseRowProps} props - Warehouse data and callbacks.
 * @returns {JSX.Element} Warehouse row with name and action buttons.
 */
export const WarehouseRow = memo(function WarehouseRow({ warehouse, onEdit, onDelete, isDeleting }: WarehouseRowProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <View accessible accessibilityLabel={`Almacen ${warehouse.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>
          {warehouse.nombre ?? 'Sin nombre'}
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
    </View>
  );
});

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  empty: { fontWeight: '500' },
  row: { gap: 4, paddingVertical: 10 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  rowActions: { flexDirection: 'row', gap: 4 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
