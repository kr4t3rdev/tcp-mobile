import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { CuentaBancaria, CuentasBancariasApiClient } from './bank-accounts-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface BankAccountsSurfaceProps {
  api: CuentasBancariasApiClient;
  onBack?: () => void;
}

export function BankAccountsSurface({ api }: BankAccountsSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [cuentas, setCuentas] = useState<CuentaBancaria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');

  const loadCuentas = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.list(); setCuentas(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadCuentas(); }, [loadCuentas]);

  const filtered = useMemo(() => cuentas.filter((c) => {
    if (!search.trim()) return true;
    const t = search.toLowerCase();
    return (c.banco?.toLowerCase().includes(t)) || (c.numero?.toLowerCase().includes(t));
  }), [cuentas, search]);

  const saldoTotal = filtered.reduce((sum, c) => sum + c.saldo, 0);

  return (
    <Screen title="Cuentas Bancarias" accessibilityLabel="Cuentas Bancarias">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Total" value={filtered.length} />
          <MetricCard label="Saldo Total" value={`$${saldoTotal.toFixed(2)}`} />
        </View>
      </Section>
      <Section title="Buscar">
        <TextField label="Buscar cuenta" value={search} onChangeText={setSearch} placeholder="Banco o número" />
      </Section>
      <Section title="Lista" error={error} loading={loading} onRetry={() => void loadCuentas()} accessibilityLabel="Lista de cuentas bancarias">
        <View style={styles.actions}>
          <AppButton label="Nueva cuenta" onPress={() => {}} disabled={loading} variant="primary" />
          <AppButton label="Actualizar" onPress={() => void loadCuentas()} disabled={loading} variant="secondary" />
        </View>
        {!loading && !error && filtered.length === 0 ? <Text style={[styles.empty, { color: theme.colors.secondaryLabel }]}>No hay cuentas bancarias.</Text> : null}
        {!loading && !error ? filtered.map((cuenta, i) => (
          <CuentaRow key={cuenta.cuentaBancariaId ?? `c-${i}`} cuenta={cuenta} />
        )) : null}
      </Section>
    </Screen>
  );
}

const CuentaRow = memo(function CuentaRow({ cuenta }: { cuenta: CuentaBancaria }): JSX.Element {
  const { theme } = useAppearance();
  const statusColor = cuenta.estado === 'ACTIVA' ? theme.colors.success : theme.colors.secondaryLabel;
  return (
    <View accessible accessibilityLabel={`Cuenta ${cuenta.banco}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{cuenta.banco}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>{cuenta.estado}</Text></View>
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>#{cuenta.numero}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Saldo: ${cuenta.saldo} {cuenta.moneda ?? 'USD'}</Text>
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
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
