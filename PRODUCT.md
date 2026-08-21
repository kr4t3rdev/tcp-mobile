# Product

<!-- impeccable:product-schema 1 -->

## Platform

ios

## Users

Usuarios de negocio autenticados que consultan el estado operativo de su empresa y
registran o gestionan ventas desde un dispositivo móvil.

## Product Purpose

TCP Mobile ofrece acceso móvil al inventario y las ventas de una empresa. El usuario
debe poder entender el estado del negocio y completar la gestión de una venta con
claridad y seguridad.

## Positioning

Cliente móvil de referencia para la API mobile-first de TCP, con datos de negocio y
operaciones de venta conectados al contrato generado de la plataforma.

## Operating Context

El usuario inicia sesión, revisa indicadores, catálogo y existencias por ubicación,
y crea, consulta, edita o anula ventas. El administrador global usa una superficie
distinta, que no forma parte de este rediseño.

## Capabilities and Constraints

- La entrega cubre Productos, Proveedores, Clientes, Almacenes, Listado de Precio, Puntos de Venta y Categorias para el usuario de negocio.
- La navegación principal tiene siete pestañas: Productos, Proveedores, Clientes, Almacenes, Listado de Precio, Puntos de Venta y Categorias.
- Productos permite listar, buscar y consultar stock de productos del catálogo (solo lectura).
- Clientes permite listar, buscar, crear, editar y eliminar clientes del tenant.
- Proveedores permite listar, buscar, crear, editar y eliminar proveedores del tenant.
- Almacenes permite listar, buscar, crear, editar y eliminar almacenes del tenant.
- Perfil/Ajustes permitirá seleccionar los temas Claro, Oscuro o Sistema y cerrar sesión.
- La app se implementa con Expo, React Native, TypeScript y las APIs tipadas existentes.
- Se preservan los contratos de API, validaciones, sesión segura y funcionalidades de ventas.
- La interfaz debe usar español neutro internacional.

## Brand Commitments

- La experiencia debe seguir convenciones nativas modernas de iOS.
- La barra de pestañas debe ofrecer transiciones suaves y responder a Reduce Motion.

## Evidence on Hand

- `src/BusinessDashboard.tsx` contiene indicadores, productos y existencias.
- `src/ProductsSurface.tsx` contiene listado, busqueda y metricas de productos.
- `src/ProductoDetailSurface.tsx` contiene detalle de producto con stock por ubicacion.
- `src/BulkStockSurface.tsx` contiene consulta masiva de stock.
- `src/ClientesSurface.tsx` contiene listado, busqueda, metricas y acciones CRUD de clientes.
- `src/ProveedoresSurface.tsx` contiene listado, busqueda, metricas y acciones CRUD de proveedores.
- `src/AlmacenesSurface.tsx` contiene listado, busqueda, metricas y acciones CRUD de almacenes.
- `src/PriceListSurface.tsx` contiene el surface de listado de precios (proximamente).
- `src/PosSurface.tsx` contiene el surface de puntos de venta (proximamente).
- `src/CategoriesSurface.tsx` contiene el surface de categorias (proximamente).
- `src/navigation/definitions.ts` contiene las siete pestañas de navegación.
- No hay guia visual ni activos de marca adicionales confirmados; no se inventaran.

## Product Principles

- Priorizar la lectura rápida del estado operativo antes de la acción.
- Mantener las operaciones de venta explícitas, reversibles cuando corresponda y seguras.
- Seguir las convenciones de navegación, accesibilidad y apariencia de iOS.
- Hacer que claro, oscuro y sistema sean apariencias equivalentes, no variaciones secundarias.

## Accessibility & Inclusion

- Respetar Safe Area, tamaños de toque mínimos de 44 x 44 pt y Dynamic Type.
- Ofrecer una alternativa sin desplazamientos pronunciados cuando Reduce Motion esté activo.
- Mantener etiquetas de accesibilidad y retroalimentación para estados de carga, error y éxito.
