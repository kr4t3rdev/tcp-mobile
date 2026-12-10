# Inventario por operación — FMD-IOS-00

Fecha de diagnóstico: 2026-12-03.
Fuente de contrato: backend `kr4t3rdev/Inventario` `origin/main` @ `af79699b2`.
Checkout local del backend: `a4f743e0c` (58 commits detrás; ver `evidence.md`).
iOS: worktree `feat/offline-ios-products-cache` @ `6b30baa` sobre `main` `305ec6c`.

Leyenda de estado:

- **Impl.** — pantalla/servicio iOS existe y llama la ruta real.
- **Parcial** — existe lectura o parte de las acciones, no el flujo completo.
- **Faltante** — no hay pantalla/servicio iOS.
- **Bloqueado** — requiere contrato, permiso, decisión o dispositivo.

Leyenda offline:

- **Lectura** — consulta local autorizada tras sincronizar.
- **Borrador** — se guarda localmente, no es oficial.
- **Cola** — operación pendiente idempotente (no habilitada).
- **Online** — requiere conexión y validación del servidor.

La columna «Permiso/plan» usa «Tenant» como abreviatura: además del tenant, el
backend aplica el permiso del grupo v1 (`inventario.*`, `ventas.*`, `compras.*`,
`operaciones.*`, `financiero.*`, `produccion.*`, `rrhh.*`) definido en
`src/lib/auth/route-permissions.ts`. El detalle autoritativo está en
`permission-matrix.md`; no se deduce ruta por ruta.

## 1. Autenticación y sesión

| Operación | Ruta v1 | iOS | Offline | Permiso | Evidencia | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Login | `POST /auth/login` | Impl. | Online | Público | `AuthModelsTests` (7) | Implementado |
| Refresh | `POST /auth/refresh` | Impl. | Online | Refresh token | `ProductsServiceTests.testError401…` | Implementado |
| Logout | `POST /auth/logout` | Impl. | Online (best effort) | Autenticado | Sin XCTest de `SessionManager` | Parcial |
| Sesión actual | `GET /auth/me` | Impl. | Online | Autenticado | Sin XCTest | Parcial |
| Registro | `POST /auth/register` | Impl. | Online | Público | `AuthModelsTests` | Implementado |
| Listar/cambiar tenant | `GET/POST /auth/tenants` | Impl. | Online | Autenticado | `AuthModelsTests` | Implementado |
| Reabrir sin red | — | No permitido | — | — | Plan decisión 7 | Bloqueado por política |

## 2. Gestión / maestros

