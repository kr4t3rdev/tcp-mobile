import { memo, useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Moneda } from './exchange-converter-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface ExchangeSurfaceProps {
  api: { listMonedas(): Promise<{ items: Moneda[] }>; convertir(params: { monto: number; origen: string; destino: string }): Promise<{ resultado: number; tasa: number }> };
  onBack?: () => void;
}

export function ExchangeSurface({ api }: ExchangeSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [monedas, setMonedas] = useState<Moneda[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [monto, setMonto] = useState('');
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [resultado, setResultado] = useState<{ resultado: number; tasa: number } | null>(null);

  const loadMonedas = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await api.listMonedas(); setMonedas(r.items ?? []); }
    catch (e) { setError(e instanceof Error ? e : new Error('Error de conexion')); }
    finally { setLoading(false); }
  }, [api]);

  useEffect(() => { void loadMonedas(); }, [loadMonedas]);

  const principal = useMemo(() => monedas.find((m) => m.esPrincipal), [monedas]);

  useEffect(() => {
    if (!loading && principal && !origen) setOrigen(principal.codigo);
    if (!loading && principal && !destino) setDestino(principal.monedaId);
  }, [loading, principal, origen, destino]);

  const handleConvertir = useCallback(async () => {
    if (!monto || !origen || !destino) return;
    try { const r = await api.convertir({ monto: parseFloat(monto), origen, destino }); setResultado(r); }
    catch { setResultado(null); }
  }, [api, monto, origen, destino]);

  return (
    <Screen title="Exchange" accessibilityLabel="Exchange">
      <Section title="Resumen">
        <View style={styles.metrics}>
          <MetricCard label="Monedas" value={monedas.length} />
          <MetricCard label="Principal" value={principal?.codigo ?? '-'} />
        </View>
      </Section>
      <Section title="Convertir" error={error} loading={loading} onRetry={() => void loadMonedas()}>
        <View style={styles.form}>
          <TextField label="Monto" value={monto} onChangeText={setMonto} placeholder="100" />
          <TextField label="Moneda Origen" value={origen} onChangeText={setOrigen} placeholder="USD" />
          <TextField label="Moneda Destino" value={destino} onChangeText={setDestino} placeholder="EUR" />
          <AppButton label="Convertir" onPress={handleConvertir} variant="primary" />
        </View>
        {resultado ? (
          <View style={styles.result}>
            <Text style={[styles.resultText, { color: theme.colors.label }]}>Resultado: ${resultado.resultado.toFixed(2)}</Text>
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Tasa: {resultado.tasa}</Text>
          </View>
        ) : null}
      </Section>
      <Section title="Tasas Actuales">
        {!loading && !error ? monedas.map((moneda, i) => (
          <MonedaRow key={moneda.monedaId ?? `m-${i}`} moneda={moneda} />
        )) : null}
      </Section>
    </Screen>
  );
}

const MonedaRow = memo(function MonedaRow({ moneda }: { moneda: Moneda }): JSX.Element {
  const { theme } = useAppearance();
  return (
    <View accessible accessibilityLabel={`Moneda ${moneda.nombre}`} style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{moneda.simbolo} {moneda.nombre}</Text>
        {moneda.esPrincipal ? <View style={[styles.badge, { backgroundColor: theme.colors.tint }]}><Text style={[styles.badgeText, { color: theme.colors.onTint }]}>Principal</Text></View> : null}
      </View>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Código: {moneda.codigo}</Text>
      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Tasa: {moneda.tasaCambio}</Text>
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
  form: { gap: 12 },
  result: { marginTop: 12, gap: 4 },
  resultText: { fontSize: 20, fontWeight: '700' },
});
