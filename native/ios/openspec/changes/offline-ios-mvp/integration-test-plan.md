# tcp-mobile: pruebas iniciales de la integración nativa

Worktree: `/Volumes/Server/Proyectos/financemdm-ios-worktrees/tcp-mobile-native-import`.
Rama esperada: `integration/ios-native`. Base de integración: `tcp-mobile/main` @ `3b95c79`. Fuente Swift: `6ec1357`.
Expo vive en la raíz; Swift en `native/ios/`. Esta importación no incluye Android nativo. El otro checkout Expo, en `TCP/mobile`, tiene trabajo local y queda fuera del alcance.

## 0. Preflight

- Abrir el worktree de integración desde OpenCode local en la Mac. Verificar el directorio Git raíz, rama, SHA y estado. La importación estaba sin commit al preparar este plan: no considerarla ausente por ese motivo. Si el directorio o rama no coincide, detenerse sin cambiarla.
- Registrar versiones de Node, pnpm, Xcode y XcodeGen; no instalar o actualizar herramientas globalmente para resolver un fallo. Mantener logs, DerivedData y resultados fuera del repo; no dejar credenciales en logs.
- No modificar código ni reescribir lockfile. No hacer commit/push. Usar mocks/datos sintéticos; no ejecutar smoke real, Railway ni producción.

## 1. Swift en simulador: prioridad de este pase

- En `native/ios/`, verificar `project.yml` y generar con `xcodegen generate`. El proyecto generado no se versiona. Usar `xcodebuild -list -project FinanceMDM.xcodeproj` y `xcodebuild -showdestinations -project FinanceMDM.xcodeproj -scheme FinanceMDM`.
- Elegir un simulador disponible por UDID. Verificar que las pruebas no apunten a producción. Ejecutar `xcodebuild test` con proyecto, esquema FinanceMDM, destino `platform=iOS Simulator,id=<UDID>`, DerivedData y `.xcresult` nuevos fuera del repo. Conservar log y código de salida. No usar un resultado antiguo como baseline. Referencia histórica de la app original: 172 aprobadas, 0 fallidas y 1 omitida.
- Si sale `sandbox-exec: sandbox_apply: Operation not permitted` con errores de macros SwiftUI, registrar que el entorno no permite compilar; no cambiar código ni desactivar protecciones. Ejecutar la comprobación desde Xcode en la Mac si OpenCode tampoco puede. La lectura de targets y esquema no sustituye compilar y correr pruebas.
- Resultado esperado: app y XCTest compilan, suite reportada con número real de aprobadas/fallidas/omitidas, evidencia .xcresult y ruta del log.

## 2. Expo en la raíz: comprobar que no hay regresión

- Reproducir el entorno de CI existente: Node 20 y pnpm 10. Si no están disponibles, informar el bloqueo en lugar de modificar el lockfile o el entorno global.
- `pnpm install --frozen-lockfile`, `pnpm run typecheck` y `env -u SMOKE_BASE_URL -u SMOKE_EMAIL -u SMOKE_PASSWORD pnpm test`. Revisar que las suites activas sean locales o simuladas antes de ejecutarlas. Las pruebas contra un backend real quedan fuera de este pase.
- Comparar los resultados con el estado Git del preflight. Si falla Expo, identificar si el mismo fallo existe en la base `3b95c79` usando una copia limpia, no el checkout con cambios locales. No arreglar Expo dentro de la importación Swift.

## 3. Productos offline: aceptación posterior al baseline

Primero en simulador, luego en iPhone físico para protección de archivos y accesibilidad. Solo con backend local de pruebas o staging expresamente autorizado, cuenta sintética y datos conocidos:
1. Iniciar sesión online, abrir Productos y esperar el catálogo.
2. Cortar la red con la sesión ya validada. Buscar por nombre y código, abrir detalle y comprobar el aviso y la fecha de caché. No debe aparecer el costo.
3. Restablecer la red y refrescar manualmente. Verificar que altas, cambios y bajas del catálogo sintético se reflejan sin duplicados.
4. Verificar que no se cruzan datos entre cuentas o empresas. Probar estados sin caché y errores con mocks, sin cambiar permisos de cuentas reales.
5. Registrar lo pendiente sin confundirlo con regresiones: reapertura offline de 24 h, reanudación automática, escrituras pendientes e iPhone físico si no se ejecutó.

## Salida y siguiente lote

Entregar matriz Swift / Expo / aceptación manual, con entorno, comandos, resultados y bloqueos. Registrar la ejecución en `evidence.md` sin marcar tareas no comprobadas. Detenerse tras el baseline y reportar. El lote de implementación 1A/1B de `execution-plan.md` se corre por separado con RED → GREEN → refactor → suite. Verificar paridad con el OpenAPI del backend cuando se autorice ese trabajo; no regenerar SDK ni cambiar el contrato en este pase.
