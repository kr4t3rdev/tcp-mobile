# Tareas — offline-ios-mvp

## Auditoría posterior — pendiente

- [x] Restauración en frío: RED/GREEN; conserva caché y token ante fallo
  temporal. Ver `evidence.md`.
- [x] Refresh concurrente y contexto de sesión: éxito/fallo compartidos,
  logout, cambio de empresa y refresh viejo/nuevo pasan; suite Swift completa
  posterior: 186 aprobadas, 0 fallidas, 1 omitida. Ver `evidence.md`.
- [x] Aislamiento de contexto y fallback offline del detalle: pruebas dirigidas
  pasan; 401/403 no usan caché. Ver `evidence.md`.
- [x] Acción real de “Reintentar” aceptada en iPhone: con el mock en 503 la
  pantalla mostró el error y el botón; al restaurar el servidor el reintento
  descargó `snapshot` y `changes` con 200. Ver `evidence.md` §4.
- [x] Encabezado dentro de FlatList y mock Expo; RED, pruebas dirigidas,
  typecheck y suite locales. RED→GREEN formal del mock el 2026-12-11 y CI del
  PR #1 en verde (run `48709255819`); ver `evidence.md` §10. Scroll en
  dispositivo pendiente.
- [x] Aceptación en iPhone: `.complete`, login sintético, Reintentar, catálogo
  cacheado en frío, pull-to-refresh offline y VoiceOver/scroll verificados
  (RED/GREEN + suite 188/0/1 y confirmación física). Quedan XCUITest y Dynamic
  Type como pendientes separados. La política offline de 24 h requiere decisión;
  reanudación automática y cola de escrituras siguen fuera de este alcance y no
  se implementan sin esa decisión.

Estados: `[ ]` pendiente, `[~]` en curso, `[x]` hecho y probado localmente,
`[!]` bloqueado, `[d]` hecho pero solo en dispositivo/entorno pendiente.

## Lote A — MVP y huecos

- [x] **FMD-IOS-00** Inventario reproducible, matriz por operación, baseline y
  bloqueos de entorno (`inventory.md`, `evidence.md`).
- [~] **FMD-IOS-01** Aceptación del catálogo existente.
  - [x] Cobertura añadida: paginación 205, sin caché, fallo de delta con caché
    caliente, búsqueda por los tres códigos, forma real de `/products`.
  - [x] RED observado: 3 pruebas seleccionadas, 7 assertions fallidas;
    `.xcresult` en `/tmp/fmd-red-01.xcresult`, log en `/tmp/fmd-red-01.log`.
  - [x] GREEN: las 3 pruebas seleccionadas pasan en iOS 27.2;
    `.xcresult` en `/tmp/fmd-green-01.xcresult`.
  - [x] Suite completa: **155 tests, 0 failures**, iOS 27.2;
    `.xcresult` en `/tmp/fmd-suite-01.xcresult`.
  - [x] Pull-to-refresh sin red: RED con 2 fallos (la lista desaparecía y el
    estado volvía a `.loading`); GREEN manteniendo el catálogo visible y el
    fallback a caché; suite **188 tests, 0 fallos, 1 omitida**. Ver
    `evidence.md` §4.
  - [x] VoiceOver y scroll verificados en iPhone con el catálogo cacheado.
  - [x] XCUITest y Dynamic Type: nuevo target `FinanceMDMUITests` (6 pruebas de
    navegación + 2 de Dynamic Type) en verde; RED por identificadores ausentes.
    Incluye el argumento `-UITestCleanSession` para no depender del estado del
    simulador. Ver `evidence.md` §11.
