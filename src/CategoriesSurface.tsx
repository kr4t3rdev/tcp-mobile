import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Category } from './categories-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface CategoriesSurfaceProps {
  api: { list(): Promise<{ items: Category[] }>; create(params: { nombre: string; descripcion?: string; color?: string }): Promise<Category>; update(id: string, params: { nombre?: string; descripcion?: string | null; color?: string | null }): Promise<Category>; remove(id: string): Promise<void> };
  onBack?: () => void;
}

/**
 * @description Lists categories with search, metrics, and CRUD actions.
 * @param {CategoriesSurfaceProps} props - Authenticated categories API adapter.
 * @returns {JSX.Element} Accessible themed categories surface.
 */
export function CategoriesSurface({ api, onBack }: CategoriesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setCategories(response.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const filtered = useMemo(() => categories.filter((c) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (c.nombre?.toLowerCase().includes(term)) ||
      (c.descripcion?.toLowerCase().includes(term))
    );
  }), [categories, search]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await api.remove(id);
      setCategories((prev) => prev.filter((c) => c.categoryId !== id));
    } catch {
      setDeletingId(null);
    } finally {
      setDeletingId(null);
    }
  }, [api]);

  return (
    <Screen title="Categorias" accessibilityLabel="Categorias">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
        </View>
      </Section>

      <Section title="Buscar">
        <TextField
          label="Buscar categoria"
          value={search}
          onChangeText={setSearch}
          placeholder="Nombre o descripcion"
        />
      </Section>

      <Section
        title="Lista"
        error={error}
        loading={loading}
        onRetry={() => void loadCategories()}
        accessibilityLabel="Lista de categorias"
      >
        <View style={styles.actions}>
          <AppButton label="Nueva categoria" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadCategories()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            No hay categorias para mostrar.
          </Text>
        ) : null}
        {!loading && !error ? filtered.map((category, index) => (
          <CategoryRow
            key={category.categoryId ?? `category-${index}`}
            category={category}
            onEdit={() => {}}
            onDelete={() => handleDelete(category.categoryId ?? '')}
            isDeleting={deletingId === category.categoryId}
          />
        )) : null}
      </Section>
    </Screen>
  );
}

interface CategoryRowProps {
  category: Category;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}

/**
 * @description Displays a category summary row with edit and delete actions.
 * @param {CategoryRowProps} props - Category data and callbacks.
 * @returns {JSX.Element} Category row with name and action buttons.
 */
export const CategoryRow = memo(function CategoryRow({ category, onEdit, onDelete, isDeleting }: CategoryRowProps): JSX.Element {
  const { theme } = useAppearance();

  return (
    <View accessible accessibilityLabel={`Categoria ${category.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>
          {category.nombre ?? 'Sin nombre'}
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
      {category.descripcion ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          {category.descripcion}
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
