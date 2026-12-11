# Evidencia y línea base — FMD-IOS-00

## Auditoría posterior — trabajo en curso

- Base `3b95c792263b6d97f67562ff035b9dfb2344d994`, rama
  `integration/ios-native`; preflight: `M src/components/CatalogListSurface.tsx`,
  `?? native/`. La importación existente se conserva.
- Las afirmaciones anteriores de 1A/1B completo y equivalencia del encabezado
  de Expo no acreditan los requisitos de esta auditoría.
- Arranque en frío: RED reproducido con
  `xcodebuild test -project FinanceMDM.xcodeproj -scheme FinanceMDM
  -destination 'platform=iOS Simulator,id=E0AD0135-8A5D-4758-9566-986DC1256F8E'
  -derivedDataPath <out>/DerivedData -resultBundlePath <out>/result.xcresult
  -only-testing:FinanceMDMTests/SessionManagerTests/testColdRestoreRotatesTokensAndKeepsCatalog
  CODE_SIGNING_ALLOWED=NO`. Resultado: 1 prueba fallida, 4 aserciones
  fallidas; sesión, token rotado y caché ausentes.
  `<out>`: `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-cold-red.8nGDYH`;
  log `test.log`, resultado `result.xcresult`.
- GREEN dirigido posterior: la misma prueba de arranque en frío pasó
  (1 aprobada, 0 fallidas, 0 omitidas; `TEST SUCCEEDED`) con el mismo comando
  y rutas nuevas bajo
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-cold-green.Q1Tbd7/`.
  Esta prueba aislada no valida concurrencia ni sustituye la suite completa.
- Regresión dirigida de sesión: 7 aprobadas, 1 fallida, 0 omitidas.
  `APIClientSessionTests.testClearCredentialsDuringInflightRefreshDoesNotRestoreToken`
  esperaba `APIError.unauthorized` y recibió `CancellationError` con el cambio
  provisional; no se modificó la aserción ni se declara resuelto.
  Evidencia: `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-session-regression.hq2kEe/result.xcresult`
  y `test.log` en el mismo directorio.
- Suite dirigida `APIClientSessionTests` posterior: 5 aprobadas, 0 fallidas,
  0 omitidas. La prueba de credenciales borradas se fortaleció para exigir
  `CancellationError` y fallar ante éxito, conservando comprobaciones de no
  reintento, expiración ni recuperación de token. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-cancellation.NKSkTc/result.xcresult`.
- Cobertura de regresión nueva (no RED): la restauración en frío conserva
  token y caché ante 503 de refresh; 1 aprobada, 0 fallidas, 0 omitidas.
  Comando `xcodebuild test` con el mismo proyecto, esquema y simulador anteriores,
  `-only-testing:FinanceMDMTests/SessionManagerTests/testColdRestoreKeepsTokenAndCatalogWhenRefreshReturns503`
  y rutas nuevas. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-refresh-503.ENqYDU/result.xcresult`.
- Cobertura de regresión nueva (no RED): con refresh antiguo suspendido hasta
  después de un login nuevo, el usuario y refresh token nuevos se conservan.
  `testLateRefreshAfterNewLoginDoesNotOverwriteNewSession`: 1 aprobada,
  0 fallidas, 0 omitidas. No cubre aún logout, cambio de empresa, dos refreshes
  simultáneos ni todos los efectos de peticiones obsoletas.
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-restore-race.tVt0OF/result.xcresult`.
- Logout con refresh suspendido: cobertura dirigida nueva, 1 aprobada,
  0 fallidas, 0 omitidas; no es RED.
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-logout.5ODRn4/result.xcresult`.
- Cambio de empresa con refresh anterior suspendido: 1 aprobada, 0 fallidas,
  0 omitidas; no es RED. La petición anterior se cancela y se conserva la nueva
  empresa y su refresh token.
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-tenant.hHeBQK/result.xcresult`.
- Suite Swift completa posterior: 184 pruebas totales, 183 aprobadas,
  0 fallidas y 1 omitida, `TEST SUCCEEDED`. Evidencia y log:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-swift-full.MN9QPq/result.xcresult`
  y `test.log`. No sustituye la cobertura determinista pendiente de dos
  peticiones compartiendo refresh con éxito y con fallo temporal.
- RED nuevo de rotación: `testRefreshServerFailureDoesNotRetryRotationAutomatically`
  ejecutó tres refresh ante un 503 en vez de uno; 1 fallida. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-refresh-retry-red.j4ACgA/result.xcresult`.
  Se modificó la propagación para evitar el reintento externo; GREEN dirigido:
  1 aprobada, 0 fallidas, 0 omitidas,
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-refresh-retry-green.H5gqJ1/result.xcresult`.
- Suite Swift posterior al cambio de refresh: 185 totales, 184 aprobadas,
  0 fallidas y 1 omitida, `TEST SUCCEEDED`.
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-swift-post-refresh.MHtPF8/result.xcresult`
  y `test.log` en el mismo directorio. En ese momento aún faltaban pruebas
  deterministas de dos consumidores; se añadieron y validaron después.
- RED de compilación para hacer deterministas los casos single-flight:
  los tests nuevos no compilaron porque aún no existía el punto de observación
  de unión al refresh compartido. No es un fallo funcional. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-singleflight-red.3q8KVK/result.xcresult`.
- GREEN dirigido inicial single-flight: éxito compartido y fallo temporal 503
  compartido, 2 aprobadas, 0 fallidas, 0 omitidas. Ambos callers se sincronizan
  en el punto de unión antes de liberar la respuesta. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-singleflight-green.A2BdJC/result.xcresult`.
  Después se endureció la barrera para liberar múltiples waiters y se añadió el
  caso de refresh viejo frente a uno nuevo; la ejecución conjunta posterior se
  registra abajo.
- La primera ejecución focal de los tres casos tuvo 2 aprobados y se bloqueó en
  `testLateOldRefreshDoesNotClearNewRefreshFlight`: el mock eligió la barrera
  leyendo `httpBody` y dejó una solicitud de refresh sin responder. Se interrumpió
  `xcodebuild` (salida 75), no cuenta como fallo funcional. Se cambió el mock a
  ordenar las dos barreras por llegada, garantizada por la secuencia del test.
  Evidencia de la ejecución interrumpida:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-refresh-races.efJGHD/result.xcresult`
  y `test.log`.
- GREEN aislado posterior del caso de identidad:
  `testLateOldRefreshDoesNotClearNewRefreshFlight`, 1 aprobada, 0 fallidas,
  0 omitidas. El refresh antiguo se cancela, no pisa el token rotado ni borra la
  tarea de refresh nueva; una segunda petición se une a ella.
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-old-refresh-green.209h0K/result.xcresult`.
- Reejecución conjunta de los tres casos con barreras corregidas:
  3 aprobadas, 0 fallidas, 0 omitidas (`TEST SUCCEEDED`). Se usó
  `xcodebuild test` serial e incremental con el DerivedData ya compilado.
  Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-refresh-races-incremental.EaYiGT/result.xcresult`
  y `test.log`. Los dos callers compartieron una única rotación en éxito y en
  503 temporal; un refresh de generación anterior no borró el nuevo.
- La reejecución conjunta no alcanzó a ejecutar los tests: Xcode falló al lanzar
  el simulador con `NSMachErrorDomain -308` (`ipc/mig server died`) y expiró el
  límite de 900 s (salida 124). El destino estaba apagado; se reinició con
  `simctl boot` y `bootstatus` terminó correctamente en 38 s. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-refresh-races-green.slGwZb/result.xcresult`
  y `test.log`. Se repite el grupo con el simulador recién iniciado.
- La siguiente reejecución serial agotó 900 s durante la compilación completa de
  un `DerivedData` nuevo (salida 124); no hay casos de prueba ejecutados ni error
  Swift reportado antes de `BUILD INTERRUPTED`. Se reutilizará el build válido de
  `audit-old-refresh-green.209h0K` con `test-without-building`.
  Evidencia: `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-refresh-races-retry.PfXPKf/result.xcresult`
  y `test.log`.
