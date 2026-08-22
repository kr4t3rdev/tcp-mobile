import { useCallback, useEffect, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { MiEmpresa } from './company-api';
import { useAppearance } from './theme';
import { AppButton, Screen, Section, TextField } from './components';

interface MiEmpresaSurfaceProps {
  api: { get(): Promise<MiEmpresa>; update(params: any): Promise<MiEmpresa> };
  onBack?: () => void;
}

export function MiEmpresaSurface({ api }: MiEmpresaSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [empresa, setEmpresa] = useState<MiEmpresa | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ nombre: '', razonSocial: '', rfc: '', direccion: '', telefono: '', email: '' });

  const loadEmpresa = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.get(); setEmpresa(r); setForm({ nombre: r.nombre ?? '', razonSocial: r.razonSocial ?? '', rfc: r.rfc ?? '', direccion: r.direccion ?? '', telefono: r.telefono ?? '', email: r.email ?? '' }); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadEmpresa(); }, [loadEmpresa]);

  const handleSave = useCallback(async () => {
    try { await api.update(form); setEditing(false); await loadEmpresa(); }
    catch { /* ignore */ }
  }, [api, form, loadEmpresa]);

  return (
    <Screen title="Mi Empresa" accessibilityLabel="Mi Empresa">
      <Section title="Información" error={error} loading={loading} onRetry={() => void loadEmpresa()}>
        {editing ? (
          <View style={styles.form}>
            <TextField label="Nombre" value={form.nombre} onChangeText={(v) => setForm((p) => ({ ...p, nombre: v }))} />
            <TextField label="Razón Social" value={form.razonSocial} onChangeText={(v) => setForm((p) => ({ ...p, razonSocial: v }))} />
            <TextField label="RFC" value={form.rfc} onChangeText={(v) => setForm((p) => ({ ...p, rfc: v }))} />
            <TextField label="Dirección" value={form.direccion} onChangeText={(v) => setForm((p) => ({ ...p, direccion: v }))} />
            <TextField label="Teléfono" value={form.telefono} onChangeText={(v) => setForm((p) => ({ ...p, telefono: v }))} />
            <TextField label="Email" value={form.email} onChangeText={(v) => setForm((p) => ({ ...p, email: v }))} />
            <View style={styles.actions}>
              <AppButton label="Guardar" onPress={handleSave} variant="primary" />
              <AppButton label="Cancelar" onPress={() => setEditing(false)} variant="secondary" />
            </View>
          </View>
        ) : empresa ? (
          <View style={styles.info}>
            <InfoRow label="Nombre" value={empresa.nombre} theme={theme} />
            <InfoRow label="Razón Social" value={empresa.razonSocial} theme={theme} />
            <InfoRow label="RFC" value={empresa.rfc} theme={theme} />
            <InfoRow label="Dirección" value={empresa.direccion} theme={theme} />
            <InfoRow label="Teléfono" value={empresa.telefono} theme={theme} />
            <InfoRow label="Email" value={empresa.email} theme={theme} />
            <InfoRow label="Moneda" value={empresa.monedaPrincipal} theme={theme} />
            <AppButton label="Editar" onPress={() => setEditing(true)} variant="primary" />
          </View>
        ) : null}
      </Section>
    </Screen>
  );
}

function InfoRow({ label, value, theme }: { label: string; value?: string; theme: any }): JSX.Element {
  return (
    <View style={[styles.row, { borderBottomColor: theme.colors.separator }]}>
      <Text style={[styles.label, { color: theme.colors.secondaryLabel }]}>{label}</Text>
      <Text style={[styles.value, { color: theme.colors.label }]}>{value || '-'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  info: { gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1 },
  label: { fontSize: 15 },
  value: { fontSize: 15, fontWeight: '500' },
});