- [ ] **FMD-IOS-02** Núcleo local y scopes (protección, backup, corrupción,
  migración, generación/cancelación, dos usuarios/tenants/orígenes).
  - [x] RED observado para exclusión de backup:
    `testSavedCatalogIsExcludedFromBackup` esperaba `true` y recibió `false`;
    `.xcresult` en `/tmp/fmd-red-ios02-backup.xcresult`.
  - [x] GREEN: el archivo queda excluido del backup;
    `/tmp/fmd-green-ios02-backup.xcresult`.
  - [x] Suite completa tras backup/corrupción/legacy:
    **158 tests, 0 failures**; `.xcresult` en
    `/tmp/fmd-suite-ios02-final.xcresult`.
  - [x] Caché corrupta: se descarta, se elimina y puede reemplazarse;
    test existente confirmado con nueva cobertura.
  - [x] Formato legacy sin cursor/metadata incremental: sigue decodificando;
    los campos añadidos opcionales hacen innecesaria una migración destructiva.
  - [x] Aislamiento por origen probado; junto con el aislamiento por usuario y
    tenant, el scope no cruza catálogos.
  - [x] Slash final normalizado en el origen; mismo scope/caché.
  - [x] Verificación efectiva de `.complete` en iPhone físico: test dirigido
    aprobado; el simulador devuelve metadata ausente incluso para un archivo de
    control creado con `FileManager.setAttributes`.
  - [ ] Verificación física de `.complete` en la **caché de respuestas**
    (`OfflineResponseCacheTests/testSavedResponseUsesCompleteFileProtection`):
    la del catálogo ya pasó 1/1 (§6), esta no se había ejecutado en el
    dispositivo. El 2026-12-11 el iPhone figuraba *paired* pero Xcode no lograba
    conectarlo (túnel caído; el puerto USB mostraba `usbmuxd` sin túnel estable);
    el usuario lo desbloqueó y conectó, y aun así `xcodebuild` agotó el
    `-destination-timeout 600`. Falta reproducirlo con el iPhone desbloqueado y
    conectado por cable. La implementación ya aplica `.complete`
    (`OfflineResponseCache.swift:134,152,158`). Ver `evidence.md` §10.
  - [x] Normalización de slash final comprobada.
  - [x] Suite completa: **161 tests, 0 failures, 1 skip** por metadata de
    protección no expuesta en Simulator; `.xcresult` en
    `/tmp/fmd-suite-ios02-protection-final.xcresult`.
  - [x] Concurrencia: RED observó que la carga antigua reemplazaba la nueva en
    estado y caché; `/tmp/fmd-red-ios02-concurrent-load-async.xcresult`.
  - [x] Concurrencia: GREEN tras proteger cargas con generación; prueba dirigida
    pasa en `/tmp/fmd-green-ios02-concurrent-load.xcresult`.
  - [x] Suite completa tras la protección de cargas obsoletas: **162 tests,
    0 failures, 1 skip** (metadata `.complete` no disponible en Simulator);
    `/tmp/fmd-suite-ios02-concurrent-load.xcresult`.
  - [x] Suite completa tras el caso de origen: **159 tests, 0 failures**;
    `.xcresult` en `/tmp/fmd-suite-ios02-origin-final.xcresult`.
  - [x] Inyección de caché y token store en `SessionManager`/`APIClient` sin
    cambiar la conducta de producción.
  - [x] Arranque sin red: RED confirmó que un fallo `.network` en `/auth/me`
    borraba el catálogo; `/tmp/fmd-red-ios02-restore-cache.xcresult`.
  - [x] GREEN: solo `.unauthorized` limpia el estado local; el catálogo y el
    refresh token sobreviven a errores de red o servidor;
    `/tmp/fmd-green-ios02-restore-cache.xcresult`.
