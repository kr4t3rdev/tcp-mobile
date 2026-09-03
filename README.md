# TCP Mobile Reference Client

Cliente de referencia Expo/React Native para la API mobile-first de TCP. Usa el SDK TypeScript generado vendido en `sdks/mobile-v1/typescript` (sin dependencia de la raíz del monorepo) y cubre autenticación completa, sesión segura, dashboard de negocio, ventas, facturación, ofertas y el panel de administración global de la plataforma.

Superficies:

- **Bienvenida** — identidad de marca con SF Symbols, animación de entrada que respeta Reduce Motion y accesos a inicio de sesión y registro.
- **Inicio de sesión** — credenciales con manejo de teclado, foco encadenado, prevención de doble envío y errores localizados del servidor.
- **Registro** — alta real contra `POST /api/mobile/v1/auth/register` (flujo espejo del web: usuario inactivo pendiente de verificación por correo) con estado de éxito que guía al login.
- **Resumen** — dashboard stats, catálogo de productos y existencias por ubicación.
- **Ventas** — listado, creación, edición, detalle y anulación de ventas.
- **Facturación y ofertas** — clientes HTTP con reintento, refresco de token ante 401 y paginación.
- **Panel admin** (admin global sin empresa activa) — resumen de la plataforma, usuarios globales con bloqueo/desbloqueo, empresas, licencias con paginación y aprobación/rechazo de membresías.

## Setup

```bash
cd mobile
pnpm install
pnpm run typecheck
pnpm test
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000 pnpm start
```

El repositorio es autocontenido: el SDK generado vive en `sdks/mobile-v1/typescript` y se importa con rutas relativas desde la raíz del repo. `EXPO_PUBLIC_API_BASE_URL` es obligatorio en tiempo de ejecución; puede ser un origen (`http://localhost:3000`) o una base completa de la API mobile v1. No se incluye URL de producción.

## Comportamiento de sesión segura

- Los tokens de acceso permanecen en memoria y se entregan al SDK mediante un callback inyectable.
- Solo los refresh tokens se persisten con `expo-secure-store`.
- El registro no crea sesión ni persiste credenciales: solo muestra el mensaje del servidor.
- La rotación de refresh y el cambio de tenant escriben el nuevo refresh token antes de reemplazar el token de acceso en memoria.
- El cierre de sesión limpia el estado local aunque falle la revocación remota.
- Los fallos de refresh y las respuestas 401 limpian el estado local sin registrar credenciales ni tokens.
- Las respuestas no autorizadas (401/403) de dashboard, productos, existencias, ventas o panel admin expiran la sesión local y regresan a bienvenida; los cuerpos de respuesta no se registran.
- Los tests usan un fake de almacenamiento en memoria; nunca acceden al almacenamiento del dispositivo.

## Panel admin

El admin global (sesión con `role === 'admin'` y sin `tenantId`) entra directamente al panel con cinco secciones:

- **Resumen** — usuarios por rol, empresas, sesiones activas y métricas de licencias.
- **Usuarios** — listado global con bloqueo/desbloqueo por 24 horas.
- **Empresas** — tenants reales (sin demos) con plan, estado de licencia y conteos.
- **Licencias** — listado con paginación local y tipo (estándar/demo/admin de prueba).
- **Solicitudes** — membresías pendientes con aprobación (rol manager) o rechazo.

## Verificación

```bash
cd mobile
pnpm run typecheck
pnpm test
```

Suite actual: 473 tests (469 en verde, 4 omitidos) con typecheck limpio y CI en verde.

El SDK vendido en `sdks/mobile-v1/typescript` se regenera desde el contrato OpenAPI del backend (`docs/openapi/mobile-v1.json`); este repo no modifica la raíz del monorepo ni requiere que el backend esté presente para compilar o probar.

## Cobertura del contrato

El contrato mobile v1 documenta 110 operaciones con paridad exacta ruta↔spec, incluyendo:

- Auth: login, refresh, logout, tenants, identidad y **registro** (`POST /auth/register`).
- Clientes, proveedores y almacenes: CRUD completo con modelos `Cliente`, `Proveedor` y `Almacen`.
- Administración global: salud del sistema, usuarios (bloqueo/desbloqueo), empresas, licencias y aprobación/rechazo de membresías.

Tras regenerar el SDK desde el backend, la copia vendida en este repo debe sincronizarse y los wrappers de `src/*-api.ts` migrarse a los nuevos nombres generados; la suite completa valida la migración.
