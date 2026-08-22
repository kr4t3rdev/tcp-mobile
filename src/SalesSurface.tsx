import { useCallback, useEffect, useState, type JSX } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { GetSalesIdResponse, Sale } from '../sdks/mobile-v1/typescript/src';
import type { SalesApiClient } from './sales-api';
import { buildSaleCreateRequest, type SaleFormState } from './sales-validation';
import { useAppearance } from './theme';
import { AppButton, Screen, Section, TextField } from './components';

interface SalesSurfaceProps {
  api: SalesApiClient;
  onNavigateToDashboard?: () => void;
}

const initialForm: SaleFormState = {
  puntoDeVentaId: '',
  productoId: '',
  cantidad: '',
  precioUnitario: '',
  observaciones: '',
};

/**
 * @description Lists, creates, edits, and cancels sales using the existing mobile API contract.
 * @param {SalesSurfaceProps} props - Authenticated sales API adapter.
 * @returns {JSX.Element} Accessible themed sales surface.
 */
export function SalesSurface({ api, onNavigateToDashboard }: SalesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [sales, setSales] = useState<Sale[]>([]);
  const [form, setForm] = useState<SaleFormState>(initialForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ descuento: '', observaciones: '' });
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [detail, setDetail] = useState<GetSalesIdResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadSales = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.list();
      setSales(response.items);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexión'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  const updateForm = (field: keyof SaleFormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError(null);
  };

  const handleCreate = async () => {
    const result = buildSaleCreateRequest(form);
    if (!result.request) {
      setFormError(result.error);
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await api.create(result.request);
      setForm(initialForm);
      await loadSales();
    } catch (createError) {
      setFormError('No se pudo crear la venta. Verifica los datos e inténtalo nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const beginEdit = (sale: Sale) => {
    if (!sale.ventaId) return;
    setEditingSaleId(sale.ventaId);
    setEditForm({ descuento: String(sale.descuento ?? 0), observaciones: sale.observaciones ?? '' });
    setActionError(null);
  };

  const showDetail = async (sale: Sale) => {
    if (!sale.ventaId) return;
    setDetail(null);
    setDetailLoading(true);
    setActionError(null);
    try {
      setDetail(await api.get(sale.ventaId));
    } catch {
      setActionError('No se pudo cargar el detalle de la venta.');
    } finally {
      setDetailLoading(false);
    }
  };

  const saveUpdate = async () => {
    if (!editingSaleId) return;
    const descuento = Number(editForm.descuento);
    if (!Number.isInteger(descuento) || descuento < 0 || editForm.observaciones.length > 500) {
      setActionError('El descuento debe ser un entero no negativo y las observaciones no pueden superar 500 caracteres.');
      return;
    }
    setActionLoading(true);
    setActionError(null);
    try {
      await api.update(editingSaleId, { descuento, observaciones: editForm.observaciones.trim() });
      setEditingSaleId(null);
      await loadSales();
    } catch {
      setActionError('No se pudo actualizar la venta. Verifica su estado y permisos.');
    } finally {
      setActionLoading(false);
    }
  };

  const confirmCancel = (sale: Sale) => {
    if (!sale.ventaId) return;
    Alert.alert(
      'Anular venta',
      'La anulación puede revertir inventario y conciliaciones. ¿Deseas continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Anular', style: 'destructive', onPress: () => void cancelSale(sale.ventaId as string) },
      ],
    );
  };

  const cancelSale = async (saleId: string) => {
    setActionLoading(true);
    setActionError(null);
    try {
      await api.cancel(saleId, { motivo: null });
      setEditingSaleId(null);
      await loadSales();
    } catch {
      setActionError('No se pudo anular la venta. Puede pertenecer a un turno cerrado o tener efectos financieros.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Screen title="Ventas" accessibilityLabel="Ventas">
      {onNavigateToDashboard ? (
        <AppButton label="Abrir resumen" onPress={onNavigateToDashboard} variant="secondary" />
      ) : null}

      <Section title="Crear venta">
        <TextField label="Punto de venta" value={form.puntoDeVentaId} onChangeText={(value) => updateForm('puntoDeVentaId', value)} />
        <TextField label="Producto" value={form.productoId} onChangeText={(value) => updateForm('productoId', value)} />
        <TextField label="Cantidad" value={form.cantidad} onChangeText={(value) => updateForm('cantidad', value)} keyboardType="decimal-pad" />
        <TextField label="Precio unitario" value={form.precioUnitario} onChangeText={(value) => updateForm('precioUnitario', value)} keyboardType="decimal-pad" />
        <TextField label="Observaciones (opcional)" value={form.observaciones} onChangeText={(value) => updateForm('observaciones', value)} />
        {formError ? <Text accessibilityRole="alert" style={[styles.formError, { color: theme.colors.label }]}>{formError}</Text> : null}
        <AppButton label={submitting ? 'Creando…' : 'Crear venta'} onPress={() => void handleCreate()} disabled={submitting} />
      </Section>

      <Section
        title="Ventas registradas"
        error={error}
        loading={loading}
        onRetry={() => void loadSales()}
        accessibilityLabel="Ventas registradas"
      >
        <AppButton label="Actualizar" onPress={() => void loadSales()} disabled={loading || submitting} variant="secondary" />
        {actionError ? <Text accessibilityRole="alert" style={[styles.formError, { color: theme.colors.label }]}>{actionError}</Text> : null}
        {detailLoading ? <Text style={[styles.loading, { color: theme.colors.secondaryLabel }]}>Cargando detalle…</Text> : null}
        {detail ? <SaleDetail detail={detail} /> : null}
        {!loading && !error && sales.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay ventas para mostrar.</Text> : null}
        {!loading && !error ? sales.map((sale, index) => (
          <SaleRow
            key={sale.ventaId ?? `venta-${index}`}
            sale={sale}
            editing={editingSaleId === sale.ventaId}
            editForm={editForm}
            actionLoading={actionLoading}
            onDetail={() => void showDetail(sale)}
            onEdit={() => beginEdit(sale)}
            onChangeEdit={setEditForm}
            onSave={() => void saveUpdate()}
            onCancel={() => confirmCancel(sale)}
          />
        )) : null}
      </Section>
    </Screen>
  );
}

interface SaleRowProps {
  sale: Sale;
  editing: boolean;
  editForm: { descuento: string; observaciones: string };
  actionLoading: boolean;
  onDetail: () => void;
  onEdit: () => void;
  onChangeEdit: (form: { descuento: string; observaciones: string }) => void;
  onSave: () => void;
  onCancel: () => void;
}

/**
 * @description Displays a sale summary with edit and detail actions.
 * @param {SaleRowProps} props - Sale, editing state, and action callbacks.
 * @returns {JSX.Element} Sale row with inline actions.
 */
function SaleRow({ sale, editing, editForm, actionLoading, onDetail, onEdit, onChangeEdit, onSave, onCancel }: SaleRowProps): JSX.Element {
  const { theme } = useAppearance();
  return (
    <View accessible accessibilityLabel={`Venta ${sale.ventaId ?? 'sin identificador'}`} style={styles.row}>
      <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{sale.ventaId ?? 'Venta sin identificador'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Punto de venta: {sale.puntoDeVentaId ?? 'No disponible'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Total: {sale.total ?? 'No disponible'}</Text>
      {editing ? (
        <View style={styles.actions}>
          <TextField label="Descuento" value={editForm.descuento} onChangeText={(value) => onChangeEdit({ ...editForm, descuento: value })} keyboardType="decimal-pad" />
          <TextField label="Observaciones" value={editForm.observaciones} onChangeText={(value) => onChangeEdit({ ...editForm, observaciones: value })} />
          <AppButton label="Guardar cambios" onPress={onSave} disabled={actionLoading} />
          <AppButton label="Anular venta" onPress={onCancel} disabled={actionLoading} variant="destructive" />
        </View>
      ) : (
        <View style={styles.actionRow}>
          <AppButton label="Ver detalle" onPress={onDetail} disabled={actionLoading} variant="secondary" />
          <AppButton label="Editar" onPress={onEdit} disabled={actionLoading} variant="secondary" />
        </View>
      )}
    </View>
  );
}

/**
 * @description Displays the detail response returned by the existing sales endpoint.
 * @param {{ detail: GetSalesIdResponse }} props - Sale detail payload.
 * @returns {JSX.Element} Sale detail summary.
 */
function SaleDetail({ detail }: { detail: GetSalesIdResponse }): JSX.Element {
  const { theme } = useAppearance();
  return (
    <View accessibilityLabel="Detalle de venta" style={[styles.detail, { borderColor: theme.colors.separator }]}>
      <Text style={[styles.rowTitle, { color: theme.colors.label }]}>Detalle {detail.ventaId ?? ''}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Cliente: {detail.clienteId ?? 'No disponible'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Subtotal: {detail.subtotal ?? 'No disponible'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Descuento: {detail.descuento ?? 0}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Total: {detail.total ?? 'No disponible'}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Líneas: {detail.items?.length ?? 0}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 10, marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  detail: { borderWidth: 1, borderRadius: 10, gap: 4, padding: 12 },
  empty: { fontWeight: '500' },
  formError: { fontWeight: '600' },
  loading: { fontWeight: '500' },
  muted: { fontSize: 15 },
  row: { gap: 4, paddingVertical: 10 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
});