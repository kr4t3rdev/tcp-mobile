# Clientes nativos de FinanceMDM

- `native/ios/`: cliente nativo Swift, importado desde `feat/offline-ios-products-cache` @ `6ec135736e649097ebb5b1f40f1382daffc8998c`. Incluye fuentes, XCTest, configuración XcodeGen, documentación y el cambio OpenSpec del piloto. El historial de desarrollo original permanece en el repositorio Swift local. No se importan artefactos de Graphify ni salidas de Xcode.
- El cliente de referencia Expo/React Native permanece en la raíz. Su SDK TypeScript generado está en `sdks/mobile-v1/typescript/`.
- Android nativo es un cliente separado. Esta importación no incluye un cliente Android ni un SDK Kotlin nuevo; reservar `native/android/` para una revisión posterior.

## Contrato compartido

La fuente de verdad es `docs/openapi/mobile-v1.json` del backend de FinanceMDM, no los modelos internos de Expo ni los de Swift. Antes de actualizar el SDK o incorporar otro cliente, fijar la revisión del contrato y validar por plataforma las rutas, modelos, errores, permisos y flujos de autenticación. La importación de Swift no cambia el SDK TypeScript ni el contrato del servidor.

## Continuar iOS

Desde `native/ios/`, generar y abrir el proyecto con XcodeGen según el README del cliente. Leer `openspec/changes/offline-ios-mvp/execution-plan.md`. Primer lote: baseline, renovación de sesión y reintento del detalle. La reapertura offline de 24 h y las escrituras offline siguen fuera de ese lote.
