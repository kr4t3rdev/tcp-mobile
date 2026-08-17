# TCP Mobile Reference Client

Cliente de referencia Expo/React Native para la API mobile-first de TCP. Usa el SDK TypeScript generado vendido en `sdks/mobile-v1/typescript` (sin dependencia de la raíz del monorepo) y cubre sesión segura, dashboard de negocio, ventas y el panel de administración global de la plataforma.

Superficies:

- **Resumen** — dashboard stats, catálogo de productos y existencias por ubicación.
- **Ventas** — listado, creación, edición, detalle y anulación de ventas.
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
- La rotación de refresh y el cambio de tenant escriben el nuevo refresh token antes de reemplazar el token de acceso en memoria.
- El cierre de sesión limpia el estado local aunque falle la revocación remota.
- Los fallos de refresh y las respuestas 401 limpian el estado local sin registrar credenciales ni tokens.
- Las respuestas no autorizadas (401/403) de dashboard, productos, existencias, ventas o panel admin expiran la sesión local y regresan a login; los cuerpos de respuesta no se registran.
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

El SDK vendido en `sdks/mobile-v1/typescript` se regenera desde el contrato OpenAPI del backend (`docs/openapi/mobile-v1.json`); este repo no modifica la raíz del monorepo ni requiere que el backend esté presente para compilar o probar.