| Operación | Ruta v1 | iOS | Offline | Permiso/plan | Evidencia | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Productos: snapshot | `GET /products/sync/snapshot` | Impl. | Lectura | Tenant | `ProductsTests` (17) | Implementado (RED de contrato en curso) |
| Productos: cambios | `GET /products/sync/changes` | Impl. | Lectura | Tenant | `ProductsTests` | Implementado; cursor inválido no recupera |
| Productos: lista | `GET /products` | Impl. | Lectura vía sync | Tenant | `ProductsTests` | Implementado; RED/GREEN de aliases probado en simulador; suite completa en curso |
| Productos: detalle | `GET /products/{id}` | Impl. | Online | Tenant | `ProductsTests.testGetById` | Parcial: sin fallback offline y con drift de precio/costo |
| Productos: stock | `GET /products/stock` | Impl. | Lectura de stock anterior | Tenant | `ProductsTests.testStockConstruyeQuery` | Implementado |
| Productos: alta/edición/baja | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: falta contrato móvil |
| Categorías: lista/detalle | `GET /categorias[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Implementado |
| Categorías: alta | Solo legacy `POST /api/mobile/categories` | Faltante | Online | Tenant | — | Bloqueado: no está en v1 |
| Unidades: CRUD | `GET/POST/PUT/DELETE /units` | Impl. | Online | Tenant | `WarehousesTests` (8) cubre almacenes; unidades sin XCTest propio | Implementado |
| Almacenes: CRUD | `GET/POST/PUT/DELETE /warehouses` | Impl. | Online | Tenant | `WarehousesTests` (8) | Implementado |
| Proveedores: CRUD | `GET/POST/PUT/DELETE /providers` | Impl. | Online | Tenant | `ProvidersTests` (8) | Implementado |
| Clientes: CRUD | `GET/POST/PUT/DELETE /clients` | Impl. | Online | Tenant | `ClientsTests` (9) | Implementado |
| Puntos de venta: lista/detalle | `GET /puntos-venta[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Implementado |
| Puntos de venta: alta/edición | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: no está en v1 |
| Listas de precio: lista/detalle | `GET /listas-precios[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Implementado |
| Listas de precio: alta/edición | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: no está en v1 |
| Stock masivo | `GET /products/stock` | Impl. | Online | Tenant | Sin XCTest | Implementado |

## 3. Inventario, compras y operaciones

| Operación | Ruta v1 | iOS | Offline | Permiso/plan | Evidencia | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Ventas: lista/detalle | `GET /sales[/{id}]` | Impl. | Online | Tenant | `SalesTests` (10) | Implementado |
| Ventas: crear | `POST /sales/create` | Impl. | Online | Tenant | `SalesTests` | Implementado |
| Ventas: editar | `PATCH /sales/{id}/update` | Impl. | Online | Tenant | `SalesTests` | Implementado |
| Ventas: anular | `POST /sales/{id}/cancel` | Impl. | Online | Tenant | `SalesTests` | Implementado |
| Ventas: borrador offline | — | Faltante | Borrador | Tenant | — | Bloqueado por política |
| Facturas: lista/detalle | `GET /facturas[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Facturas: emisión/cobro | No existe en v1; legacy `invoicing` solo GET | Faltante | Online | Tenant | — | Bloqueado: falta contrato |
| Ofertas: lista/detalle | `GET /ofertas[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Ofertas: crear/confirmar | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: falta contrato |
| Compras: lista/detalle | `GET /compras[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Compras: crear | Solo legacy `POST /api/mobile/purchases` | Faltante | Online | Tenant | — | Bloqueado: no está en v1 |
| Compras: recepción | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: falta contrato |
| Transferencias: lista/detalle | `GET /transferencias[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Transferencias: crear | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: falta contrato |
| Mermas: lista/detalle | `GET /mermas[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Mermas: crear | Solo legacy `POST /api/mobile/mermas` | Faltante | Online | Tenant | — | Bloqueado: no está en v1 |
| Servicios: lista/detalle | `GET /servicios[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Servicios: crear | Solo legacy `POST /api/mobile/services` | Faltante | Online | Tenant | — | Bloqueado: no está en v1 |
| Contratos: lista/detalle | `GET /contratos[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Contratos: firma/cambios | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: falta contrato |
| Producción: lista/detalle | `GET /produccion[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Producción: consumos/resultados | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: falta contrato |
| Reparaciones: lista/detalle | `GET /reparaciones[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Reparaciones: transiciones | No existe en v1 | Faltante | Online | Tenant | — | Bloqueado: falta contrato |
| Empleados: lista/detalle | `GET /empleados[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura; datos sensibles no se cachean) |
| Gastos: lista/detalle | `GET /gastos[/{id}]` | Impl. | Online | Tenant | Sin XCTest | Parcial (solo lectura) |
| Gastos: crear | Solo legacy `POST /api/mobile/expenses` | Faltante | Online | Tenant | — | Bloqueado: no está en v1 |
| POS / turnos | Solo legacy `/api/mobile/pos/*` | Faltante | Online | Tenant | — | Faltante (no está en v1) |
| Planes y referidos | Solo legacy `/api/mobile/plans`, `/referrals` | Faltante | Online | Tenant | — | Faltante (no está en v1) |

## 4. Contabilidad (permiso `financiero.contabilidad.acceder` + features de plan)

| Operación | Ruta v1 | iOS | Offline | Plan | Evidencia | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Bancos: cuentas/historial | `GET /accounting/bank-accounts` | Impl. | Online | `contabilidad` | `BankingTests` (12) | Implementado |
| Bancos: transferencias | `GET/POST /accounting/bank-transfers`, `validate`, `comprobante` | Impl. | Online | `contabilidad` | `BankingTests` | Implementado |
| Bancos: ajustes | `GET/POST /accounting/bank-adjustments` | Impl. | Online | `contabilidad` | `BankingTests` | Implementado |
| Conciliaciones | `GET/POST /accounting/reconciliation/*` | Impl. | Online | `contabilidad` | `ReconciliationTests` (7) | Implementado |
| CxC / CxP | `GET /accounting/accounts-*` | Impl. | Online | `contabilidad`, `cuentas-*` | `ReceivablesPayablesTests` (7) | Implementado |
| Préstamos/deudas cash | `GET/POST/PUT/payments/comprobante/history/stats` | Impl. | Online | `prestamos-cash`, `deudas-cash` | `CashFinancingTests` (10) | Implementado |
| Anticipos | `GET/POST/PUT/DELETE/ejecutar/revertir/available/reports` | Impl. | Online | `contabilidad` | `AdvancesTests` (9) | Implementado |
| Configuración: tipos de pago | `GET/PUT/DELETE /accounting/payment-types` | Impl. | Online | `contabilidad` | `ConfigurationTests` (9) | Implementado; falta `available-accounts` |
| Configuración: monedas/tasas/logs | `GET /accounting/exchange/*`, `/accounting/logs` | Impl. | Online | `contabilidad` | `ConfigurationTests` | Implementado |
| Inyecciones de capital | `GET/POST /accounting/capital-injections` | Faltante | Online | `inyeccion-capital` | — | Faltante |
| Reportes contables | `GET /accounting/reports/*`, `/dashboard/*` | Impl. | Online | `contabilidad`, `facturas-vencidas` | `ReportsTests` (8), `CoreTests` (15) | Implementado; falta `/dashboard/stats` |

## 5. Administración global

| Operación | Ruta v1 | iOS | Offline | Permiso | Evidencia | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Salud | `GET /admin/health` | Impl. | Online | Admin global | `AdminTests` (13) | Implementado |
| Usuarios | `GET/PATCH/POST /admin/users/*` | Impl. (subconjunto) | Online | Admin global | `AdminTests` | Parcial; falta `login-history` |
| Licencias | `GET/POST /admin/licenses/*` | Impl. | Online | Admin global | `AdminTests` | Implementado |
| Membresías | `GET/POST /admin/memberships/*` | Impl. | Online | Admin global | `AdminTests` | Implementado |
| Tenants | `GET /admin/tenants` | Impl. (solo lista) | Online | Admin global | `AdminTests` | Parcial; faltan detalle, licencia, update, activate/delete, remove-user |
| Sesiones | `GET/POST /admin/sessions*` | Faltante | Online | Admin global | — | Faltante |
| Auditoría | `GET /admin/activity-logs` | Faltante | Online | Admin global | — | Faltante |

## 6. Hallazgos transversales

1. **Drift de contrato en productos.** `GET /products` y `GET /products/{id}`
   devuelven la fila de `ProductoService` (`precioVenta`, `precioCosto`,
   `codigoInterno`, `codigoNegocio`, `sku`), pero `docs/openapi/mobile-v1.json`
   declara `precio`, `costo`, `codigo`. El modelo Swift ahora tolera ambas formas
   (RED/GREEN probado localmente); pendiente corregir contrato y SDK en FMD-IOS-09.
   Antes del cambio el detalle online mostraba `—` en precio, costo, margen y código. El SDK
   TypeScript generado también sigue el esquema stale. Corregir servidor/contrato
   y regenerar SDK en FMD-IOS-09.
2. **Los tres códigos se colapsaban.** El snapshot entrega `codigoInterno`,
   `codigoNegocio` y `sku`; `MobileSyncProduct.product` conserva solo el primero
   no nulo. FMD-IOS-01 ya los conserva también en caché y permite buscar por los
   tres (RED/GREEN probado localmente).
3. **El detalle de producto no tiene fallback offline.** Con catálogo caliente y
   sin red, la lista funciona pero el detalle falla.
4. **No hay XCUITest ni target de UI.** Solo existe `FinanceMDMTests` (unit).
5. **No hay escáner.** No existe campo de código de barras en el contrato; los
   códigos imprimibles son `codigoInterno`/`codigoNegocio`/`sku`. Requiere
   decisión de producto y permiso de cámara; no se implementa por suposición.
6. **No hay gating de rol/plan en la UI.** Las pestañas y acciones se muestran
   siempre; el backend rechaza con 403. La matriz de visibilidad es FMD-IOS-18.
7. **La caché no está excluida de respaldo.** `FileProductCatalogCache` aplica
   `FileProtectionType.complete`, pero no marca `isExcludedFromBackupKey`.
8. **Cursor inválido no se recupera.** Un 400 de `/products/sync/changes` deja el
   catálogo en error permanente; falta reiniciar snapshot (FMD-IOS-03).
9. **Sin sincronización por ciclo de vida.** No hay refresh al volver a primer
   plano ni al reconectar (FMD-IOS-06).
10. **Contrato v1 incompleto para escrituras.** Compras, gastos, mermas,
    servicios, categorías y POS solo tienen escritura en rutas legacy
    `/api/mobile/*`, fuera de `mobile-v1.json`; ofertas, facturas,
    transferencias, contratos, producción y reparaciones no tienen escritura
    móvil documentada.
11. **El spec e2e de sync no corre en CI normal.** `e2e/mobile-product-sync.spec.ts`
    existe en `origin/main`, pero ningún workflow de PR/push ejecuta Playwright;
    solo `e2e-prod.yml` (manual). FMD-IOS-04 debe añadir un job aislado.
12. **Checkout backend local desactualizado.** 58 commits detrás de
    `origin/main`; el plan y el spec solo están en el ref remoto.
13. **Un 403 ya no cierra la sesión.** Antes `APIClient` interpretaba todo 403
    autenticado como sesión inválida (`expireSession()`) y lanzaba `.validation`,
    perdiendo el código y la caché. Ahora lanza `.forbidden(message:)` sin tocar
    token ni catálogo (FMD-IOS-09); falta el gate visual por permiso/plan
    (FMD-IOS-18).
14. **La autorización v1 está centralizada.** `route-permissions.ts` mapea el
    primer segmento a una clave del registry; las rutas contables no repiten
    `requirePermission`. Contar guardas por archivo subestima el gate real.
