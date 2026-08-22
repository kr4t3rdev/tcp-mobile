import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Transferencia, EstadoTransferencia } from './transfers-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface TransfersSurfaceProps {
  api: { list(): Promise<{ items: Transferencia[] }>; remove(id: string): Promise<void> };
  onBack?: () => void;
}

const ESTADO_COLORS: Record<EstadoTransferencia, string> = {
  PENDIENTE: '#ff9500',
  EN_TRANSITO: '#007aff',
  COMPLETADA: '#34c759',
  CANCELADA: '#ff3b30',
  PARCIAL: '#af52de',
};

/**
 * @description Lists inventory transfers between warehouses with search and metrics.
 * @param {TransfersSurfaceProps} props - Authenticated transfers API adapter.
 * @returns {JSX.Element} Accessible themed transfers surface.
 */
export function TransfersSurface({ api, onBack }: TransfersSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [transfers, setTransfers] = useState<Transferencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadTransfers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setTransfers(response.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadTransfers();
  }, [loadTransfers]);

  const filtered = useMemo(() => transfers.filter((t) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (t.numeroTransferencia?.toLowerCase().includes(term)) ||
      (t.descripcion?.toLowerCase().includes(term)) ||
      (t.producto?.nombre?.toLowerCase().includes(term)) ||
      (t.origen?.nombre?.toLowerCase().includes(term)) ||
      (t.destino?.nombre?.toLowerCase().includes(term))
    );
  }), [transfers, search]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await api.remove(id);
      setTransfers((prev) => prev.filter((t) => t.transferenciaId !== id));
    } catch {
      setDeletingId(null);
    } finally {
      setDeletingId(null);
    }
  }, [api]);

  const pendingCount = transfers.filter((t) => t.estado === 'PENDIENTE').length;
  const inTransitCount = transfers.filter((t) => t.estado === 'EN_TRANSITO').length;
  const completedCount = transfers.filter((t) => t.estado === 'COMPLETADA').length;

  return (
    <Screen title="Transferencias" accessibilityLabel="Transferencias">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Pendientes" value={pendingCount} />
          <MetricCard label="En tránsito" value={inTransitCount} />
          <MetricCard label="Completadas" value={completedCount} />
        </View>
      </Section>

      <Section title="Buscar">
        <TextField
          label="Buscar transferencia"
          value={search}
          onChangeText={setSearch}
          placeholder="Número, producto, origen o destino"
        />
      </Section>

      <Section
        title="Lista"
        error={error}
        loading={loading}
        onRetry={() => void loadTransfers()}
        accessibilityLabel="Lista de transferencias"
      >
        <View style={styles.actions}>
          <AppButton label="Nueva transferencia" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadTransfers()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>
            No hay transferencias para mostrar.
          </Text>
        ) : null}
        {!loading && !error ? filtered.map((transfer, index) => (
          <TransferRow
            key={transfer.transferenciaId ?? `transfer-${index}`}
            transfer={transfer}
            onCancel={() => handleDelete(transfer.transferenciaId ?? '')}
            isDeleting={deletingId === transfer.transferenciaId}
          />
        )) : null}
      </Section>
    </Screen>
  );
}

interface TransferRowProps {
  transfer: Transferencia;
  onCancel: () => void;
  isDeleting: boolean;
}

/**
 * @description Displays a transfer summary row with status and actions.
 * @param {TransferRowProps} props - Transfer data and callbacks.
 * @returns {JSX.Element} Transfer row with details and status badge.
 */
export const TransferRow = memo(function TransferRow({ transfer, onCancel, isDeleting }: TransferRowProps): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = ESTADO_COLORS[transfer.estado] ?? theme.colors.secondaryLabel;

  return (
    <View accessible accessibilityLabel={`Transferencia ${transfer.numeroTransferencia ?? transfer.transferenciaId}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <View style={styles.rowInfo}>
          <Text style={[styles.rowTitle, { color: theme.colors.label }]}>
            {transfer.numeroTransferencia ?? 'Sin número'}
          </Text>
          <View style={[styles.badge, { backgroundColor: statusColor }]}>
            <Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{transfer.estado}</Text>
          </View>
        </View>
        {transfer.estado === 'PENDIENTE' ? (
          <AppButton
            label={isDeleting ? '...' : 'Cancelar'}
            onPress={onCancel}
            variant="destructive"
            disabled={isDeleting}
          />
        ) : null}
      </View>
      {transfer.producto ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Producto: {transfer.producto.nombre}
        </Text>
      ) : null}
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
        Cantidad: {transfer.cantidad}
      </Text>
      {transfer.origen ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Origen: {transfer.origen.nombre}
        </Text>
      ) : null}
      {transfer.destino ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          Destino: {transfer.destino.nombre}
        </Text>
      ) : null}
      {transfer.descripcion ? (
        <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
          {transfer.descripcion}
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
  rowInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
