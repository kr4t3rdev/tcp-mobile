# FinanceMDM iOS: plan de ejecución offline-first

Fecha de revisión: 2026-12-05. Cambio OpenSpec: offline-ios-mvp.
Rama: `feat/offline-ios-products-cache`. Referencia revisada: `6ec1357`.
Este documento complementa `proposal.md`, `tasks.md`, `evidence.md`, `inventory.md` y `permission-matrix.md`. No da por aprobada ninguna etapa ni sustituye sus evidencias.

## Estado y límites

- Productos ya tiene listado, búsqueda, detalle de solo lectura, caché por usuario/empresa/servidor sin costo, snapshot paginado, delta, bajas y recuperación de cursor inválido.
- El worktree revisado en el volumen Server tenía cambios sin commit solo en `graphify-out/`. Preservarlos: no limpiar, mover, regenerar ni incluirlos en ningún cambio del piloto.
- Evidencia histórica: 173 pruebas totales, 172 aprobadas, 0 fallidas, 1 omitida en simulador. No es el resultado de un baseline nuevo ni evidencia de iPhone físico.
- Reapertura offline de 24 h, envío de escrituras y release no aprobados. No probar contra producción ni tocar datos reales. No tocar backend, publicar, crear commits ni hacer push como parte del primer lote.

## TDD estricto y entrega

1. Una tarea a la vez. Registrar SHA, comando, destino y ruta del .xcresult sin secretos.
2. RED: una prueba nueva debe fallar por la conducta objetivo; un fallo de compilación o de entorno no cuenta. Si algo ya pasa, anotarlo como cobertura de regresión, no como RED.
3. GREEN: cambio mínimo; ejecutar la prueba dirigida y luego la suite relevante. Refactor con pruebas verdes. Comparar la suite completa al final de cada arreglo; no desactivar tests ni bajar aserciones.
4. Reflejar solo resultados reales en `tasks.md` y `evidence.md`; preservar la evidencia histórica. Si algo no puede verificarse, indicar por qué, sin marcarlo completo.

## 0. Baseline reproducible

- Desde el worktree del volumen Server, verificar rama, SHA actual, estado de Git y configuración efectiva de Xcode. Inspeccionar cambios ajenos sin sobrescribirlos.
- Enumerar destinos para el esquema FinanceMDM. Usar un simulador disponible y verificar que el .xcodeproj corresponde al project.yml. Si hay que regenerar, confirmar que no se pisa trabajo ajeno. Usar DerivedData y .xcresult fuera del repo, en rutas nuevas.
- Correr la suite completa antes del código. Si una regresión de baseline o el entorno impide obtener una corrida fiable, documentarlo y no afirmar un RED/GREEN. Usar servicios simulados e insumos sintéticos.

## 1A. Renovación de sesión: distinguir fallo temporal y rechazo

Punto de partida: `APIClient.swift`; revisar `SessionManager.swift`, `APIClientSessionTests.swift` y `SessionManagerTests.swift`. Relacionar con FMD-IOS-02/09.

- RED 1: recurso protegido devuelve 401, y explícitamente `/auth/refresh` pierde la red o devuelve 5xx. El error debe seguir siendo temporal; preservar refresh token y caché. El test actual de arranque sin red no sustituye este caso.
- RED 2: dos pedidos concurrentes reciben 401 y esperan una única renovación. Ambos observan el mismo resultado de esa renovación y no se borra la sesión por error transitorio. Hacer la concurrencia determinista con una barrera o un doble controlable, sin sleeps arbitrarios.
- RED 3: cerrar sesión o sustituir credenciales mientras la renovación está en vuelo. Una respuesta tardía no puede guardar tokens viejos ni restaurar el contexto anterior. Las pruebas no deben usar el Keychain real.
- GREEN: clasificar el resultado según el contrato, no convertir red/5xx/cancelación en credenciales inválidas. Centralizar aplicación de la respuesta y comprobar que la sesión siga siendo la misma antes de persistir. No introducir reintentos ciegos de una renovación con rotación.
- Regresión: rechazo definitivo de credenciales limpia estado, y un 403 por permisos de un recurso no expira la sesión ni habilita el fallback de ese recurso. No suponer qué significa un 403 del endpoint de renovación sin comprobar el contrato.
- Aceptación: casos dirigidos y suite verde; sin cambios en política de 24 h.

