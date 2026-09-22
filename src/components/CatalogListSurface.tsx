import { type JSX, type ReactNode } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, View, type ListRenderItem } from 'react-native';
import { useAppearance } from '../theme';
import { MetricCard } from './MetricCard';
import { Section } from './Section';
import { TextField } from './TextField';

export interface ListMetric {
  label: string;
  value: number | string;
}

export interface CatalogListSurfaceProps<T> {
  title: string;
  accessibilityLabel: string;
  metrics?: ListMetric[];
  headerContent?: ReactNode;
  searchLabel?: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  listTitle: string;
  listAccessibilityLabel: string;
  emptyText: string;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  actions?: ReactNode;
  data: T[];
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T, index: number) => string;
}

/**
 * @description List screen shell driven by a virtualized FlatList. The header
 *              carries the large title, the Resumen metrics, the search field and
 *              the list section header with its actions and loading/empty/error states;
 *              rows render as recycled list items below it.
 * @param {CatalogListSurfaceProps<T>} props - Header state, list data, and row renderer.
 * @returns {JSX.Element} Virtualized themed list surface.
 */
export function CatalogListSurface<T>({
  title,
  accessibilityLabel,
  metrics,
  headerContent,
  searchLabel,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  listTitle,
  listAccessibilityLabel,
  emptyText,
  loading,
  error,
  onRetry,
  actions,
  data,
  renderItem,
  keyExtractor,
}: CatalogListSurfaceProps<T>): JSX.Element {
  const { theme } = useAppearance();
  const hasSearch = searchValue !== undefined && onSearchChange !== undefined;
  const isEmpty = !loading && !error && data.length === 0;

  const header = (
    <View style={styles.header}>
      <Text maxFontSizeMultiplier={1.35} style={[styles.title, { color: theme.colors.label }]}>{title}</Text>
      {metrics && metrics.length > 0 ? (
        <Section title="Resumen">
          <View style={styles.metrics}>
            {metrics.map((metric) => (
              <MetricCard key={metric.label} label={metric.label} value={metric.value} />
            ))}
          </View>
        </Section>
      ) : null}
      {headerContent ?? null}
      {hasSearch ? (
        <Section title="Buscar">
          <TextField
            label={searchLabel ?? 'Buscar'}
            value={searchValue ?? ''}
            onChangeText={(value) => onSearchChange?.(value)}
            placeholder={searchPlaceholder}
          />
        </Section>
      ) : null}
      <Section
        title={listTitle}
        error={error}
        loading={loading}
        onRetry={onRetry}
        accessibilityLabel={listAccessibilityLabel}
      >
        {actions ? <View style={styles.actions}>{actions}</View> : null}
        {isEmpty ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>{emptyText}</Text>
        ) : null}
      </Section>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.avoiding}
      >
        <FlatList
          accessibilityLabel={accessibilityLabel}
          data={loading || error ? [] : data}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ItemSeparatorComponent={RowSeparator}
          ListHeaderComponent={header}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        />
      </KeyboardAvoidingView>
    </View>
  );
}

function RowSeparator(): JSX.Element {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  avoiding: { flex: 1 },
  content: { paddingHorizontal: 20, paddingVertical: 12 },
  header: { gap: 16, paddingBottom: 16 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: 0.3 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  actions: { flexDirection: 'row', gap: 8 },
  empty: { fontWeight: '500' },
  separator: { height: 12 },
});
