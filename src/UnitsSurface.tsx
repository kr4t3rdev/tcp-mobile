import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Unit } from './units-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface UnitsSurfaceProps {
  api: { list(): Promise<{ items: Unit[] }>; create(params: { nombre: string; abreviatura: string; descripcion?: string }): Promise<Unit>; update(id: string, params: { nombre?: string; abreviatura?: string; descripcion?: string | null }): Promise<Unit>; remove(id: string): Promise<void> };
  onBack?: () => void;
}

/**
 * @description Lists units with search, metrics, and CRUD actions.
 * @param {UnitsSurfaceProps} props - Authenticated units API adapter.
 * @returns {JSX.Element} Accessible themed units surface.
 */
export function UnitsSurface({ api, onBack }: UnitsSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadUnits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setUnits(response.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadUnits();
  }, [loadUnits]);

  const filtered = useMemo(() => units.filter((u) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (u.nombre?.toLowerCase().includes(term)) ||
      (u.abreviatura?.toLowerCase().includes(term)) ||
      (u.descripcion?.toLowerCase().includes(term))
    );
  }), [units, search]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await api.remove(id);
      setUnits((prev) => prev.filter((u) => u.unitId !== id));
    } catch {
      setDeletingId(null);
    } finally {
      setDeletingId(null);
    }
  }, [api]);

  return (
    <Screen title="Unidades" accessibilityLabel="Unidades">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
        </View>
      </Section>

      <Section title="Buscar">
        <TextField
          label="Buscar unidad"
          value={search}
          onChangeText={setSearch}
          placeholder="Nombre, abreviatura o descripcion"
        />
      </Section>

      <Section
        title="Lista"
        error={error}
        loading={loading}
        onRetry={() => void loadUnits()}
        accessibilityLabel="Lista de unidades"
      >
        <View style={styles.actions}>
          <AppButton label="Nueva unidad" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadUnits()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            No hay unidades para mostrar.
          </Text>
        ) : null}
        {!loading && !error ? filtered.map((unit, index) => (
          <UnitRow
            key={unit.unitId ?? `unit-${index}`}
            unit={unit}
            onEdit={() => {}}
            onDelete={() => handleDelete(unit.unitId ?? '')}
            isDeleting={deletingId === unit.unitId}
          />
        )) : null}
      </Section>
    </Screen>
  );
}

interface UnitRowProps {
  unit: Unit;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}

/**
 * @description Displays a unit summary row with edit and delete actions.
 * @param {UnitRowProps} props - Unit data and callbacks.
 * @returns {JSX.Element} Unit row with name, abbreviation, and action buttons.
 */
export const UnitRow = memo(function UnitRow({ unit, onEdit, onDelete, isDeleting }: UnitRowProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <View accessible accessibilityLabel={`Unidad ${unit.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <View style={styles.rowInfo}>
          <Text style={[styles.rowTitle, { color: theme.colors.label }]}>
            {unit.nombre ?? 'Sin nombre'}
          </Text>
          <Text style={[styles.abbreviation, { color: theme.colors.tint }]}>
            ({unit.abreviatura})
          </Text>
        </View>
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
      {unit.descripcion ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          {unit.descripcion}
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
  rowInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  abbreviation: { fontSize: 15, fontWeight: '500' },
  rowActions: { flexDirection: 'row', gap: 4 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
