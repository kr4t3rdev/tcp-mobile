# Matriz final de endpoints mobile-first

Base común: `{API_BASE_URL}/api/mobile/v1`.

## Dependencias de consumo

| Código | React Native | Flutter | Swift | Kotlin |
|---|---|---|---|---|
| C1 | Adapter TypeScript + `FetchAPI` + `session-manager` | SDK Dart generado + cliente HTTP | SDK Swift generado + `URLSession` | SDK Kotlin generado + cliente HTTP |
| C2 | `Blob`/`ArrayBuffer` para comprobantes | `Uint8List` | `Data` | `ByteArray` |
| C3 | Bearer en memoria; refresh en Secure Store | Bearer + almacenamiento seguro | Bearer + Keychain | Bearer + Android Keystore |

Todos los SDK generados consumen el mismo contrato OpenAPI y deben enviar
`Authorization: Bearer <accessToken>`. Las respuestas `401/403` deben limpiar la
sesión local y regresar al flujo de autenticación.

## Autenticación y negocio

| Ruta | Método | Estado | Test asociado | Dependencias |
|---|---:|---|---|---|
| `/auth/login` | POST | Implementado | `session-manager.test.ts` | C1, C3 |
| `/auth/refresh` | POST | Implementado | `session-manager.test.ts` | C1, C3 |
| `/auth/logout` | POST | Implementado | `session-manager.test.ts` | C1, C3 |
| `/auth/me` | GET | Implementado | `session-manager.test.ts` | C1, C3 |
| `/auth/tenants` | GET/POST | Implementado | `session-manager.test.ts` | C1, C3 |
| `/dashboard/stats` | GET | Implementado | `business-api.test.ts` | C1, C3 |
| `/products` | GET | Implementado | `business-api.test.ts` | C1, C3 |
| `/products/stock` | GET | Implementado | `business-api.test.ts` | C1, C3 |
| `/sales` | GET | Implementado | `sales-api.test.ts` | C1, C3 |
| `/sales/{id}` | GET | Implementado | `sales-api.test.ts` | C1, C3 |
| `/sales/create` | POST | Implementado | `sales-api.test.ts` | C1, C3 |
| `/sales/{id}/update` | PATCH | Implementado | `sales-api.test.ts` | C1, C3 |
| `/sales/{id}/cancel` | POST | Implementado | `sales-api.test.ts` | C1, C3 |

## Contabilidad operativa

| Ruta | Método | Estado | Test asociado | Dependencias |
|---|---:|---|---|---|
| `/accounting/bank-accounts` | GET | Implementado | `accounting-api.test.ts` | C1, C3 |
| `/accounting/bank-accounts/{id}` | GET | Implementado | `accounting-api.test.ts` | C1, C3 |
| `/accounting/bank-accounts/{id}/history` | GET | Implementado | `accounting-api.test.ts` | C1, C3 |
| `/accounting/bank-transfers` | GET/POST | Implementado | `accounting-api.test.ts` | C1, C3 |
| `/accounting/bank-transfers/{id}` | GET | Implementado | `accounting-api.test.ts` | C1, C3 |
| `/accounting/bank-transfers/validate` | POST | Implementado | `accounting-api.test.ts` | C1, C3 |
| `/accounting/bank-transfers/{id}/comprobante` | GET | Implementado | `accounting-api.test.ts` | C1, C2, C3 |
| `/accounting/bank-adjustments` | GET/POST | Implementado | `accounting-api.test.ts` | C1, C3 |
| `/accounting/capital-injections` | GET/POST | Implementado | `capital-api.test.ts` | C1, C3 |
| `/accounting/capital-injections/{id}/payments` | POST | Implementado | `capital-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/sales` | GET/POST | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/sales/history` | GET | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/sales-history` | GET | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/services` | GET/POST | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/services/history` | GET | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/services-history` | GET | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/expenses` | GET/POST | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/expenses/history` | GET | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/expenses-history` | GET | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/reconciliation/stats` | GET | Implementado | `reconciliation-api.test.ts` | C1, C3 |
| `/accounting/accounts-payable` | GET | Implementado | `receivables-payables-api.test.ts` | C1, C3 |
| `/accounting/accounts-receivable` | GET | Implementado | `receivables-payables-api.test.ts` | C1, C3 |
| `/accounting/accounts-receivable/metrics` | GET | Implementado | `receivables-payables-api.test.ts` | C1, C3 |
| `/accounting/cash-debts` | GET/POST | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/cash-debts/{id}` | GET/PUT | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/cash-debts/{id}/payments` | POST | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/cash-debts/stats` | GET | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/cash-loans` | GET/POST | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/cash-loans/{id}` | GET/PUT | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/cash-loans/{id}/payments` | POST | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/cash-loans/{id}/history` | GET | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/cash-loans/{id}/comprobante` | GET | Implementado | `cash-financing-api.test.ts` | C1, C2, C3 |
| `/accounting/cash-loans/stats` | GET | Implementado | `cash-financing-api.test.ts` | C1, C3 |
| `/accounting/advances` | GET/POST | Implementado | `accounting-advances-api.test.ts` | C1, C3 |
| `/accounting/advances/available` | GET | Implementado | `accounting-advances-api.test.ts` | C1, C3 |
| `/accounting/advances/{id}` | GET/PUT/DELETE | Implementado | `accounting-advances-api.test.ts` | C1, C3 |
| `/accounting/advances/{id}/ejecutar` | POST | Implementado | `accounting-advances-api.test.ts` | C1, C3 |
| `/accounting/advances/{id}/revertir` | POST | Implementado | `accounting-advances-api.test.ts` | C1, C3 |
| `/accounting/payment-types` | GET | Implementado | `payment-types-api.test.ts` | C1, C3 |
| `/accounting/payment-types/available-accounts` | GET | Implementado | `payment-types-api.test.ts` | C1, C3 |
| `/accounting/payment-types/{id}` | GET/PUT/DELETE | Implementado | `payment-types-api.test.ts` | C1, C3 |
| `/accounting/exchange/monedas` | GET | Implementado | `exchange-api.test.ts` | C1, C3 |
| `/accounting/exchange/tasas` | GET | Implementado | `exchange-api.test.ts` | C1, C3 |
| `/accounting/logs` | GET | Implementado | `accounting-logs-api.test.ts` | C1, C3 |

## Panel administrativo global

| Ruta | Método | Estado | Test asociado | Dependencias |
|---|---:|---|---|---|
| `/admin/health` | GET | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/users` | GET | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/users/lock` | POST | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/users/unlock` | POST | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/tenants` | GET | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/licenses` | GET | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/licenses/stats` | GET | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/memberships/pending` | GET | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/memberships/approve` | POST | Implementado | `admin-api.test.ts` | C1, C3 |
| `/admin/memberships/reject` | POST | Implementado | `admin-api.test.ts` | C1, C3 |

## Fuera de esta iteración

- Reportes contables generales, balance y resultados.
- Reportes de anticipos, porque el SDK TypeScript actual no los expone.
- Reportes `exchange` y `exchange-impact`.
- Cualquier endpoint sin adapter TypeScript probado en `mobile/src`.

## Regla de actualización

Una fila puede pasar a **Implementado** únicamente cuando existe la ruta real en
el backend, el método correspondiente en el SDK generado y un test del adapter
que verifique contrato, URL y manejo de `401/403` cuando aplique.
