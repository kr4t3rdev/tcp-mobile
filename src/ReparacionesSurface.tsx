import { useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import type { ReparacionesApiClient, ReparacionOrden, EstadoOrden } from './reparaciones-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ReparacionesSurfaceProps {
  api: ReparacionesApiClient;
}

type FormState = { clienteId: string; equipoTipoId: string; marca: string; modelo: string; numeroSerie: string; problema: string };

const EMPTY_FORM: FormState = { clienteId: '', equipoTipoId: '', marca: '', modelo: '', numeroSerie: '', problema: '' };

const ESTADOS = ['RECIBIDO', 'EN_DIAGNOSTICO', 'ESPERANDO_APROBACION', 'EN_REPARACION', 'ESPERANDO_REPUESTOS', 'TERMINADO', 'ENTREGADO', 'CANCELADO'] as const;

const statusColor = (estado: string, fallback: string, t: any) => {
  if (estado === 'TERMINADO' || estado === 'ENTREGADO') return t.colors.success;
  if (estado === 'RECIBIDO') return t.colors.tint;
  if (estado === 'CANCELADO') return t.colors.destructive;
  return fallback;
};

/**
 * @description Manages technical-service work orders (reparaciones): list, create, and status updates.
 * @param {ReparacionesSurfaceProps} props - Reparaciones API adapter.
 * @returns {JSX.Element} Accessible themed repairs surface.
 */