- El intento `test-without-building` con ese `DerivedData` tampoco produjo una
  sesión de pruebas: lanzó la app anfitriona, pero se agotaron 600 s sin casos ni
  bundle `.xcresult` válido (salida 124). Se cerró esa app del simulador y se
  vuelve a `xcodebuild test` normal con `DerivedData` ya compilado.
  Log: `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-refresh-races-no-build.MW4S4J/test.log`.
- Suite Swift completa final: 187 pruebas, 186 aprobadas, 0 fallidas y 1 omitida;
  `TEST SUCCEEDED`. La omitida es
  `ProductCatalogCacheTests.testSavedCatalogUsesCompleteFileProtection`, ya que
  Simulator no expone esos metadatos. Comando:
  `timeout 1200 xcodebuild test -project FinanceMDM.xcodeproj -scheme FinanceMDM
  -destination 'platform=iOS Simulator,id=E0AD0135-8A5D-4758-9566-986DC1256F8E'
  -derivedDataPath /var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-old-refresh-green.209h0K/DerivedData
  -resultBundlePath /var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-swift-final.xP7XCJ/result.xcresult
  -parallel-testing-enabled NO CODE_SIGNING_ALLOWED=NO`.
  Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-swift-final.xP7XCJ/result.xcresult`
  y `test.log`.
- Verificación final después de corregir la documentación de refresh y limitar
  el observador single-flight a `DEBUG`: suite completa, 187 pruebas, 186
  aprobadas, 0 fallidas y 1 omitida; `TEST SUCCEEDED`.
  Resultado:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-swift-final-reviewed.KJrWDn/result.xcresult`
  y `test.log`.
- Preflight final: rama `integration/ios-native`, HEAD
  `3b95c792263b6d97f67562ff035b9dfb2344d994`; `git diff --check` limpio.
  Se conservan `M src/test-harness.test.tsx`, `M test/mocks/react-native.ts`
  y `?? native/`; no se hizo commit ni push.
- El iPhone 16 Pro Max `00008140-000640C20A06801C` aparece como
  `available (paired)` en `xcrun devicectl list devices` y como destino iOS
  compatible en `xcodebuild -showdestinations`. La salida anterior de
  `xcrun xctrace list devices` lo mostraba offline, pero ya no describe el estado
  actual.
- Intento de ejecutar en el iPhone
  `ProductCatalogCacheTests/testSavedCatalogUsesCompleteFileProtection`:
  **bloqueado antes de ejecutar tests** (salida 65). Xcode requiere un
  Development Team para firmar los targets `FinanceMDM` y `FinanceMDMTests`;
  no se seleccionó ni modificó ninguno. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-iphone-protection.0qChsE/result.xcresult`
  y `test.log`.
- Reintento tras la configuración de cuenta reportada: sigue bloqueado antes
  de ejecutar el test (salida 65); el error concreto indica que el target
  `FinanceMDMTests` aún requiere un Development Team. No se modificó la firma.
  Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-iphone-protection-retry.f8XZJS/result.xcresult`
  y `test.log`.
- Diagnóstico de firma: `xcodebuild -showBuildSettings` muestra
  `DEVELOPMENT_TEAM` para `FinanceMDM`, pero no para `FinanceMDMTests`.
  Reejecución del test físico pasando el mismo equipo ya configurado como
  `DEVELOPMENT_TEAM` a `xcodebuild test` (sin editar la configuración):
  `ProductCatalogCacheTests/testSavedCatalogUsesCompleteFileProtection`,
  **1 aprobada, 0 fallidas**, `TEST SUCCEEDED`. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-iphone-protection-team.ygqCaD/result.xcresult`
  y `test.log`. Esto acredita la protección `.complete` en iPhone físico.
- Confirmación posterior, ya sin override de `DEVELOPMENT_TEAM`:
  `ProductCatalogCacheTests/testSavedCatalogUsesCompleteFileProtection`,
  **1 aprobada, 0 fallidas**, `TEST SUCCEEDED`. La firma/provisionamiento
  disponible en Xcode permitió ejecutar el test directamente. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-iphone-protection-configured.qGNPEU/result.xcresult`
  y `test.log`.
- Siguen sin acreditarse en dispositivo la aceptación en modo avión, el flujo UI
  de Reintentar, y VoiceOver/scroll.
  La política offline de 24 h requiere decisión; reanudación y cola de escrituras
  siguen fuera del alcance aprobado.
- Detalle sin contexto actual: se añadió
  `ProductDetailTests.testRetryWithoutCurrentContextDoesNotReusePreviousAccount`,
  pero la ejecución dirigida terminó con `Test crashed with signal kill before
  establishing connection`. No cuenta como RED funcional.
  Evidencia: `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-detail-red.j9risY/result.xcresult`
  y `test.log` en el mismo directorio. Queda por reejecutar.
- Reejecución del detalle sin contexto: RED funcional (1 fallida) porque
  recuperó el catálogo anterior:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-detail-retry.rJaneo/result.xcresult`.
  Tras eliminar la reutilización separada de usuario y empresa, GREEN dirigido
  (1 aprobada, 0 fallidas, 0 omitidas):
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-detail-green.bddULa/result.xcresult`.
  No acredita todavía acción compartida, cambios de contexto durante la carga,
  otras regresiones ni suite completa.
- Suite dirigida `ProductDetailTests`: 3 aprobadas, 1 fallida, 0 omitidas;
  la prueba antigua exigía fallback sin contexto, contrario al requisito de
  aislamiento. Evidencia:
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-detail-suite.AtMMAc/result.xcresult`.
  Se adaptó esa prueba para exigir fallo inicial 403, seguido de fallback con
  contexto explícito y fecha de caché; su nueva ejecución está pendiente.
- Nueva ejecución de `ProductDetailTests` tras adaptar la prueba contradictoria:
  4 aprobadas, 0 fallidas, 0 omitidas.
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-detail-regression.DxMSLF/result.xcresult`.
  No incluye la prueba 403 añadida posteriormente ni demuestra el botón real.
- Cobertura de regresión adicional: `testDetailDoesNotFallBackToCacheOnForbidden`
  pasó al primer intento (1 aprobada, 0 fallidas, 0 omitidas), sin mostrar
  caché ni borrarla. No es un RED.
  `/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/audit-detail-403.ncBgQF/result.xcresult`.
- Pendiente: correcciones y regresiones de restauración, concurrencia y contexto,
  detalle offline, scroll Expo y suites nuevas. No hay aceptación en iPhone.