- [x] **FMD-IOS-03** Bootstrap y delta (cursor inválido → snapshot, transacción
  cursor+cambios, tombstones, replay, reinicio entre páginas).
  - [x] Cursor inválido: RED confirmó que el 400 `INVALID_SYNC_CURSOR` dejaba el
    catálogo vacío, no pedía snapshot y conservaba el cursor caducado;
    `/tmp/fmd-red-ios03-invalid-cursor.xcresult`.
  - [x] GREEN: `APIError` conserva el `code` y `synchronize` reinicia snapshot una
    sola vez por carga; `/tmp/fmd-green-ios03-invalid-cursor.xcresult`.
  - [x] Suite completa tras la recuperación de cursor: **163 tests, 0 failures,
    1 skip**; `/tmp/fmd-suite-ios03-invalid-cursor.xcresult`.
  - [x] Cursor inválido reincidente: la carga falla sin bucle y no sobrescribe la
    caché; comportamiento ya implementado, sin RED legítimo.
  - [x] Reinicio entre páginas: fallo de red en página 2 sin caché previa no
    escribe archivo parcial y el reintento empieza en página 1; comportamiento
    ya implementado, sin RED legítimo.
  - [x] Suite completa con las coberturas de cursor y páginas: **165 tests,
    0 failures, 1 skip**; `/tmp/fmd-suite-ios03-final.xcresult`.
  - [x] Transacción cursor+cambios: cada página de delta guarda productos y
    cursor en una sola escritura; el snapshot no se persiste hasta aplicar los
    cambios. Cubierto por la prueba de página 2 (sin archivo parcial).
  - [x] Tombstone sobre producto existente: DELETE lo retira de la vista y de la
    caché y avanza el cursor; `/tmp/fmd-check-ios03-tombstone-replay.xcresult`.
  - [x] Replay idempotente: el mismo delta aplicado en dos cargas no duplica ni
    resucita productos; `/tmp/fmd-check-ios03-tombstone-replay.xcresult`.
  - [x] Suite completa con tombstone/replay: **169 tests, 0 failures, 1 skip**;
    `/tmp/fmd-suite-ios03-complete.xcresult`.
- [ ] **FMD-IOS-04** Job aislado de Playwright/permisos/integración/contrato y
  smoke de staging autorizado.
- [!] **FMD-IOS-05** Política offline y reapertura sin red — requiere decisión de
  Michel (24 h propuestas, no activas).
- [ ] **FMD-IOS-06** Motor de reanudación.
- [ ] **FMD-IOS-07** Outbox/borradores desactivado por defecto.
- [ ] **FMD-IOS-08** Centro de sincronización y conflictos.
- [~] **FMD-IOS-09** Contrato móvil y patrones online (incluye corregir drift de
  `/products` y documentar escrituras faltantes).
  - [x] 403 no expira la sesión ni borra la caché: se propaga
    `.forbidden(message:)` con el mensaje del backend. RED con 5 aserciones en
    `/tmp/fmd-red-ios09-forbidden-session.xcresult`; GREEN en
    `/tmp/fmd-green-ios09-forbidden-session.xcresult`.
  - [ ] Corregir `docs/openapi/mobile-v1.json` y regenerar el SDK en el repo
    backend (bloqueado hasta autorización de ese repo).

## Lote B/C — cortes verticales