export function ReparacionesSurface({ api }: ReparacionesSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [ordenes, setOrdenes] = useState<ReparacionOrden[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [filterEstado, setFilterEstado] = useState<string>('TODOS');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<ReparacionOrden | null>(null);
  const [messg, setMessg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { const r = await api.list(); setOrdenes(r.items); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexión')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(
    () => filterEstado === 'TODOS' ? ordenes : ordenes.filter((o) => o.estado === filterEstado),
    [ordenes, filterEstado],
  );

  const onCreate = useCallback(async () => {
    if (!form.clienteId || !form.marca || !form.problema || !form.equipoTipoId) return;
    setSaving(true);
    setError(null);
    try {
      await api.create({
        clienteId: form.clienteId,
        equipoTipoId: form.equipoTipoId,
        marca: form.marca,
        modelo: form.modelo || undefined,
        numeroSerie: form.numeroSerie || undefined,
        problemaReportado: form.problema,
      });
      setForm(EMPTY_FORM);
      setCreating(false);
      setMessg('Orden creada');
      void load();
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Error al crear la orden'));
    } finally {
      setSaving(false);
    }
  }, [api, form, load]);

  const changeEstado = useCallback(async (orden: ReparacionOrden, estado: EstadoOrden) => {
    setSaving(true);
    try {
      await api.update(orden.ordenId, { estado });
      setMessg('Estado actualizado');
      void load();
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Error al actualizar'));
    } finally {
      setSaving(false);
      setSelected(null);
    }
  }, [api, load]);

  if (creating) {
    return (
      <Screen title="Nueva reparación" accessibilityLabel="Nueva reparación">
        <View style={styles.gap}>
          <Section title="Datos" error={error}>
            <View style={styles.gap}>
              <TextField label="Cliente ID" value={form.clienteId} onChangeText={(v) => setForm((f) => ({ ...f, clienteId: v }))} />
              <TextField label="Tipo de equipo (ID)" value={form.equipoTipoId} onChangeText={(v) => setForm((f) => ({ ...f, equipoTipoId: v }))} />
              <TextField label="Marca" value={form.marca} onChangeText={(v) => setForm((f) => ({ ...f, marca: v }))} />
              <TextField label="Modelo" value={form.modelo} onChangeText={(v) => setForm((f) => ({ ...f, modelo: v }))} />
              <TextField label="Número de serie" value={form.numeroSerie} onChangeText={(v) => setForm((f) => ({ ...f, numeroSerie: v }))} />
              <TextField label="Problema reportado" value={form.problema} onChangeText={(v) => setForm((f) => ({ ...f, problema: v }))} />
            </View>
          </Section>
          <View style={styles.actionsCol}>
            <AppButton label="Guardar" onPress={() => void onCreate()} disabled={saving || !form.clienteId || !form.marca || !form.problema} variant="primary" />
            <AppButton label="Cancelar" onPress={() => { setCreating(false); setForm(EMPTY_FORM); }} variant="secondary" />
          </View>
        </View>
      </Screen>
    );
  }

  if (selected) {
    return (
      <Screen title="Detalle de orden" accessibilityLabel="Detalle de orden">
        <Section title="Orden" error={null}>
          <View style={styles.gap}>
            <Text style={[styles.rowTitle, { color: theme.colors.label }]}>#{selected.numeroOrden}</Text>
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Cliente: {selected.clienteNombre ?? selected.clienteId}</Text>
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Equipo: {selected.equipoTipoNombre ?? selected.equipoTipoId} {selected.marca}</Text>
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Problema: {selected.problemaReportado}</Text>
          </View>
        </Section>
        <Section title="Actualizar estado" error={null}>
          <View style={styles.chipsCol}>
            {ESTADOS.map((e) => (
              <Pressable
                key={e}
                accessibilityRole="button"
                accessibilityLabel={`Estado a ${e}`}
                onPress={() => void changeEstado(selected, e)}
                style={[
                  styles.chip,
                  { borderColor: theme.colors.separator, backgroundColor: theme.colors.card },
                  selected.estado === e && { borderColor: theme.colors.tint, borderWidth: 2 },
                ]}
              >
                <Text style={[styles.chipText, { color: theme.colors.label }]}>{e}</Text>
              </Pressable>
            ))}
          </View>
        </Section>
        <View style={styles.actionsCol}>
          <AppButton label="Volver" onPress={() => setSelected(null)} variant="secondary" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="Reparaciones" accessibilityLabel="Reparaciones">
      <Section title="Resumen" error={error} loading={loading} onRetry={() => void load()} accessibilityLabel="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={ordenes.length} />
          <MetricCard label="Abiertas" value={ordenes.filter((o) => !['TERMINADO', 'ENTREGADO', 'CANCELADO'].includes(o.estado)).length} />
        </View>
      </Section>

      <Section title="Filtro" error={null}>
        <View style={styles.chipsCol}>
          {['TODOS', 'RECIBIDO', 'EN_DIAGNOSTICO', 'EN_REPARACION', 'TERMINADO', 'ENTREGADO', 'CANCELADO'].map((e) => (
            <Pressable
              key={e}
              accessibilityRole="button"
              accessibilityLabel={`Filtro ${e}`}
              onPress={() => setFilterEstado(e)}
              style={[
                styles.chip,
                { borderColor: theme.colors.separator, backgroundColor: theme.colors.card },
                filterEstado === e && { borderColor: theme.colors.tint, borderWidth: 2 },
              ]}
            >
              <Text style={[styles.chipText, { color: filterEstado === e ? theme.colors.tint : theme.colors.label }]}>{e}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <View style={styles.actionsCol}>
        <AppButton label="Nueva reparación" onPress={() => setCreating(true)} variant="primary" />
      </View>

      <Section title="Órdenes" error={error} loading={loading} onRetry={() => void load()} accessibilityLabel="Órdenes de reparación">
        {!loading && filtered.length === 0 ? (
          <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>No hay órdenes.</Text>
        ) : null}
        {filtered.map((o) => (
          <Pressable
            key={o.ordenId}
            accessible
            accessibilityRole="button"
            accessibilityLabel={`Orden ${o.numeroOrden}, ${o.clienteNombre ?? o.clienteId}`}
            onPress={() => setSelected(o)}
            style={[styles.row, { borderColor: theme.colors.separator }]}
          >
            <View style={styles.rowHead}>
              <Text style={[styles.rowTitle, { color: theme.colors.label }]}>
                #{o.numeroOrden} {o.clienteNombre ?? o.clienteId}
              </Text>
              <View style={[styles.badge, { backgroundColor: statusColor(o.estado, theme.colors.secondaryLabel, theme) }]}>
                <Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{o.estado}</Text>
              </View>
            </View>
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
              {o.equipoTipoNombre ?? o.equipoTipoId} {o.marca}{o.modelo ? ` ${o.modelo}` : ''}
            </Text>
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
              {o.problemaReportado ?? ''}
            </Text>
          </Pressable>
        ))}
      </Section>

      {messg ? (
        <Section title="Info" error={null}>
          <Text style={{ color: theme.colors.success }}>{messg}</Text>
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actionsCol: { gap: 8, marginTop: 12 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  chip: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: '600' },
  chipsCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gap: { gap: 12 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  muted: { fontSize: 15 },
  row: { paddingVertical: 10, borderWidth: 1, borderRadius: 10, marginBottom: 8, padding: 12 },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTitle: { fontSize: 16, fontWeight: '600' },
});