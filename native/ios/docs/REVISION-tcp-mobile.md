# Revisión de `kr4t3rdev/tcp-mobile` — base para la app nativa iOS (Swift)

**Repo:** `kr4t3rdev/tcp-mobile` (privado) · **Revisado:** 2026-10-06
**Propósito:** base para construir la app nativa iOS en Swift en esta ventana.

> La revisión técnica exhaustiva (endpoints, modelos, capas de red, pantallas)
> está en `~/workspace/your_files/tcp-mobile-documentacion.md` (se generó para
> la app Android). Este documento resume lo que importa para el port a Swift
> y las decisiones tomadas.

## 1. Qué es

Cliente móvil **de referencia** (no producción) del backend TCP/FinanceMDM:
Expo 54 + React Native 0.81.5 + React 19 + TypeScript, contra el API
**mobile-first** `{BASE_URL}/api/mobile/v1` (88 rutas / 110 operaciones).
El contrato OpenAPI vive en el repo del backend (`kr4t3rdev/Inventario`,
`docs/openapi/mobile-v1.json`); el SDK TypeScript generado
(openapi-generator 7.17.0) está vendido en `sdks/mobile-v1/typescript`.

- 473 tests (469 en verde), typecheck limpio, CI en verde.
- `PRODUCT.md` declara plataforma objetivo **iOS** (HIG, SF Symbols),
  español neutro, temas Claro/Oscuro/Sistema. El port nativo honra eso.
- Sin soporte offline.

## 2. Navegación (5 pestañas + admin)

Sin expo-router: navegación por estado. Máquina raíz: `loading` →
`signed-out` (`welcome` → `login`/`register`) | `signed-in` → admin global
(`role == "admin"` sin `tenantId`) o `BusinessShell` con 5 pestañas:

| Pestaña | Icono SF | Contenido |
|---|---|---|
| Panel | `chart.pie.fill` | `GET /dashboard/stats` → Total, Pendiente, Pagado, Vencido |
| Gestión | `shippingbox.fill` | Productos (lista/buscar/detalle/stock por ubicación, stock masivo), Categorías, Unidades, Almacenes CRUD, Proveedores CRUD, Puntos de venta, Listas de precio |
| Acciones | `cart.fill` | Ventas (listar/crear/detalle/editar obs.+descuento/anular con motivo), Clientes CRUD, Facturación, Ofertas, Compras, Transferencias, Mermas, Servicios, Contratos, Producción, Reparaciones, Empleados (asistencia/vacaciones/nómina), Gastos |
| Contabilidad | `dollarsign.circle.fill` | 7 secciones: Bancos, Conciliaciones, CxC/CxP, Préstamos y deudas, Anticipos, Configuración, Reportes |
| Config | `gearshape.fill` | Mi Empresa, Usuarios, Licencias, Planes, Referidos, Perfil (tema + logout) |

## 3. Sesión segura (reglas que el port debe respetar)

- **Access token solo en memoria**; **refresh token en almacenamiento seguro**
  (en RN: `expo-secure-store`, clave `tcp.mobile.refresh-token`,
  `WHEN_UNLOCKED_THIS_DEVICE_ONLY`). En iOS: **Keychain**
  (`kSecClassGenericPassword`, `kSecAttrAccessibleAfterFirstUnlock`).
- Rotación: persistir el refresh **nuevo antes** de reemplazar el access en memoria.
- **Registro no crea sesión**: muestra el mensaje del servidor y guía al login.
- **Logout limpia el estado local aunque falle la revocación remota.**
- 401/403 en pantallas protegidas → limpiar sesión → volver a Bienvenida.
- Los cuerpos de error no se registran (no loguear tokens).

## 4. Las 3 capas de red del repo (y la decisión del port)

El repo mezcla: (A) adaptadores del SDK generado — **expiran sesión directo
ante 401, sin refresh**; (B) `http-client` compartido — **refresh single-flight
ante 401 + reintento 1 vez + retry con backoff** (3 intentos, 500ms→8s); (C)
`fetch` crudo sin manejo alguno.

