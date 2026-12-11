# Cambio: MVP iOS offline y paridad funcional

**Estado:** diagnóstico FMD-IOS-00 completado; FMD-IOS-01 en ejecución
**Rama:** `feat/offline-ios-products-cache` (worktree aislado)
**Contrato fuente:** `kr4t3rdev/Inventario` @ `af79699b2` (`docs/openapi/mobile-v1.json`)
**Plan de referencia:** `openspec/changes/offline-mobile-sync/plan.md` @ `af79699b2`

## Objetivo

Cerrar la app iOS nativa con paridad funcional de los flujos elegibles, sin copiar
pantallas web ni inventar una API paralela. El catálogo de productos es la única
caché offline aprobada por ahora. Las escrituras de negocio permanecen online.

## Decisiones vigentes (no cambiar por accidente)

1. La sesión solo se restaura si `/auth/me` se valida con red; sin red al arrancar
   no hay sesión offline (plan, decisión 7).
2. La caché de catálogo vive solo dentro de una sesión validada y se borra al
   logout, expiración o cambio de tenant (plan, decisiones 3 y 5).
3. La caché no guarda `costo`; el stock local no es dato oficial y se muestra con
   fecha de última actualización (plan, decisión 4).
4. No hay escrituras offline, outbox ni autorización offline hasta aprobar
   idempotencia, conflictos y política de caducidad (plan, decisión 6).
5. El contrato se extiende en `docs/openapi/mobile-v1.json`; no se crea una API
   paralela.

## Alcance de este cambio

- Inventario reproducible (FMD-IOS-00).
- Aceptación del catálogo offline existente y cierre de huecos demostrables
  (FMD-IOS-01).
- Núcleo local, bootstrap/delta, política offline, motor de reanudación, outbox
  desactivado, centro de sincronización y contrato móvil (FMD-IOS-02..09).
- Cortes verticales por módulo (FMD-IOS-10..18) y verificación/entrega
  (FMD-IOS-19..21).

## Fuera de alcance

- Android.
- Migrar de plataforma o crear una API paralela.
- Despliegues, TestFlight, migraciones a bases compartidas o cambios de
  credenciales sin autorización.
- Escrituras offline de negocio sin aprobación por operación.
