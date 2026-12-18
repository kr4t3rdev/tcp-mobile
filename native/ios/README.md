# FinanceMDM — App nativa iOS (Swift)

Cliente móvil nativo para iOS de la plataforma FinanceMDM/TCP: acceso al
inventario, las ventas, la contabilidad y la administración desde el iPhone.

Es el port nativo a Swift/SwiftUI del cliente de referencia
[`kr4t3rdev/tcp-mobile`](https://github.com/kr4t3rdev/tcp-mobile)
(Expo + React Native), contra la misma API **mobile v1**
(`{BASE_URL}/api/mobile/v1`). La revisión completa del repo de referencia
está en [`docs/REVISION-tcp-mobile.md`](docs/REVISION-tcp-mobile.md).

## Requisitos

- macOS con **Xcode 16+**
- **iOS 17+** como deployment target
- [XcodeGen](https://github.com/yonaskolb/XcodeGen) (`brew install xcodegen`)
- Un backend TCP corriendo y alcanzable (la URL se configura en la app)

## Puesta en marcha

```bash
cd financemdm-ios
xcodegen generate      # genera FinanceMDM.xcodeproj desde project.yml
open FinanceMDM.xcodeproj
```

En Xcode: elige el scheme **FinanceMDM**, un simulador iPhone y pulsa Run (⌘R).

> El proyecto **no** incluye el `.xcodeproj` en git: `project.yml` es la
> fuente de verdad. Regenera con `xcodegen generate` cuando agregues archivos.

## Configuración del servidor

La app no trae una URL de producción. Al abrirla por primera vez (o desde la
pestaña **Config → Servidor**), escribe la base del backend, por ejemplo:

- Desarrollo local: `http://localhost:3000` (usa el IP de tu Mac en el simulador)
- Producción: `https://api.tudominio.com`

La app llama a `{BASE_URL}/api/mobile/v1/...`.

Para una build interna con el servidor ya configurado, pasa el origen como build
setting (sin `/api/mobile/v1`): `API_BASE_URL=https://financemdm.kr4t3rdev.xyz`.
El valor predeterminado de `project.yml` queda vacío y conserva la opción de
configurar el servidor manualmente.

## Arquitectura

```
Sources/FinanceMDM/
├── App/                # Punto de entrada, RootView (decide Welcome vs Tabs)
├── Core/
│   ├── Networking/     # APIConfiguration, APIClient, APIError, TokenStore (Keychain)
│   ├── Auth/           # SessionManager (ObservableObject), modelos de auth
│   └── Models/         # Modelos Codable del dominio (productos, clientes, …)
├── Features/
│   ├── Auth/           # Welcome, Login, Registro
│   ├── Dashboard/      # Panel: indicadores del negocio
│   ├── Gestion/        # Productos, Clientes, Proveedores, Almacenes, …
│   ├── Acciones/       # Ventas, Facturación, Ofertas, POS
│   ├── Contabilidad/   # Bancos, CxC/CxP, anticipos, capital, reportes
│   ├── Config/         # Tema, servidor, sesión
│   └── Admin/          # Panel del administrador global
└── Shared/             # Tema, formatos, componentes UI reutilizables
```

- **MVVM**: cada pantalla tiene su `ViewModel` (`@Observable`/`ObservableObject`)
  que habla con `APIClient` a través de servicios por módulo.
- **Sesión segura** (igual que el cliente de referencia):
  - El *access token* vive solo en memoria.
  - Solo el *refresh token* se guarda en el **Keychain**.
  - Ante un 401 se intenta **un** refresh (single-flight); si falla, se limpia
    la sesión local y se vuelve a Bienvenida. Los 403 en pantallas protegidas
    hacen lo mismo.
  - El registro no crea sesión: muestra el mensaje del servidor y guía al login.
- **Idioma**: español neutro internacional en toda la UI.
- **Accesibilidad**: Safe Area, objetivos táctiles ≥ 44 pt, Dynamic Type y
  respeto a Reduce Motion.

## Estado (v0.1)

- [x] Estructura del proyecto (XcodeGen) y scheme de tests
- [x] Núcleo de red: `APIClient` con refresh single-flight, reintento y paginación
- [x] Sesión segura con Keychain + `SessionManager`
- [x] Auth completa: Bienvenida, Login, Registro, cambio de tenant, logout
- [x] Shell de 5 pestañas: Panel, Gestión, Acciones, Contabilidad, Config
- [x] **Productos**: modelos del SDK, `ProductsService` (listar, detalle, stock),
      lista con búsqueda en cliente, detalle con precios/margen/inventario/stock
      por ubicación, conectado en el menú de Gestión
- [x] **Clientes**: modelos del SDK, `ClientsService` (CRUD completo),
      lista con búsqueda, detalle, formulario crear/editar, eliminar con
      confirmación, conectado en el menú de Acciones
- [x] **Ventas**: modelos del SDK, `SalesService` (listar, detalle, crear,
      editar descuento/observaciones, anular con motivo), lista, detalle con
      ítems y totales, crear venta con selector de productos y totales en vivo,
      conectado en el menú de Acciones
- [x] **Proveedores**: modelos del SDK, `ProvidersService` (CRUD completo),
      lista con búsqueda, detalle, formulario crear/editar, eliminar con
      confirmación, conectado en el menú de Gestión
- [x] **Almacenes**: modelos del SDK, `WarehousesService` (CRUD completo),
      lista con búsqueda, detalle, formulario crear/editar, eliminar con
      confirmación, conectado en el menú de Gestión
- [x] **Bancos (contabilidad)**: modelos del SDK (`BankAccount`, `BankTransfer`,
      `BankAdjustment`, movimientos con decodificación tolerante), `APIClient.download`
      para binarios, `AccountingBankingService` (cuentas, historial, transferencias
      con validación previa, comprobante, ajustes con filtro por tipo),
      submenú de Bancos con cuentas/detalle+movimientos, transferencias/
      detalle/comprobante/alta y ajustes/lista/alta, conectado en Contabilidad
- [x] **Conciliaciones (contabilidad)**: modelos del SDK, `AccountingReconciliationService`
      (stats, pendientes e historial de ventas/servicios/gastos), resumen con
      métricas y actividad reciente, vistas por módulo con pestañas
      Pendientes/Historial, conectado en Contabilidad (UI de lectura como el referencia)
- [x] **CxC/CxP (contabilidad)**: modelos del SDK, `AccountingReceivablesPayablesService`
      (métricas `{total, pendiente, pagado, vencido}` y listados), submenú con
      vistas de cuentas por cobrar y por pagar, conectado en Contabilidad
- [x] **Préstamos y deudas (contabilidad)**: modelos del SDK, `AccountingCashFinancingService`
      con 14 endpoints, submenú con préstamos/deudas, detalle con comprobante
      y registro de pagos, `PaymentTypePickerSheet` compartido, conectado en Contabilidad
- [x] **Anticipos (contabilidad)**: modelos del SDK, `AccountingAdvancesService` con
      8 endpoints, lista con métricas y filtros, detalle con ejecutar/revertir/
      editar/eliminar, formulario con selectores de cliente/proveedor/cuenta/
      tipo de pago, conectado en Contabilidad
- [x] **Configuración (contabilidad)**: modelos del SDK, `AccountingConfigurationService`
      (tipos de pago GET/PUT/DELETE, monedas, tasas FX, auditoría), submenú con
      tipos de pago (edición y eliminar, sin alta), monedas, tasas y auditoría,
      conectado en Contabilidad
- [x] **Reportes (contabilidad, 7/7)**: modelos del SDK (totales, filas genéricas
      para ítems heterogéneos), `AccountingReportsService` con los 10 endpoints
      (resumen, movimientos con filtros de fecha, transferencias, vencidas,
      análisis por cliente, exchange, impacto cambiario, 3 de anticipos),
      submenú de reportes y vista genérica con totales + filas, conectado en Contabilidad
- [x] **Panel Admin**: modelos del SDK (`AdminHealth`, usuarios, tenants,
      licencias, membresías pendientes), `AdminService` con los 10 endpoints
      (health, usuarios, lock/unlock, tenants, licencias, stats, membresías
      pendientes/aprobar/rechazar), `AdminRootView` con destinos reales:
      Resumen (indicadores + usuarios por rol), Usuarios (búsqueda, detalle,
      bloquear/desbloquear), Empresas (plan, licencia, conteos), Licencias
      (stats + listado con badges demo/activa), Solicitudes (aprobar con
      selector de rol, rechazar con confirmación)
- [x] Verificación real en Xcode (2026-10-07, en el Mac por SSH):
      `xcodegen generate`, compilación y `xcodebuild test` en verde —
      **134/134 tests**. Ajustes necesarios: `Info.plist` real (xcodegen 2.45
      no parsea `info.properties`), `PRODUCT_NAME`/`SWIFT_VERSION`/
      `ENABLE_TESTABILITY`/`BUNDLE_LOADER`/`TEST_HOST` explícitos en
      `project.yml`, `.characters` en vez de `.allCharacters` (SDK iOS 27),
      y helper `requestBodyData` en tests (`httpBody` llega como
      `httpBodyStream`)

## Tests

```bash
xcodegen generate
xcodebuild test -scheme FinanceMDM -destination 'platform=iOS Simulator,name=iPhone 16'
```

El scheme ejecuta `FinanceMDMTests` (unitarios) y `FinanceMDMUITests` (interfaz).
Las primeras pruebas UI cubren la bienvenida, el acceso al formulario de login
y la interacción con texto de accesibilidad XXXL; todavía no cubren el catálogo
ni sus estados offline.

## Licencia

Privado — kr4t3rdev.
