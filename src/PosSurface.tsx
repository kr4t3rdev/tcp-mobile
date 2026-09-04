import { useCallback, useEffect, useMemo, useState, type JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PosApiClient, PuntoVenta, Turno, EsperadosArqueo, ArqueoInput, CuadrePayload } from './pos-api';
import { useAppearance } from './theme';
import { AppButton, MetricCard, Screen, Section, TextField } from './components';

interface PosSurfaceProps {
  api: PosApiClient;
}

type ViewName = 'pv' | 'turno' | 'arqueo' | 'cuadre';

const CUP_DENO = [
  ['billetes1000Cup', 100000],
  ['billetes500Cup', 50000],
  ['billetes200Cup', 20000],
  ['billetes100Cup', 10000],
  ['billetes50Cup', 5000],
  ['billetes20Cup', 2000],
  ['billetes10Cup', 1000],
  ['billetes5Cup', 500],
  ['billetes1Cup', 100],
] as const;
const USD_DENO = [
  ['billetes100Usd', 10000],
  ['billetes50Usd', 5000],
  ['billetes20Usd', 2000],
  ['billetes10Usd', 1000],
  ['billetes5Usd', 500],
  ['billetes1Usd', 100],
] as const;

function pesoLabel(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * @description Working POS surface: lists points of sale, opens/closes shifts, registers cash count, shows closure report.
 * @param {PosSurfaceProps} props - Mobile POS API client.
 * @returns {JSX.Element} Operational POS surface.
 */
export function PosSurface({ api }: PosSurfaceProps): JSX.Element {
  const { theme } = useAppearance();
  const [view, setView] = useState<ViewName>('pv');
  const [puntos, setPuntos] = useState<PuntoVenta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pvSel, setPvSel] = useState<PuntoVenta | null>(null);
  const [turno, setTurno] = useState<Turno | null>(null);
  const [fondoCup, setFondoCup] = useState('');
  const [fondoUsd, setFondoUsd] = useState('');
  const [esperados, setEsperados] = useState<EsperadosArqueo | null>(null);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [totalTarjeta, setTotalTarjeta] = useState('');
  const [totalTransferencia, setTotalTransferencia] = useState('');
  const [totalCredito, setTotalCredito] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [cuadre, setCuadre] = useState<CuadrePayload | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api.listPuntosVenta()
      .then((r) => { if (active) setPuntos(r.items); })
      .catch((e: Error) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api]);

  const openPv = useCallback(async (pv: PuntoVenta) => {
    setPvSel(pv);
    setTurno(null);
    setEsperados(null);
    setMessage(null);
    setNote(null);
    setView('turno');
    setLoading(true);
    try {
      const r = await api.getTurnoActivo(pv.pvId);
      setTurno(r.turno);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión');
    } finally {
      setLoading(false);
    }
  }, [api]);

  const openShift = useCallback(async () => {
    if (!pvSel) return;
    setLoading(true);
    try {
      const r = await api.abrirTurno({
        puntoDeVentaId: pvSel.pvId,
        fondoInicialCup: Number(fondoCup || 0),
        fondoInicialUsd: Number(fondoUsd || 0),
      });
      setTurno(r.turno);
      setFondoCup('');
      setFondoUsd('');
      setMessage('Turno abierto');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al abrir turno');
    } finally {
      setLoading(false);
    }
  }, [api, pvSel, fondoCup, fondoUsd]);

  const openArqueo = useCallback(async () => {
    if (!turno) return;
    setLoading(true);
    try {
      const esp = await api.getEsperados(turno.turnoId);
      setEsperados(esp);
      setView('arqueo');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar esperados');
    } finally {
      setLoading(false);
    }
  }, [api, turno]);

  const counted = useMemo(() => {
    let cup = 0;
    for (const [k, v] of CUP_DENO) cup += (Number(counts[k]) || 0) * v;
    cup += Number(counts.monedasCup) || 0;
    let usd = 0;
    for (const [k, v] of USD_DENO) usd += (Number(counts[k]) || 0) * v;
    usd += Number(counts.monedasUsd) || 0;
    return { cup, usd };
  }, [counts]);

  const saveArqueo = useCallback(async () => {
    if (!turno) return;
    setLoading(true);
    try {
      const payload: ArqueoInput = {
        turnoId: turno.turnoId,
        ...Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v) || 0])),
        totalTarjeta: Number(totalTarjeta || 0),
        totalTransferencia: Number(totalTransferencia || 0),
        totalCredito: Number(totalCredito || 0),
        observaciones: observaciones || undefined,
      };
      const r = await api.registrarArqueo(payload);
      setNote(r.advertencia ?? 'Arqueo registrado');
      setCounts({});
      setTotalTarjeta('');
      setTotalTransferencia('');
      setTotalCredito('');
      setObservaciones('');
      setEsperados(null);
      setView('turno');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al registrar arqueo');
    } finally {
      setLoading(false);
    }
  }, [api, turno, counts, totalTarjeta, totalTransferencia, totalCredito, observaciones]);

  const openCuadre = useCallback(async () => {
    if (!turno) return;
    setLoading(true);
    try {
      const c = await api.getCuadre(turno.turnoId);
      setCuadre(c);
      setView('cuadre');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar cuadre');
    } finally {
      setLoading(false);
    }
  }, [api, turno]);

  const closeTurno = useCallback(async () => {
    if (!turno) return;
    setLoading(true);
    try {
      const r = await api.cerrarTurno(turno.turnoId);
      setTurno(null);
      setCuadre(null);
      setMessage(r.turno.estado === 'CERRADO' ? 'Turno cerrado' : `Estado: ${r.turno.estado}`);
      setView('pv');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cerrar turno');
    } finally {
      setLoading(false);
    }
  }, [api, turno]);

  const back = useCallback(() => {
    setError(null);
    if (view === 'turno') { setView('pv'); setPvSel(null); setTurno(null); }
    else if (view === 'arqueo' || view === 'cuadre') setView('turno');
    else setView('pv');
  }, [view]);

  return (
    <Screen title="Puntos de Venta" accessibilityLabel="Puntos de Venta">
      {view !== 'pv' ? <AppButton label="Volver" onPress={back} variant="secondary" /> : null}
      {error ? (
        <Section title="Error" error={null}>
          <Text style={[styles.err, { color: theme.colors.destructive }]}>{error}</Text>
        </Section>
      ) : null}

      {view === 'pv' ? (
        <Section title="Puntos de venta" loading={loading} error={null} accessibilityLabel="Lista de puntos de venta">
          {!loading && puntos.length === 0 ? (
            <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>No hay puntos de venta.</Text>
          ) : null}
          {puntos.map((pv) => (
            <View
              key={pv.pvId}
              style={[styles.card, { borderColor: theme.colors.separator, backgroundColor: theme.colors.card }]}
            >
              <View style={styles.cardRow}>
                <Text style={[styles.cardTitle, { color: theme.colors.label }]}>{pv.nombre}</Text>
                <AppButton label="Entrar" onPress={() => void openPv(pv)} variant="secondary" />
              </View>
              <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
                {pv.ubicacion ?? 'Sin ubicación'} · {pv.tipoCaja}
              </Text>
            </View>
          ))}
        </Section>
      ) : null}

      {message ? (
        <Section title="Info" error={null}>
          <Text style={{ color: theme.colors.success }}>{message}</Text>
        </Section>
      ) : null}

      {view === 'turno' && pvSel ? (
        turno ? (
          <>
            <Section title="Turno activo" accessibilityLabel="Turno activo">
              <View style={styles.metrics}>
                <MetricCard label="Ventas" value={turno.ventasCount ?? 0} />
                <MetricCard label="Total" value={`$${((turno.ventasTotal ?? 0)).toFixed(2)}`} />
                <MetricCard label="Fondo CUP" value={pesoLabel(turno.fondoInicialCup)} />
              </View>
            </Section>
            <Section title="Acciones del turno" error={null}>
              <View style={styles.actionsCol}>
                <AppButton label="Registrar arqueo" onPress={() => void openArqueo()} disabled={loading} variant="primary" />
                <AppButton label="Ver cuadre" onPress={() => void openCuadre()} disabled={loading} variant="secondary" />
              </View>
            </Section>
          </>
        ) : (
          <Section title="Abrir turno" error={null} loading={loading}>
            <View style={styles.gap}>
              <TextField label="Fondo inicial CUP" value={fondoCup} onChangeText={setFondoCup} keyboardType="decimal-pad" placeholder="0" />
              <TextField label="Fondo inicial USD" value={fondoUsd} onChangeText={setFondoUsd} keyboardType="decimal-pad" placeholder="0" />
              <View style={styles.actionsCol}>
                <AppButton label="Abrir turno" onPress={() => void openShift()} disabled={loading} variant="primary" />
              </View>
            </View>
          </Section>
        )
      ) : null}

      {view === 'arqueo' && turno ? (
        <>
          <Section title="Efectivo esperado" error={null} accessibilityLabel="Efectivo esperado">
            <View style={styles.metrics}>
              <MetricCard label="CUP" value={pesoLabel(esperados?.esperadoEfectivoCup ?? 0)} />
              <MetricCard label="Tarjeta" value={pesoLabel(esperados?.esperadoTarjeta ?? 0)} />
              <MetricCard label="Transfer." value={pesoLabel(esperados?.esperadoTransferencia ?? 0)} />
            </View>
          </Section>
          <Section title="Conteo CUP" error={null}>
            <View style={styles.gap}>
              {CUP_DENO.map(([k, den]) => (
                <TextField
                  key={k}
                  label={`Billete $${(den / 100)}`}
                  value={counts[k] ?? ''}
                  onChangeText={(v) => setCounts((c) => ({ ...c, [k]: v }))}
                  keyboardType="decimal-pad"
                  placeholder="0"
                />
              ))}
              <TextField label="Monedas CUP" value={counts.monedasCup ?? ''} onChangeText={(v) => setCounts((c) => ({ ...c, monedasCup: v }))} keyboardType="decimal-pad" placeholder="0" />
            </View>
          </Section>
          <Section title="Conteo USD" error={null}>
            <View style={styles.gap}>
              {USD_DENO.map(([k, den]) => (
                <TextField
                  key={k}
                  label={`Billete $${(den / 100)}`}
                  value={counts[k] ?? ''}
                  onChangeText={(v) => setCounts((c) => ({ ...c, [k]: v }))}
                  keyboardType="decimal-pad"
                  placeholder="0"
                />
              ))}
              <TextField label="Monedas USD" value={counts.monedasUsd ?? ''} onChangeText={(v) => setCounts((c) => ({ ...c, monedasUsd: v }))} keyboardType="decimal-pad" placeholder="0" />
            </View>
          </Section>
          <Section title="Otros métodos" error={null}>
            <View style={styles.gap}>
              <TextField label="Tarjeta" value={totalTarjeta} onChangeText={setTotalTarjeta} keyboardType="decimal-pad" placeholder="0" />
              <TextField label="Transferencia" value={totalTransferencia} onChangeText={setTotalTransferencia} keyboardType="decimal-pad" placeholder="0" />
              <TextField label="Crédito" value={totalCredito} onChangeText={setTotalCredito} keyboardType="decimal-pad" placeholder="0" />
              <TextField label="Observaciones" value={observaciones} onChangeText={setObservaciones} placeholder="" />
            </View>
          </Section>
          <Section title="Resumen" error={null}>
            <View style={styles.metrics}>
              <MetricCard label="Contado CUP" value={pesoLabel(counted.cup)} />
              <MetricCard label="Contado USD" value={pesoLabel(counted.usd)} />
            </View>
          </Section>
          <View style={styles.actionsCol}>
            <AppButton label="Guardar arqueo" onPress={() => void saveArqueo()} disabled={loading} variant="primary" />
          </View>
        </>
      ) : null}

      {view === 'cuadre' && turno ? (
        <>
          {cuadre ? (
            <>
              <Section title="Resumen" error={null}>
                <View style={styles.metrics}>
                  <MetricCard label="Ventas" value={cuadre.resumen?.totalVendido ?? 0} />
                  <MetricCard label="Monto" value={`$${(cuadre.totalVentaTurno ?? 0).toFixed(2)}`} />
                  <MetricCard label="Dif. CUP" value={pesoLabel(cuadre.arqueo?.diferenciaCup ?? 0)} />
                </View>
              </Section>
              <Section title="Productos" error={null} accessibilityLabel="Productos del cuadre">
                {!cuadre.productos.length ? (
                  <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>Sin ventas en el turno.</Text>
                ) : (
                  cuadre.productos.map((p) => (
                    <View key={p.id} style={styles.row}>
                      <Text style={[styles.rowTitle, { color: theme.colors.label }]}>{p.nombre}</Text>
                      <Text style={[styles.muted, { color: theme.colors.secondaryLabel }]}>
                        Vendido: {p.vendidoEnTurno} · Restante: {p.restante} · ${p.precioVenta.toFixed(2)}
                      </Text>
                    </View>
                  ))
                )}
              </Section>
            </>
          ) : null}
          {note ? (
            <Section title="Nota" error={null}>
              <Text style={{ color: theme.colors.success }}>{note}</Text>
            </Section>
          ) : null}
          <View style={styles.actionsCol}>
            <AppButton label="Cerrar turno" onPress={() => void closeTurno()} disabled={loading || !cuadre} variant="primary" />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actionsCol: { gap: 8, marginTop: 12 },
  card: { borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 10 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  err: { fontSize: 15 },
  gap: { gap: 8 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  muted: { fontSize: 15 },
  row: { gap: 3, paddingVertical: 8 },
  rowTitle: { fontSize: 16, fontWeight: '600' },
});