**Decisión para iOS: unificar en (B).** `APIClient` (MainActor, sin locks)
hace refresh single-flight ante 401, reintenta una vez, expira la sesión si
falla, y reintenta con backoff solo errores de red/5xx. Es el comportamiento
recomendado por la propia revisión.

## 5. Rutas legacy fuera del contrato v1

Sin OpenAPI; tipar a mano desde `src/*-api.ts`:

| Módulo | Rutas |
|---|---|
| offers, invoicing, categories, units, transfers, mermas, purchases, services, contracts, expenses, expense-concepts, plans, referrals, pos | `GET/POST/... /api/mobile/*` (sin `/v1`) |
| employees, attendance, vacations, payroll | `/api/empleados/*` |
| production | `/api/produccion/*` |
| reparaciones | `/api/reparaciones/*` |
| company | `GET/PUT /api/mi-empresa` |

`APIClient` soporta ambas bases: `Endpoint.Base.apiV1` (`{BASE}/api/mobile/v1`)
y `Endpoint.Base.origin` (`{BASE}`) para estas rutas.

## 6. Detalles del contrato que hay que respetar

- **Auth**: `POST /auth/login {email, password}` (+ header opcional `X-Tenant-Id`)
  → `AuthSession`; `POST /auth/refresh {refreshToken}` → `TokenPair`
  (`{accessToken{token, expiresInSeconds}, refreshToken{…}}`);
  `POST /auth/logout`; `POST /auth/register {name, email, password}` →
  `{message, success}`; `GET /auth/me`; `GET /auth/tenants`;
  `POST /auth/tenants {tenantId}` → `SwitchTenantResponse`.
- **Dashboard**: `GET /dashboard/stats` devuelve plano
  `{total, pendiente, pagado, vencido}` (verificar contra backend: la interfaz
  local del repo no coincide con el schema).
- **Comprobantes binarios** (`GET …/comprobante` en transferencias y préstamos):
  el SDK los tipa `Blob`; en iOS descargar como `Data` (`@Streaming` equiv.).
- **`POST /accounting/payment-types` no existe** (solo GET/PUT/DELETE):
  la UI no debe ofrecer crear tipos de pago.
- **`switchTenant` no tiene UI** en el repo aunque el backend lo soporta.
- **Paginación**: listados v1 → `{items, pagination?}` con
  `Pagination {page, limit, total, totalPages}`; el admin hace paginación local.
- **Ventas**: crear `POST /sales/create`; editar solo observaciones/descuento
  (`PATCH /sales/{id}/update`); anular con motivo (`POST /sales/{id}/cancel`).

## 7. Mapa del port a Swift (estado v0.1)

| Concepto RN | Equivalente iOS en este proyecto |
|---|---|
| `expo-secure-store` (refresh) | `TokenStore` (Keychain) |
| `session-manager.ts` + `refresh-coordinator.ts` | `SessionManager` + `APIClient` (single-flight en MainActor) |
| `normalizeBasePath` + `EXPO_PUBLIC_API_BASE_URL` | `APIConfiguration` (UserDefaults, editable en Config) |
| `AppearanceProvider` + tokens | `AppTheme` (`@AppStorage`) + `.preferredColorScheme` |
| `AppButton`, `TextField`, `Screen/Section` | `PrimaryButton`, `FormField`, `LoadingView`, `ErrorStateView`, `EmptyStateView` |
| 5 tabs + `AdminPanel` | `MainTabView` + `AdminRootView` |
| `safelyCall` / `api-error-handler` | `APIError` (mensajes en español neutro) |

## 8. Siguiente iteración

1. Portar modelos del SDK (`sdks/mobile-v1/typescript/src/models`, ~193) a
   `Core/Models/` por módulo, empezando por Productos, Clientes, Ventas.
2. Servicios por módulo (`ProductsService`, `ClientsService`, `SalesService`…)
   sobre `APIClient`, con `PaginatedResponse` donde aplique.
3. Pantallas reales por pestaña (primero Dashboard con `ubicacionId`,
   luego Productos y Ventas), reemplazando los `ModulePlaceholderView`.
4. Rutas legacy: segundo grupo de servicios con `Endpoint.Base.origin`.
5. Descarga y vista de comprobantes binarios.
6. `switchTenant`: UI pendiente (el backend lo soporta, el repo no la tiene).