- [~] **FMD-IOS-10** Maestros y catálogo (detalle offline, escaneo si se aprueba).
  - [x] Inyección de la caché del catálogo en `ProductDetailViewModel` y paso de
    usuario/tenant desde la sesión, sin cambio de conducta.
  - [x] RED: con red caída y el producto en caché, el detalle mostraba
    `failed("Error de red…")`; el caso 401 ya fallaba correctamente.
    `/tmp/fmd-red-ios10-detail-offline.xcresult`.
  - [x] GREEN: cae al catálogo cacheado solo ante `.network` o 5xx, con aviso de
    datos guardados; 401/403 no usan caché. Prueba dirigida:
    `/tmp/fmd-green-ios10-detail-offline.xcresult`.
  - [x] Suite completa: **171 tests, 0 failures, 1 skip**;
    `/tmp/fmd-suite-ios10-detail-offline.xcresult`.
  - [x] Auditoría de rutas de Gestión contra el backend real
    (`TCP-worktrees/crm-fidelizacion`): **137 endpoints únicos, 0 rutas
    faltantes y 0 desajustes de método**. Los 404 de Gestión provenían del mock
    sintético, no de la app.
  - [x] Caché offline genérica de respuestas GET en
    `Core/Cache/OfflineResponseCache.swift` y `CachedFetcher.swift`: clave
    SHA-256 por origen/usuario/tenant/método/ruta/query, protección `.complete`,
    exclusión de backup, escritura atómica, descarte de archivos corruptos y
    limpieza al cerrar sesión. Fallback solo en red/5xx; nunca en 401/403.
  - [x] Caché en listas y detalles de Gestión: categorías, almacenes,
    proveedores, unidades, listas de precios, puntos de venta y stock masivo,
    con aviso “Sin conexión · datos guardados” y fecha, sin caducidad.
  - [x] Mock sintético ampliado con datos ficticios para todos los endpoints de
    Gestión (incluido `includeZero` en stock). Ver `evidence.md` §5.
  - [x] Suite completa tras caché de Gestión: **217 tests, 0 fallos, 2 omitidas**.
  - [x] Detalle offline de filas nunca abiertas: el detalle se reconstruye
    desde la lista cacheada cuando el fallo es de red/5xx; un id ausente sigue
    fallando. Ver `evidence.md` §6.
  - [x] Aceptación física del detalle offline en iPhone: con el mock en 503 y
    el dispositivo sin red, el detalle de un proveedor nunca abierto online se
    mostró con el aviso “Sin conexión · datos guardados”. Ver `evidence.md` §7.
  - [x] Revisión de código antes del commit: 3 hallazgos altos corregidos
    (401 sin caché, publicación protegida del archivo, POST sin reintento
    automático) y medios cerrados en una segunda ronda. Ver `evidence.md` §8-9.
  - [x] Suite completa final: **226 tests, 0 fallos, 2 omitidas**.
- [ ] **FMD-IOS-11** Inventario.
- [ ] **FMD-IOS-12** Ventas, ofertas y facturas.
- [ ] **FMD-IOS-13** Compras y recepciones.
- [ ] **FMD-IOS-14** Producción.
- [ ] **FMD-IOS-15** Servicios, contratos y reparaciones.
- [ ] **FMD-IOS-16** Gastos y finanzas.
- [ ] **FMD-IOS-17** RR. HH., permisos y configuración.
- [ ] **FMD-IOS-18** Inicio, navegación y experiencia final.

## Lote D — entrega

- [ ] **FMD-IOS-19** Matriz de fiabilidad y privacidad.
- [ ] **FMD-IOS-20** Candidato de release y rollback.
- [ ] **FMD-IOS-21** Aceptación final y documentación.

## Siguiente tarea exacta

Decisión pendiente del usuario para desbloquear el resto:

1. URL remota autorizada para empujar `feat/offline-ios-products-cache`.
2. Autorización para tocar el repo backend (`Inventario`/`TCP`): FMD-IOS-04
   (job Playwright aislado) y FMD-IOS-09 (contrato `mobile-v1.json` + SDK).
3. Confirmación de FMD-IOS-05 (política offline/24 h) antes de FMD-IOS-06/07/08.
4. iPhone físico para `.complete`, VoiceOver y revisión de FMD-IOS-01.

Trabajo iOS sin dependencias externas que queda: refresco al volver a primer
plano (FMD-IOS-06 parcial). No tiene RED unitario posible sin target de UI.

## RED en cola (no implementar antes de observar el fallo)

No hay RED pendiente confirmado. Los siguientes comportamientos están
bloqueados por decisión o autorización, no por falta de código:

- FMD-IOS-05/06/07/08: política offline y reapertura sin red.
- FMD-IOS-04: job de Playwright en el backend.
- FMD-IOS-09 (resto): contrato/SDK del backend.