## 1B. Reintento del detalle con el contexto correcto

Relacionar con FMD-IOS-10. En `ProductDetailView.swift`, la carga inicial pasa usuario y empresa, pero la acción Reintentar no.

- RED: reproducir la ruta que usa Reintentar: falla inicial sin usar caché, luego fallo de red o 5xx con el producto guardado en el ámbito correcto. El detalle debe reaparecer con aviso y fecha de caché. No basta llamar al modelo desde el test con parámetros que el botón no pasa.
- GREEN: compartir una acción comprobable entre carga inicial y Reintentar, usando el usuario y empresa vigentes. Añadir regresiones para 401, 403, producto inexistente y caché de otra cuenta/empresa/servidor; no mostrarles contenido de respaldo.
- Aceptación: suite verde. La comprobación del botón en pantalla queda explícitamente pendiente de una prueba de interfaz o validación en iPhone; hoy solo hay target unitario.

## 2. Reapertura sin red y aceptación en iPhone (FMD-IOS-01/02/05)

**No implementar ni activar sin aprobación de la política.** Propuesta: solo lectura por hasta 24 h desde la última validación online para el mismo usuario, empresa y servidor. Sin primera validación no hay acceso; abrir sin conexión no renueva el plazo. Si el tiempo no se puede verificar de forma segura, exigir revalidación. Al vencer, bloquear acceso, no eliminar por ese solo hecho futuros borradores. Un rechazo verificado invalida el acceso local; decidir explícitamente la retención de borradores ante cierre de sesión o revocación antes de introducirlos.

Probar antes, justo al vencer y después del límite, cambio o retroceso del reloj, reinicio, separación de cuentas/empresas y permisos revocados al reconectar. Con datos sintéticos en iPhone físico: modo avión, búsqueda, detalle, última actualización, protección efectiva de archivos, VoiceOver y Dynamic Type.

## 3. Reanudación automática (FMD-IOS-06)

Sincronizar al recuperar la conexión y al volver a primer plano; mantener reintento manual. Una sincronización activa por cuenta/empresa; descartar resultados viejos tras salir o cambiar de contexto. Persistir datos y cursor juntos. Probar red intermitente, reconexiones repetidas, cierre entre páginas, cursor inválido y cambio de empresa. Mostrar última sincronización y estado de datos guardados. Tras reconexión, revalidar sesión y reanudar sin duplicados. No prometer ejecución en segundo plano en un plazo fijo.

## 4. Piloto de escrituras: borrador de venta (FMD-IOS-04/07/08/09/12)

Primero borrador local durable por usuario y empresa; envío apagado por defecto. Antes del envío, confirmar en staging el contrato v1: identificador estable de operación, idempotencia en servidor, versiones, conflictos y permisos. Si el contrato falta, seguir en borrador local. Cualquier trabajo de OpenAPI/SDK/CI es separado y requiere autorización en el repo backend.

Probar reinicio con pendiente, respuesta perdida tras aceptación, duplicados, revocación, edición concurrente, cambios de stock/precio, reintentos limitados y estados visibles. No sobrescribir conflictos en silencio. No cobrar, contabilizar, emitir una factura definitiva ni confirmar inventario sin validación del servidor.

## 5. Extensión por módulo y salida (FMD-IOS-11 a 21)

Inventario → ventas/facturas → compras → producción/servicios → gastos/finanzas → RR. HH./configuración. Clasificar cada operación como lectura offline, borrador offline o solo online. Cerrar con pruebas de contrato/permisos en CI, staging sintético, iPhone físico, candidato de TestFlight y forma de desactivar funciones sin perder borradores pendientes.

## Alcance de la primera ejecución en OpenCode

Ejecutar 0 → 1A → 1B. No saltar fases ni empezar 2–5. Entregar archivos cambiados, pruebas RED/GREEN, suite y pendientes. No hacer commit/push sin que el usuario lo pida.
