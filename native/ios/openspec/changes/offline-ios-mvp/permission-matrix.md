# Autorización mobile v1 — FMD-IOS-00

Fuente: `src/lib/auth/route-permissions.ts` @ `af79699b2`.
La autorización **no** se declara ruta por ruta: `auth-middleware` aplica
`MOBILE_GROUP_KEYS_MAP` (primer segmento) y, para escrituras, `MOBILE_WRITE_ROUTE_RULES`
prioriza la clave más específica. `MOBILE_EXEMPT_ROUTE_RULES` exime auth, plans,
admin y memberships (estas últimas usan `config.usuarios.gestionar`).

## Grupos y permiso base

| Grupo (v1) | Permiso base | Escrituras con clave propia |
| --- | --- | --- |
| `products` | `inventario.productos.consultar` | — (sync también es lectura) |
| `categories` / `categorias` | `inventario.categorias.gestionar` | POST/PUT/DELETE |
| `units` / `unidades` | `inventario.unidades.gestionar` | POST/PUT/DELETE |
| `warehouses` / `almacenes` | `inventario.almacenes.gestionar` | POST/PUT/DELETE |
| `transfers` / `transferencias` | `inventario.transferencias.gestionar` | POST; DELETE = `inventario.transferencias.aprobar` |
| `mermas` | `inventario.mermas.registrar` | POST; DELETE = `inventario.mermas.eliminar` |
| `listas-precios` | `inventario.listas-precios.gestionar` | — |
| `sales` | `ventas.venta.registrar` | create = registrar; update = `ventas.venta.editar`; cancel = `ventas.venta.anular` |
| `invoicing` / `facturas` | `ventas.facturas.consultar` | — |
| `offers` / `ofertas` | `ventas.ofertas.gestionar` | — |
| `contracts` / `contratos` | `ventas.contratos.gestionar` | DELETE |
| `purchases` / `compras` | `compras.compras.gestionar` | POST/DELETE |
| `providers` / `proveedores` | `compras.proveedores.gestionar` | POST/PUT/DELETE |
| `services` / `servicios` | `operaciones.servicios.acceder` | POST = `operaciones.servicios.crear`; DELETE = `operaciones.servicios.eliminar` |
| `clients` / `clientes` | `operaciones.clientes.gestionar` | POST/PUT/DELETE |
| `referrals` | `operaciones.referidos.gestionar` | POST |
| `pos` / `puntos-venta` | `operaciones.pos.gestionar` | POST turnos |
| `expenses` / `gastos` / `expense-concepts` | `financiero.gastos.acceder` | POST; DELETE gasto = `financiero.gastos.aprobar` |
| `dashboard` | `financiero.stats.ver` | — |
| `accounting` | `financiero.contabilidad.acceder` | ver tabla contable |
| `empleados` | `rrhh.empleados.consultar` | — |
| `produccion` | `produccion.vales.gestionar` | — |
| `reparaciones` | `produccion.reparaciones.gestionar` | — |
| `auth`, `plans` | exento | — |
| `admin` | exento en el mapa; exige `role === "admin"` en `_shared.ts` | — |
| `admin/memberships` | `config.usuarios.gestionar` | approve/reject |

## Escrituras contables

| Método y ruta | Clave |
| --- | --- |
| `POST accounting/payment-types` | `financiero.tipos-pago.crear` |
| `PUT accounting/payment-types/{id}` | `financiero.tipos-pago.editar` |
| `DELETE accounting/payment-types/{id}` | `financiero.tipos-pago.eliminar` |
| `POST/PUT/DELETE accounting/advances*`, `ejecutar`, `revertir` | `financiero.avances.gestionar` |
| `POST accounting/capital-injections*` | `financiero.capital-inyecciones.gestionar` |
| `POST/PUT accounting/cash-debts*`, `payments` | `financiero.deudas-efectivo.gestionar` |
| `POST/PUT accounting/cash-loans*`, `payments` | `financiero.prestamos-efectivo.gestionar` |
| `POST accounting/bank-adjustments` | `financiero.bancos.gestionar` |
| `POST accounting/bank-transfers`, `validate` | `financiero.bancos.gestionar` |
| `POST accounting/reconciliation/{expenses,sales,services}` | `financiero.conciliaciones.gestionar` |

## Consecuencias para iOS

1. Un **403 no significa sesión inválida**. `APIClient` actualmente llama
   `expireSession()` ante cualquier 403 autenticado y lanza `.validation`
   (que pierde el código). Esto cierra la sesión cuando falta un permiso o el
   plan no incluye el módulo. Debe corregirse antes de FMD-IOS-18.
2. La UI no conoce permisos ni plan: muestra todo y el backend rechaza. La
   matriz de visibilidad es FMD-IOS-18.
3. `RequireFeature` en ruta solo aparece para `contabilidad`,
   `inyeccion-capital`, `servicios`, `prestamos-cash`, `deudas-cash` y
   `facturas-vencidas`; el resto depende de roles/permission keys.
4. Las rutas de escritura legacy (`/api/mobile/*`) comparten el mismo gate; por
   eso existen aunque no estén en `mobile-v1.json`.