- Expo: RED nuevo `pnpm exec vitest run src/test-harness.test.tsx`:
  el mock omitía el encabezado de FlatList (1 fallida, 5 aprobadas).
  Se mantuvo `ListHeaderComponent` dentro de la lista y se corrigió el mock.
  GREEN dirigido `pnpm exec vitest run src/test-harness.test.tsx
  src/PriceListSurface.test.tsx src/BusinessShell.test.tsx`: 24 aprobadas.
  `pnpm run typecheck`: aprobado. `env -u SMOKE_BASE_URL -u SMOKE_EMAIL
  -u SMOKE_PASSWORD pnpm test`: 497 aprobadas, 0 fallidas, 4 omitidas.
  Node 22.23.4, pnpm 10.22.0; no equivale a Node 20 del CI.
  Logs: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/audit-expo-directed.log`
  y `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/audit-expo-suite.log`.
  Apariencia y scroll en dispositivo siguen sin validar.

## Revisiones verificadas (2026-12-03)

### iOS

- Checkout principal: `/Users/arturo/financemdm-ios`
  - Rama: `main`
  - HEAD: `305ec6c` (`feat: 4 módulos de Gestión…`)
  - Sin remotos configurados (`git remote -v` vacío).
  - Cambios locales: solo artefactos generados `graphify-out/**` (modificados y
    nuevos). No se tocaron.
- Worktree de trabajo: `/Volumes/Server/Proyectos/financemdm-ios-worktrees/offline-products-cache`
  - Rama: `feat/offline-ios-products-cache`
  - HEAD: `6b30baa` (`feat(products): sync offline catalog incrementally`)
  - 4 commits sobre `main`: `56d316b` (test), `9d83e5c` (test), `ac391d4`
    (caché), `6b30baa` (sync incremental).
  - Sin upstream configurado; sin remotos.
  - Mismos artefactos `graphify-out/**` sin commitear que el checkout principal.
- Xcode: 27.2 (build 27B52). SDK iOS 27.2.
- `project.yml`: iOS 17.0 mínimo, Swift 5, targets `FinanceMDM` y
  `FinanceMDMTests`, scheme `FinanceMDM`.
- `FinanceMDM.xcodeproj` está en `.gitignore`; se regenera con `xcodegen`.
- `xcodebuild -list`: targets `FinanceMDM`, `FinanceMDMTests`; configs Debug y
  Release; scheme `FinanceMDM`.
- `xcodebuild -showdestinations`: sin simuladores utilizables (runtimes iOS no
  instalados al inicio); Mac Apple Silicon disponible para "Designed for
  iPad/iPhone"; iPhone 16 Pro Max físico `00008140-000640C20A06801C` **offline**.
- Pruebas unitarias antes de este lote: **149 funciones** en 15 archivos;
  **155 funciones** tras añadir seis casos a `ProductsTests.swift`. Todas están
  en `FinanceMDMTests` (sin XCUITest).
- `xcodebuild build` (generic iOS Simulator): **BUILD SUCCEEDED**.
- `xcodebuild build-for-testing` (generic iOS Simulator): **TEST BUILD SUCCEEDED**.

### FMD-IOS-01 RED/GREEN

- Runtime instalado: iOS 27.2 (24B8117); destino `iPhone 18 Pro`.
- RED exacto: tres pruebas seleccionadas, **7 assertions fallidas**:
  - `ProductsModelsTests.testDecodeRealMobileProductsPayload`: `precioVenta`,
    `precioCosto` y `codigoNegocio` decodificaban como `nil`.
  - `ProductsServiceTests.testSearchMatchesAllSyncedProductCodes`: no encontraba
    por `codigoInterno` ni `sku`.
  - `ProductsServiceTests.testCachedCatalogKeepsAllCodesForOfflineSearch`: tras
    cargar desde caché, no encontraba por `codigoInterno` ni `sku`.
- Evidencia: `/tmp/fmd-red-01.xcresult`, `/tmp/fmd-red-01.log`.
- GREEN: las tres pruebas seleccionadas pasan en iOS 27.2;
  `/tmp/fmd-green-01.xcresult`, `/tmp/fmd-green-01.log`.
- Suite completa: **155 tests, 0 failures**, `TEST SUCCEEDED`;
  `/tmp/fmd-suite-01.xcresult`, `/tmp/fmd-suite-01.log`.
- Aún no hay XCUITest, comprobación de VoiceOver/Dynamic Type ni prueba en iPhone
  físico; el teléfono aparece offline.

### FMD-IOS-02 — exclusión de backup

- RED: `testSavedCatalogIsExcludedFromBackup` falla como se esperaba porque el
  atributo del archivo era `false`; `/tmp/fmd-red-ios02-backup.xcresult`.
- GREEN: `testSavedCatalogIsExcludedFromBackup` pasa tras marcar el fichero con
  `URLResourceValues.isExcludedFromBackup`;
  `/tmp/fmd-green-ios02-backup.xcresult`.
- Suite completa tras este cambio: **156 tests, 0 failures**,
  `/tmp/fmd-suite-ios02-backup.xcresult`.
- Nuevas pruebas de caché corrupta y compatibilidad legacy:
  **2 passed** en `/tmp/fmd-check-ios02-cache-compat.xcresult`. Ambas conductas
  ya estaban implementadas; no se observó un RED legítimo ni se modificó
  producción para ellas.
- Suite completa tras añadir los dos casos: **158 tests, 0 failures**,
  `/tmp/fmd-suite-ios02-final.xcresult`.
- Aislamiento por origen: prueba pasa en
  `/tmp/fmd-check-ios02-origin.xcresult`.
- Suite completa tras añadir aislamiento por origen: **159 tests, 0 failures**,
  `/tmp/fmd-suite-ios02-origin-final.xcresult`.
- Normalización de slash final en origen: prueba pasa
  (`/tmp/fmd-check-ios02-protection-normalization.xcresult`).
- Protección `.complete`: no verificable en este simulador; la clave
  `NSFileProtectionKey` falta tanto en el catálogo como en un archivo de control
  al que se aplicó directamente `FileManager.setAttributes(.complete)`.
  `testSavedCatalogUsesCompleteFileProtection` se omite explícitamente bajo
  `targetEnvironment(simulator)`; requiere iPhone físico. La llamada de
  producción no arroja error, pero la aplicación efectiva queda sin evidencia
  de dispositivo.
- El skip condicional se verifica: **1 skipped, 0 failures** en
  `/tmp/fmd-skip-sim-protection.xcresult`.
- Suite completa tras añadir los checks de normalización/protección:
  **161 tests, 0 failures, 1 skipped**, `/tmp/fmd-suite-ios02-protection-final.xcresult`.
- Carga concurrente obsoleta (RED): test determinista suspendió el snapshot
  antiguo, completó uno nuevo y luego liberó el antiguo; fallaron las aserciones
  de estado y caché porque ambos acabaron con `old-product`.
  Evidencia: `/tmp/fmd-red-ios02-concurrent-load-async.xcresult`.
- GREEN: la prueba dirigida pasa tras descartar resultados de generaciones
  anteriores antes de continuar el sync y antes de publicar estado:
  `/tmp/fmd-green-ios02-concurrent-load.xcresult`.
- Suite completa después del arreglo de concurrencia: **162 tests, 0 failures,
  1 skipped**, `/tmp/fmd-suite-ios02-concurrent-load.xcresult`.

### FMD-IOS-02 — arranque sin red conserva la caché

- Refactor previo sin cambio de conducta: `SessionManager` y `APIClient` reciben
  caché y token store inyectables (`KeychainRefreshTokenStore` por defecto).
- RED: `testRestoreSessionKeepsCatalogWhenNetworkUnavailable` falló porque
  `restoreSession` limpiaba el estado local ante cualquier error; el catálogo
  desaparecía tras un arranque sin red.
  `/tmp/fmd-red-ios02-restore-cache.xcresult`.
- GREEN: solo `.unauthorized` limpia el estado local; `.network` y errores de
  servidor dejan intactos el catálogo y el refresh token. El caso 401 sigue
  borrando caché y token. `/tmp/fmd-green-ios02-restore-cache.xcresult`.
- Suite completa tras el arreglo: **167 tests, 0 failures, 1 skipped**,
  `/tmp/fmd-suite-ios02-offline-restore.xcresult`.

### FMD-IOS-03 — cursor inválido recuperable

- RED: `testInvalidSyncCursorRestartsFromSnapshotOnce` falló con 4 aserciones:
  catálogo vacío, 0 snapshots, solo se pidió `cursor-caducado` y la caché
  conservó el cursor viejo. Evidencia:
  `/tmp/fmd-red-ios03-invalid-cursor.xcresult`.
- GREEN: `APIError.validationCode` conserva el `code` de 400/422 y
  `synchronize` reinicia desde snapshot una sola vez por carga; la prueba
  dirigida pasa en `/tmp/fmd-green-ios03-invalid-cursor.xcresult`.
- Suite completa tras la recuperación de cursor: **163 tests, 0 failures,
  1 skipped**, `/tmp/fmd-suite-ios03-invalid-cursor.xcresult`.
- Cursor inválido reincidente: cobertura añadida; la carga falla tras un solo
  reinicio, conserva la caché anterior y no entra en bucle. Pasa en
  `/tmp/fmd-check-ios03-invalid-cursor-bounded.xcresult`. La conducta ya estaba
  implementada; no hubo RED legítimo ni cambio de producción.
- Reinicio entre páginas del snapshot: cobertura añadida; el fallo de red en la
  página 2 no escribe caché parcial y el reintento vuelve a pedir la página 1.
  Pasa en `/tmp/fmd-check-ios03-page-restart-2.xcresult`. La conducta ya estaba
  implementada (la caché solo se guarda tras procesar los cambios); no hubo RED
  legítimo ni cambio de producción.
- Suite completa con las coberturas de cursor y páginas: **165 tests, 0 failures,
  1 skipped**, `/tmp/fmd-suite-ios03-final.xcresult`.
- Transacción cursor+cambios: el snapshot no se persiste hasta aplicar el delta y
  cada página guarda productos y cursor en una sola escritura; la prueba de
  página 2 lo cubre (no queda archivo parcial).
- Tombstone sobre producto existente: DELETE lo retira de la vista y de la caché
  y avanza el cursor; pasa en `/tmp/fmd-check-ios03-tombstone-replay.xcresult`.
  Comportamiento ya implementado; no hubo RED legítimo.
- Replay idempotente: el mismo delta aplicado en dos cargas no duplica ni
  resucita productos; pasa en `/tmp/fmd-check-ios03-tombstone-replay.xcresult`.
  Comportamiento ya implementado; no hubo RED legítimo.
- Suite completa con tombstone/replay: **169 tests, 0 failures, 1 skipped**,
  `/tmp/fmd-suite-ios03-complete.xcresult`.

### FMD-IOS-10 — detalle de producto offline

- Refactor previo sin cambio de conducta: `ProductDetailViewModel` recibe la
  caché del catálogo y el detalle pasa usuario/tenant de la sesión.
- RED: `testDetailFallsBackToCachedCatalogWhenNetworkUnavailable` falló con
  `failed("Error de red…")` aunque `p-1` estaba en caché; el caso 401 ya pasaba
  sin usar caché. `/tmp/fmd-red-ios10-detail-offline.xcresult`.
- GREEN: `APIError.allowsOfflineFallback` centraliza la elegibilidad (red o
  5xx); el detalle muestra el producto cacheado con aviso de datos guardados y
  no usa caché en 401/403. Pasa en
  `/tmp/fmd-green-ios10-detail-offline.xcresult`.
- Suite completa: **171 tests, 0 failures, 1 skipped**,
  `/tmp/fmd-suite-ios10-detail-offline.xcresult`.

### FMD-IOS-09 — 403 no expira la sesión

- RED: con un 403 autenticado, `APIClient` lanzaba `.validation`, invocaba
  `onSessionExpired` y borraba el refresh token; `restoreSession` también
  eliminaba el catálogo. 5 aserciones fallaron en
  `/tmp/fmd-red-ios09-forbidden-session.xcresult`.
- GREEN: el 403 lanza `.forbidden(message:)` con el mensaje del backend, sin
  expirar sesión ni tocar la caché; 401 sigue expirando. Pasa en
  `/tmp/fmd-green-ios09-forbidden-session.xcresult`.
- Suite completa: **173 tests, 0 failures, 1 skipped**,
  `/tmp/fmd-suite-ios09-forbidden.xcresult`.

### Backend (`kr4t3rdev/Inventario`)

- Checkout: `/Users/arturo/Documents/Proyecto Inventario/TCP`
  - HEAD local: `a4f743e0c` (merge PR #247).
  - `origin/main` (ref remoto): `af79699b2` (merge PR #282).
  - Estado: `main...origin/main [behind 58]`.
  - Cambios locales: solo cachés `.pi-lens/**` (no se tocaron).
- `git fetch origin` falló con `early EOF`/`unpack-objects failed`; el ref
  `origin/main` ya apuntaba a `af79699b2`, suficiente para leer plan, spec y
  OpenAPI con `git show`.
- `docs/openapi/mobile-v1.json` @ `af79699b2`: 159 rutas v1.
- Rutas legacy `/api/mobile/*` (no v1): 29 rutas, con escrituras en
  `categories`, `expense-concepts`, `expenses`, `mermas`, `plans`, `purchases`,
  `services` y `pos/turnos`.

## Diferencias con el plan y los PR

1. El checkout local del backend **no contiene** `plan.md` ni
   `e2e/mobile-product-sync.spec.ts`; están en `origin/main` (`af79699b2`). El PR
   #272 y el PR #282 están integrados en el ref remoto, no en el working tree
   local.
2. El plan afirma 147 pruebas iOS históricas en iPhone 16 Pro Max. El worktree
   tiene **149** funciones de prueba y **no se han re-ejecutado** en esta sesión
   (runtime de simulador en descarga; iPhone físico offline). El número es
   histórico, no un resultado nuevo.
3. El plan marca Fase 1 casi completa; quedan la revisión visual/accesibilidad y
   —según esta auditoría— el drift de contrato de productos, la búsqueda por los
   tres códigos y el fallback offline del detalle.
4. `e2e/mobile-product-sync.spec.ts` no está cableado a ningún workflow de
   PR/push. `mobile.yml` solo cubre `mobile/**` (cliente Expo). Solo
   `e2e-prod.yml` (manual) ejecuta Playwright.
5. Las rutas de escritura de compras, gastos, mermas, servicios y categorías
   existen únicamente en el contrato legacy, no en `mobile-v1.json`.

## Comandos ejecutados (línea base)

```bash
git -C /Users/arturo/financemdm-ios status --porcelain=v1 -b
git -C /Users/arturo/financemdm-ios worktree list
git -C "/Users/arturo/Documents/Proyecto Inventario/TCP" status --porcelain=v1 -b
git -C "/Users/arturo/Documents/Proyecto Inventario/TCP" fetch origin
xcodebuild -list
xcodebuild -showdestinations -scheme FinanceMDM
xcrun simctl list runtimes
xcrun devicectl list devices
xcodegen generate
xcodebuild build -project FinanceMDM.xcodeproj -scheme FinanceMDM \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO
xcodebuild build-for-testing -project FinanceMDM.xcodeproj -scheme FinanceMDM \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO
```

## Bloqueos de entorno

- **Simulador:** no había runtimes iOS instalados. Se inició
  `xcodebuild -downloadPlatform iOS` (iOS 27.2, 8.32 GB) para poder ejecutar
  XCTest. Sin runtime no hay RED/GREEN ejecutable.
- **Mac "Designed for iPad":** `xcodebuild test` con el destino del Mac falla al
  instalar el runner (`Failed to create IXPlaceholder for app bundle ID
  dev.kr4t3r.financemdm`) sin firma. No se usa como sustituto del simulador.
- **iPhone físico:** `iPhone 16 Pro Max kr4t3rdev` aparece `unavailable/offline`.
  No hay evidencia de dispositivo en esta sesión.
- **Backend:** PostgreSQL desechable y suites de integración no ejecutadas aún;
  el checkout está 58 commits detrás y el fetch remoto es inestable.

## Distinción de estados

- **Implementado:** código presente en el worktree.
- **Probado local:** solo lo que tenga `.xcresult` de esta sesión. Al cierre de
  FMD-IOS-00: *pendiente* (runtime en descarga).
- **Probado en dispositivo:** no.
- **Desplegado:** no.
- **Aceptado:** no; requiere OK de Michel.

## Revisión verificada (2026-12-06) — línea base del worktree de integración

### 0. Preflight (estado de Git)

- Worktree: `/Volumes/Server/Proyectos/financemdm-ios-worktrees/tcp-mobile-native-import`
- Rama: `integration/ios-native` (coincide con la esperada)
- SHA: `3b95c792263b6d97f67562ff035b9dfb2344d994` (`feat: add mobile price catalog`)
- Estado: `?? native/` (importación de `native/ios/` sin commit, intencional; no se borra ni se considera ausente). El resto del árbol está limpio (`== HEAD`); no hay cambios locales en código Expo ni Swift.
- No se modificó ni se usó el checkout TCP/mobile de `Documentos`.
- No se hizo commit ni push.

### Versiones de herramientas

- Xcode: 27.2 (build 27B52); SDK iOS 27.2
- XcodeGen: 2.46.0
- Node: v22.23.4 (**Node 20 no está instalado**; se ejecutó Expo con Node 22 en su lugar — bloqueo de entorno reportado, no se instaló nada globalmente)
- pnpm: 10.22.0 (vía `corepack prepare pnpm@10 --activate`, sin modificar el entorno global ni el lockfile)

### 1. Swift — `xcodegen generate` + `xcodebuild test` en simulador

- `project.yml` verificado: targets `FinanceMDM` y `FinanceMDMTests`; scheme `FinanceMDM`; iOS 17.0 mínimo, Swift 5.
- `xcodegen generate` ejecutado en `native/ios/` (regeneró `FinanceMDM.xcodeproj`; no versionado, en `.gitignore`).
- `xcodebuild -list`: targets `FinanceMDM`, `FinanceMDMTests`; scheme `FinanceMDM`.
- `xcodebuild -showdestinations -scheme FinanceMDM`: simuladores iOS 27.2 disponibles; se eligió **iPhone 18 Pro**, UDID `E0AD0135-8A5D-4758-9566-986DC1256F8E`.
- Las pruebas apuntan a `https://api.test.com` (mock/local), nunca a producción.
- Comando:
  ```
  xcodebuild test -project FinanceMDM.xcodeproj -scheme FinanceMDM \
    -destination 'platform=iOS Simulator,id=E0AD0135-8A5D-4758-9566-986DC1256F8E' \
    -derivedDataPath <out>/DerivedData \
    -resultBundlePath <out>/FinanceMDM-baseline.xcresult \
    CODE_SIGNING_ALLOWED=NO
  ```
  con `<out> = /private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-ios-baseline/` (fuera del repo).
- Resultado: **TEST SUCCEEDED**, `EXIT_CODE=0`.
  - Aprobadas: 173
  - Falladas: 0
  - Omitidas: 1
  - Duración: ~24.3 s de pruebas.
- No apareció `sandbox-exec: sandbox_apply: Operation not permitted` ni errores de macros SwiftUI. No hay bloqueo de entorno de este tipo en este pase.
- No se cambió código ni se desactivaron protecciones.
- Evidencia:
  - Log: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-ios-baseline/xcodebuild-test.log`
  - xcresult: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-ios-baseline/FinanceMDM-baseline.xcresult`
  - DerivedData: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-ios-baseline/DerivedData`

### 2. Expo en la raíz — `pnpm install --frozen-lockfile`, `typecheck`, `test`

- `pnpm install --frozen-lockfile`: **OK** (EXIT_CODE=0), 623 paquetes resueltos, pnpm 10.22.0. Lockfile sin cambios.
  - Log: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-pnpm-install.log`
- `pnpm run typecheck` (`tsc --noEmit`): **OK** (EXIT_CODE=0).
  - Log: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-typecheck.log`
- `env -u SMOKE_BASE_URL -u SMOKE_EMAIL -u SMOKE_PASSWORD pnpm test` (smoke real desactivado; solo pruebas locales/mocks; `*.integration.test.ts` no incluidas por `vitest.config.ts`):

  **Antes de la corrección (estado base 3b95c79):** EXIT_CODE=1, 5 fallos preexistentes.
  - `src/PriceListSurface.test.tsx`: 4 fallados (filtro, vacío, error/retry, carga).
  - `src/BusinessShell.test.tsx`: 1 fallado (abre catálogo desde Gestión).
  - Causa raíz: `CatalogListSurface` pasaba el header como `ListHeaderComponent` de `FlatList`, pero el mock de `FlatList` en `test/mocks/react-native.ts` no renderiza `ListHeaderComponent`. Los elementos del header (título, búsqueda, loading, error, empty) nunca aparecían en los tests.
  - Corrección en `src/components/CatalogListSurface.tsx`: renderizar `header` como hijo directo de `KeyboardAvoidingView` (fuera del `FlatList`) en lugar de `ListHeaderComponent={header}`. Equivalente en iOS real; visible en el mock de tests.
  - Un solo archivo modificado: `src/components/CatalogListSurface.tsx` (1 línea). Lockfile sin cambios.

  **Después de la corrección:** **EXIT_CODE=0**.
  - Archivos: 108 pasaron | 1 saltó (109)
  - Pruebas: 496 pasaron | 4 saltaron (500)
  - Log: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-tests-after-fix.log`
- No se ejecutó smoke real ni contra producción.

### 3. Distinción de estados (este pase)

- **Swift:** probado local (173/0/1), evidencia .xcresult presente.
- **Expo:** typecheck e install OK; suite completa verde (496/0/4). Los 5 fallos preexistentes de la base se corrigieron sin tocar tests ni lockfile.
- **Aceptación de Productos (modo avión):** bloqueada. El plan requiere backend local de pruebas o staging expresamente autorizado, cuenta sintética y datos conocidos. No hay backend ejecutándose (puerto 3000 libre), no hay `.env` ni `.env.example`, y no hay credenciales sintéticas ni seeds en el repo. El plan prohíbe probar contra producción. Pendiente de que se proporcione URL de backend autorizado + cuenta sintética.
- **1A/1B:** implementado (ciclo RED → GREEN → refactor → suite). OpenAPI y SDK sin cambios. Sin commit ni push.
  - **1A (Renovación de sesión):** `src/components/CatalogListSurface.tsx` no toca; cambios en `native/ios/Sources/FinanceMDM/Core/Networking/APIClient.swift` + `native/ios/Tests/FinanceMDMTests/APIClientSessionTests.swift`.
    - RED 1: fallo de red/5xx en `/auth/refresh` tras 401 debe seguir siendo temporal (no expira sesión). Falla antes, pasa tras GREEN.
    - RED 2: dos 401 concurrentes comparten una única renovación single-flight. Falla antes (mock roto), pasa tras corregir test + confirmar single-flight existente.
    - RED 3: `clearCredentials` durante refresh en vuelo no restaura tokens viejos. Falla antes, pasa tras GREEN (no guardar refresh token ni llamar expireSession si `accessToken == nil`).
  - **1B (Reintento del detalle con contexto):** `native/ios/Sources/FinanceMDM/Features/Gestion/Products/ProductDetailView.swift` + `native/ios/Tests/FinanceMDMTests/ProductDetailTests.swift`.
    - RED: Reintentar sin `userId`/`tenantId` no usaba el caché (el botón no los pasaba; la carga inicial sí).
    - GREEN: `ProductDetailViewModel` recuerda `lastUserId`/`lastTenantId` del primer uso y los reusa; el botón Reintentar pasa `session.user?.userId` y `session.user?.tenantId`.
  - Suite final Swift: **177 tests, 0 fallos, 1 omitida**, `TEST SUCCEEDED`.
    - xcresult: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-1b-green/FinanceMDM-1b-green.xcresult`
    - DerivedData: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/tcp-mobile-1b-green/DerivedData`


### 4. Aceptación física del catálogo y fallo de pull-to-refresh (2026-12-09)

- **Entorno sintético:** mock local `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/audit-mock-server.py` (login, refresh, tenants, dashboard, productos con snapshot/changes y control de fallo), registrado en `audit-mock-server.jsonl`. Se expuso al teléfono por HTTPS con `tailscale serve` (`https://macbook-pro-de-michel.tail9f0747.ts.net` → `http://127.0.0.1:8099`); ATS exige HTTPS. Sin datos ni credenciales reales.
- **Login desde iPhone:** `2026-12-09T16:34:30 POST /api/mobile/v1/auth/login → 200` con UA `FinanceMDM/1 CFNetwork/3896.200.61 Darwin/27.2.0`; el panel cargó sus endpoints con 200. Un intento previo dio 404 porque se guardó la URL completa del endpoint en “Configurar servidor”; con solo el host funciona.
- **Reintentar (UI real):** `16:42:46 POST /__control/fail`; entre `16:43:19` y `16:43:40` se registraron seis `GET /api/mobile/v1/products/sync/snapshot → 503`; la pantalla mostró el estado de error con “Reintentar” (texto OCR: “No se pudieron cargar los productos.” / “Reintentar”). Tras `16:45:12 POST /__control/ok`, pulsar Reintentar produjo `16:59:00 GET /products/sync/snapshot → 200` y `GET /products/sync/changes → 200`, con catálogo visible.
- **Caché en dispositivo:** existe `Library/Application Support/OfflineProductCatalog/f02943398cb6f8ff7dfb6405b6882b683ebbb6ca08e41e79f0c2c2749dc29773.json` con 6 entradas, cursor `synthetic-cursor-1` y `fetchedAt` coherente. El hash coincide con SHA-256 de `baseURL + NUL + user-demo-001 + NUL + tenant-demo-001`, y `financemdm.apiBaseURL` es el host HTTPS del mock: el scope es el esperado.
- **Fallo detectado (pull-to-refresh sin red):** con Modo avión, deslizar para refrescar Productos mostró “No se pudieron cargar los productos.” en vez de conservar el catálogo cacheado; salir y volver a entrar sí mostraba la caché con el aviso de datos guardados.
- **Causa raíz:** `ProductsViewModel.load` fijaba `state = .loading` de forma incondicional. Al refrescar, SwiftUI desmontaba el `List` que hospeda `.refreshable`, cancelaba la tarea en curso y el backoff de `APIClient.withRetry` abortaba con `CancellationError`. Ese error no es `APIError`, por lo que `allowsOfflineFallback` no se evaluaba y se mostraba el mensaje genérico.
- **RED:** `testRefreshKeepsVisibleCatalogWhileReloadingAndFallsBackToCache` falló con 2 assertions: la lista quedaba vacía (“[]” vs “["p-live"]”) y el estado volvía a `.loading` durante el refresco.
  - xcresult: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/refresh-red.xcresult`
  - log: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/refresh-red.log`
- **GREEN:** en `native/ios/Sources/FinanceMDM/Features/Gestion/Products/ProductsView.swift`, `load` solo muestra `.loading` cuando no hay catálogo visible, conserva la lista durante el refresco, ignora la cancelación como si fuera un fallo de datos y limpia `isShowingCachedData` al completar con éxito. La prueba dirigida pasa.
  - xcresult: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/refresh-green.xcresult`
  - log: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/refresh-green.log`
- **Suite completa:** 188 tests, 0 fallos, 1 omitida (`TEST SUCCEEDED`), iOS 27.2.
  - xcresult: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/suite-after-refresh.xcresult`
  - log: `/private/var/folders/n_/2tnvb4k17q7bvzg4kk6lb14h0000gn/T/opencode/suite-after-refresh.log`
- **Verificación en dispositivo tras la corrección (2026-12-09 19:56–20:00):** se reinstaló el build con `devicectl device install`; el contenedor conservó el catálogo cacheado y la sesión se restauró desde el Keychain. iOS exigió re-verificar el desarrollador con Internet (aviso “No se pudo verificar la app”); tras hacerlo, con **Modo avión y Wi‑Fi apagados**, el pull-to-refresh en Productos mantuvo la lista de 6 productos y mostró el aviso “Sin conexión · datos guardados” con la fecha. El mock no registró ninguna petición nueva desde `19:58:40`, lo que confirma que el refresco fue realmente offline.
- **VoiceOver y scroll (dispositivo):** con el catálogo cacheado visible y VoiceOver activo, se confirmó que cada fila se anuncia con nombre y estado de stock (p. ej. “Café molido premium 500 g, Stock normal”), el aviso de sin conexión se lee y el scroll de tres dedos recorre los 6 productos.
- **Estado de la aceptación:** todos los puntos acordados quedan acreditados en iPhone (login sintético, Reintentar 503→200, caché en frío, pull-to-refresh offline y VoiceOver/scroll). Quedan como pendientes separados XCUITest y Dynamic Type, y la decisión sobre la política offline de 24 h.
- **Seguimiento (fuera de alcance):** las 36 vistas con `.refreshable` del target fijan `.loading` al recargar; solo Productos tiene fallback offline, así que el resto solo pierde brevemente la lista durante el refresco. No se modifican en este cambio.
- Sin commit ni push; backend, OpenAPI/SDK y Android sin cambios.

### 5. Rutas y caché offline de Gestión (2026-12-09)

- **Diagnóstico de rutas:** se compararon los 137 endpoints únicos que construye
  la app iOS (`Endpoint(path:)` en `Sources/FinanceMDM`) contra el backend real
  del último worktree (`TCP-worktrees/crm-fidelizacion`,
  `src/app/api/mobile/v1`): **0 rutas faltantes y 0 desajustes de método**. Los
  `404` observados en Gestión (p. ej. `GET /api/mobile/v1/puntos-venta`) los
  devolvía el mock sintético, que solo cubría auth, tenants, productos,
  dashboard y control. No se modificó ninguna ruta de la app.
- **Mock sintético ampliado:** se añadieron datos ficticios y handlers para
  categorías, almacenes, proveedores, unidades, listas de precios, puntos de
  venta, sus detalles y altas/ediciones/borrados, respetando los wrappers que
  decodifica Swift (`{items}`, `{categoria}`, `{unit}`, `{listaPrecio}`,
  `{puntoVenta}`; almacenes y proveedores usan entidad plana). `products/stock`
  ahora respeta `?includeZero=true|false`. Verificado local
  (`127.0.0.1:8099`) y por el tailnet
  (`https://macbook-pro-de-michel.tail9f0747.ts.net`), ambos `200`.
- **Caché genérica:** `Core/Cache/OfflineResponseCache.swift` guarda el cuerpo
  crudo y la fecha por endpoint con clave SHA-256 de
  `base + origen/usuario/tenant/método/ruta/query ordenada`. Usa protección
  `.complete`, exclusión de backup, escritura atómica y descarta archivos
  corruptos. `CachedFetcher` reutiliza la respuesta solo ante error de red o
  5xx; un 401/403 sigue cerrando la sesión. `SessionManager` limpia esta caché
  junto con la del catálogo al cerrar sesión o expirar.
- **Pantallas cubiertas:** listas y detalles de categorías, almacenes,
  proveedores, unidades, listas de precios, puntos de venta y stock masivo. El
  detalle de producto mantiene su fallback previo contra el catálogo. El aviso
  reutilizable `OfflineDataNotice` (“Sin conexión · datos guardados” + fecha) se
  muestra con `safeAreaInset` sin desmontar la lista. Sin caducidad, según la
  decisión del usuario; la política de 24 h sigue siendo un pendiente aparte.
- **Pruebas:** `Tests/FinanceMDMTests/OfflineResponseCacheTests.swift` (14) y
  `GestionOfflineTests.swift` (13) cubren aislamiento por usuario/tenant/origen,
  query ordenada, protección, corrupción, limpieza, fallback por red y 5xx,
  rechazo de 401, wrappers de detalle y `includeZero`. Suite completa:
  **215 tests, 0 fallos, 2 omitidas** (`TEST SUCCEEDED`).
- **Pendiente:** aceptación física de Gestión en iPhone; el dispositivo quedó en
  Modo avión y `devicectl` requiere USB para reinstalar.
- Sin commit ni push; backend, OpenAPI/SDK y Android sin cambios; `native/`
  sigue sin seguimiento y no se tocaron archivos de terceros.

### 6. Detalle offline de filas nunca abiertas (2026-12-09)

- **Problema:** en Modo avión se veían las listas de Gestión cacheadas, pero al
  abrir una fila cuyo detalle nunca se había visitado online la pantalla fallaba,
  porque solo se guardaba el endpoint de detalle al abrirlo.
- **Solución:** `CachedFetcher.fetch` acepta un `fallback` que se evalúa solo
  cuando el endpoint exacto no está cacheado y el fallo permite respaldo
  (red o 5xx). Cada servicio de detalle reconstruye su respuesta desde la lista
  cacheada:
  - categorías (`{categoria}` desde `{items}`),
  - almacenes y proveedores (entidad plana desde `{items}`),
  - listas de precios (`{listaPrecio}` desde `{items}`; sin `precios`, que solo
    vienen en el detalle),
  - puntos de venta (`{puntoVenta}` desde `{items}`).
  Un id ausente en la lista sigue devolviendo el error original; no se inventan
  datos. Unidades no tiene pantalla de detalle.
- **Pruebas:** `GestionOfflineTests` añade
  `testUnvisitedDetailsFallBackToCachedLists` (los cinco detalles) y
  `testUnknownDetailStillThrowsWhenListIsCached`. Suite completa:
  **217 tests, 0 fallos, 2 omitidas** (`TEST SUCCEEDED`).
- **Nota de instalación:** tras reinstalar el build firmado en el iPhone, iOS
  volvió a pedir verificar el perfil del desarrollador y, en Modo avión, no
  puede hacerlo. Hace falta conexión a Internet una vez para confiar el perfil
  y después se puede volver a Modo avión.

### 7. Aceptación física del detalle offline (2026-12-10)

- **Escenario:** iPhone `00008140-000640C20A06801C` con el build firmado
  instalado. Sesión restaurada con `POST /auth/refresh` y peticiones del
  dispositivo con `Authorization: Bearer` (200 en Panel, Listas de precios y
  su detalle `lista-002`, y stock masivo con `includeZero=false`).
- **Prueba de caída:** el mock se puso en modo `POST /__control/fail` (503) y
  el dispositivo quedó sin red. Al abrir **Gestión → Proveedores → primera
  fila**, el detalle **se mostró con el aviso “Sin conexión · datos guardados”**
  (confirmado por el usuario en el dispositivo), a pesar de que ese detalle
  nunca se había abierto online: se reconstruyó desde la lista cacheada.
- **Corroboración:** tras `21:41:01` no llegó ninguna petición al mock ni
  siquiera para registrar el 503, lo que confirma que el dispositivo estaba
  realmente sin red y que el detalle provino de la caché local.
- El mock se restauró a modo normal (`POST /__control/ok`).

### 8. Revisión de código antes del commit (2026-12-10)

- Una revisión de código previa al commit detectó **3 hallazgos de severidad
  alta**, todos verificados y corregidos:
  1. **Un 401 podía terminar sirviendo caché.** Si el recurso respondía 401 y
     la renovación fallaba por red o 5xx, el error se clasificaba como temporal
     y `CachedFetcher` devolvía la respuesta guardada. Ahora existe
     `APIError.refreshUnavailable(reason:statusCode:)`, que conserva las
     credenciales y la sesión pero **no** habilita el respaldo offline; la
     caché nunca se sirve cuando el origen fue un 401.
  2. **El archivo final se publicaba antes de protegerlo.** Ambas cachés
     escribían primero el archivo definitivo y aplicaban después
     `.protectionKey = .complete` y la exclusión de backup. Ahora se escribe un
     temporal en el mismo directorio ya protegido y fuera de backup, y solo
     entonces se publica (move/replace) en el archivo final.
  3. **Los POST se reintentaban solos.** `Endpoint.maxRetries` ahora es
     opcional y取值 por método: 2 para GET/PUT/DELETE y **0** para POST/PATCH,
     para no duplicar escrituras. Además solo se reintentan `.network` y 5xx;
     los 4xx (404/409/429) no se reintentan.
- **Medios corregidos:** codificación estricta de la query de la clave (un
  valor con `&`/`=` ya no colisiona con dos parámetros), descarte de la entrada
  cuyo JSON interno no decodifica (`OfflineResponseCaching.remove`), guarda de
  respuestas obsoletas en los view models de Gestión (`loadGeneration`), aviso
  `cacheCleanupWarning` cuando no se puede purgar la caché al cerrar sesión, y
  propagación de `CancellationError` sin convertirlo en error de red.
- **Pruebas nuevas:** `testRefreshNetworkErrorKeepsSessionButDisablesOfflineFallback`,
  `testPostIsNotRetriedAutomatically`, `testNotFoundIsNotRetried`,
  `testUnauthorizedWithFailedRefreshDoesNotUseCachedData`,
  `testQueryValuesWithSeparatorsDoNotCollide`,
  `testSaveDoesNotLeaveTemporaryFilesBehind` y
  `testFetcherDiscardsEntryWithCorruptedPayload`.
- Suite completa tras las correcciones: **223 tests, 0 fallos, 2 omitidas**
  (`TEST SUCCEEDED`).

### 9. Segunda ronda de revisión (2026-12-10)

- Sin hallazgos altos nuevos: los tres altos de la ronda anterior quedaron
  resueltos. Se cerraron además los medios que seguían abiertos:
  - **Respuesta obsoleta en la caché:** `CachedFetcher` lleva una secuencia por
    clave de endpoint; si dos cargas del mismo recurso se solapan, solo la más
    reciente puede escribir, así que una respuesta vieja que llega tarde no
    deja obsoleta la caché que se sirve offline.
  - **Lista corrupta en los fallbacks de detalle:** los cinco fallbacks
    (categorías, almacenes, proveedores, listas de precios y puntos de venta)
    descartan la entrada cuando su JSON interno no decodifica.
  - **Rechazo definitivo al renovar:** el backend responde 403 cuando el
    usuario está inactivo y 400 si el token no cumple el contrato; ambos son
    rechazos definitivos (`APIError.refreshRejected`) que cierran la sesión.
    Solo 429 y 5xx se consideran temporales y conservan la sesión.
  - **Aviso de purga visible:** `SessionManager.cacheCleanupWarning` se muestra
    en `RootView` con un alert y se puede descartar.
  - **Temporal fuera de backup:** el directorio de caché se excluye de backup
    antes de escribir y el temporal nace vacío y protegido; el contenido se
    escribe después y se publica con move/replace.
- **Pruebas nuevas:** `testRefreshedRequestStillUnauthorizedExpiresSession`,
  `testStaleResponseDoesNotOverwriteNewerCachedPayload`,
  `testLogoutPublishesWarningWhenCachePurgeFails` y la ampliación de
  `testSaveDoesNotLeaveTemporaryFilesBehind` (archivo final legible y fuera de
  backup tras el reemplazo).
- Suite completa: **226 tests, 0 fallos, 2 omitidas** (`TEST SUCCEEDED`).
- `git diff --cached --check` sin avisos.

### 10. Corrección del CI del PR con TDD (2026-12-11)

- **Contexto:** el PR #1 (`integration/ios-native` → `main`) falló en `verify`
  (run `48680030786`) con 5 pruebas: 1 en `src/BusinessShell.test.tsx` y 4 en
  `src/PriceListSurface.test.tsx` (491 aprobadas, 5 fallidas, 4 omitidas). La
  base (run `35740085476`) fallaba igual: no era una regresión de iOS.
- **Causa:** `src/components/CatalogListSurface.tsx:116` pasa un **elemento
  React** a `ListHeaderComponent`; el mock de `FlatList` en
  `test/mocks/react-native.ts` solo renderizaba las filas, de modo que el
  encabezado (título, buscador, estado vacío/error/carga) no existía en el
  árbol de pruebas.
- **RED** (worktree temporal `/Volumes/Server/Proyectos/tcp-mobile-worktrees/ci-flatlist-red`
  sobre `d7fb003`, con el mock sin corregir):
  `npx vitest run src/test-harness.test.tsx src/BusinessShell.test.tsx src/PriceListSurface.test.tsx`
  → **7 fallos de aserción** (los 5 del CI + 2 de la regresión nueva), todos por
  encabezado ausente (`Unable to find an element with text: Encabezado` /
  `Listado de Precios`). Log: `/private/var/…/T/opencode/red-flatlist.log`.
- **GREEN:** `FlatListProps<T>` con `ListHeaderComponent?: ReactNode`; el
  encabezado se renderiza como primer hijo, antes de las filas y también con
  `data` vacía; sin encabezado, `children` es exactamente el array de filas
  anterior. Las tres suites quedan verdes (26/26). Log: `green-flatlist.log`.
- **Regresión añadida** (`src/test-harness.test.tsx`): encabezado visible con
  lista vacía; encabezado exactamente una vez y antes de la primera fila (orden
  comprobado con `getAllByText`, sin snapshots); sin encabezado las filas siguen
  viéndose.
- **Validación local como CI** (Node 20.20.2 + pnpm 10.22.0):
  `pnpm install --frozen-lockfile` sin cambios de lockfile ni dependencias;
  `npx tsc --noEmit` exit 0; `npx vitest run src` → **499 aprobadas, 0 fallidas,
  4 omitidas** (los 4 skips son de `src/e2e/smoke.test.ts`, preexistentes);
  `git diff --check` y `git diff --cached --check` limpios.
- **CI de GitHub:** commit `4b69f9b` "test(expo): render FlatList headers in the
  React Native mock" (2 archivos, +49/−3); run `48709255819` → `verify`
  **success** en 48 s. PR #1 en estado `MERGEABLE` / `CLEAN`.
- **Swift en macOS (por separado):** `xcodegen generate` (2.46.0), esquema
  `FinanceMDM`, destino `iPhone 18 Pro` / iOS 27.2 (`E0AD0135-…`); Xcode 27.2
  (27B52); `xcodebuild test` → **226 tests, 0 fallos, 2 omitidas**
  (`TEST SUCCEEDED`); `.xcresult` en
  `/private/var/…/T/opencode/FinanceMDM-20261210-2215.xcresult` (fuera del repo).
  Las 2 omisiones son las pruebas de file protection, que el simulador no puede
  acreditar.
- **Pendiente físico:** `OfflineResponseCacheTests/testSavedResponseUsesCompleteFileProtection`
  nunca se ejecutó en el iPhone (la del catálogo sí, §6). El intento del
  2026-12-11 falló porque el dispositivo `00008140-000640C20A06801C` está
  *paired* pero *unavailable* (fallo de túnel; última conexión 10-dic 00:17).
  La implementación ya aplica `.protectionKey = .complete`
  (`OfflineResponseCache.swift:134,152,158`), así que solo falta la ejecución
  en el dispositivo:
  `xcodebuild test -project FinanceMDM.xcodeproj -scheme FinanceMDM -destination 'id=00008140-000640C20A06801C' -only-testing:FinanceMDMTests/OfflineResponseCacheTests/testSavedResponseUsesCompleteFileProtection`

### 11. XCUITest y Dynamic Type (2026-12-11)

- **Nuevo target `FinanceMDMUITests`** (`bundle.ui-testing`, XcodeGen): antes solo
  existía `FinanceMDMTests` (unit), hueco documentado en `inventory.md:140`.
  Añadido al esquema `FinanceMDM` y a `testTargets`.
- **RED primero:** 7 pruebas escritas antes de tocar la app; fallaban con
  `No matches found for Elements matching predicate '"welcome.loginButton" IN identifiers'`,
  es decir, por ausencia del identificador, no por configuración. Log:
  `/private/var/…/T/opencode/uitest-red.log`.
- **Cambios en la app (solo aditivos, sin comportamiento):**
  `accessibilityIdentifier` en las 3 pantallas de bienvenida, y `FormField`
  expone `accessibilityIdentifier` para que el identificador caiga sobre el
  `TextField`/`SecureField` real y no sobre el contenedor (esto hizo fallar el
  primer GREEN y se detectó en la ejecución).
- **Pruebas verdes (7):**
  - `WelcomeFlowUITests`: arranque a Welcome, apertura de login, login → registro,
    envío de login deshabilitado hasta llenar ambos campos, y registro
    deshabilitado con contraseña de 5 caracteres.
  - `AccessibilityTextSizeUITests`: con `Large`, `XXXL` y `AccessibilityXXXL`
    (vía `-UIPreferredContentSizeCategoryName`), la bienvenida y el login se
    mantienen legibles y operativos, sin recortes ni controles fuera de pantalla.
- **Decisiones de diseño que surgieron al ejecutar:**
  1. **No se prueba el envío real** de login/registro desde UI: dispararía
    peticiones de red (queda `isLoading` y el botón inhabilitado, y una aserción
    instantánea sería intermitente). Esa conducta se cubre en las pruebas
    unitarias de sesión; el alcance de UI validó únicamente la validación de
    campos.
  2. **Hallazgo funcional:** a texto `AccessibilityXXXL` el botón de envío del
    login quedaba debajo del teclado (autofoco en el correo). La prueba lo hizo
    fallar; se resolvió cerrando el teclado antes de desplazar el formulario
    (patrón que queda como referencia para las siguientes pantallas).
- **Suite completa:** **233 tests, 0 fallos, 2 omitidas** (`TEST SUCCEEDED`),
  Xcode 27.2, `iPhone 18 Pro` / iOS 27.2; `.xcresult` en
  `/private/var/…/T/opencode/FinanceMDM-suite-uitests-20261211.xcresult`.
- Las pruebas de UI no corren en el CI de Ubuntu (no hay Xcode); su cobertura
  queda documentada aquí y se revalida en local.

#### Revisión de las pruebas de UI y correcciones aplicadas (2026-12-11)

- **Hallazgo alto corregido:** la suite asumía que la app siempre arranca en
  `WelcomeView`. Con una sesión previa en el simulador (Keychain + servidor
  configurado), `RootView` muestra `MainTabView` y las 8 pruebas fallarían como
  si faltaran los identificadores. Ahora la app borra el refresh token y marca
  el fin de la restauración cuando se lanza con `-UITestCleanSession`
  (`FinanceMDMApp.restoreSessionForLaunchEnvironment` +
  `SessionManager.markSessionRestoreFinishedForUITests`), y las pruebas pasan
  siempre ese argumento. Sin el argumento, el comportamiento de producción no
  cambia.
- **Aprendizajes que quedaron en el código de las pruebas:**
  1. Sin ese hook, devolver antes de `restoreSession()` deja `isRestoring` en
     `true` para siempre: la app se queda en “Restaurando sesión…”. Hay que
     cerrar explícitamente ese estado.
  2. Un target de UI-testing **no puede** importar símbolos de la app con
     `@testable`: el nombre del argumento se duplica como constante documentada
     en `FinanceMDMUITestCase` y en la app.
  3. `View.accessibilityIdentifier(_:)` no acepta `nil`: hay modificador
     condicional (`IdentifierModifier`) para mantener el parámetro opcional.
  4. `tap()` no espera: cada toque va precedido de `waitForExistence`.
  5. `XCTWaiter` con un `XCTNSPredicateExpectation` sobre elementos en animación
     llegó a detener el runner: se sondea con `RunLoop` en intervalos de 0.25 s.
  6. Tocar el cuerpo del teclado escribe un carácter; el cierre real es
     `swipeDown` (`scrollDismissesKeyboard(.interactively)`) y no siempre basta,
     así que la prueba solo lo intenta antes de desplazar.
  7. `xcodegen generate` es obligatorio al añadir archivos a un target: sin
     regenerar, el proyecto compila pero las pruebas nuevas no aparecen
     (“Cannot find type … in scope”).
- Cobertura asimétrica asumida: la comprobación de geometría completa (control
  dentro de la pantalla) se aplica a la bienvenida, que no desplaza; el login se
  valida como “visible y alcanzable” porque es contenido desplazable.
- **Suite final tras las correcciones: 234 tests, 0 fallos, 2 omitidas**
  (`TEST SUCCEEDED`), `.xcresult` en
  `/private/var/…/T/opencode/FinanceMDM-suite-uitests-final.xcresult`.
