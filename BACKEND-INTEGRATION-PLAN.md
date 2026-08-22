# Backend Integration Plan — TCP Mobile

## Current State

### APIs with SDK (✅ ready for real backend)
- `AuthApi` — login, refresh, logout, tenants
- `ClientsApi` — CRUD clients
- `SalesApi` — CRUD sales
- `ProductsApi` — CRUD products
- `ProvidersApi` — CRUD providers
- `WarehousesApi` — CRUD warehouses
- `DashboardApi` — stats
- `AdminApi` — users, memberships, tenants, licenses
- `AccountingBankingApi` — bank accounts, transfers, adjustments
- `AccountingReceivablesAndPayablesApi` — AR/AP
- `AccountingAdvancesApi` — advances
- `AccountingCapitalApi` — capital injection
- `AccountingCashFinancingApi` — loans, debts
- `AccountingReconciliationApi` — reconciliation
- `AccountingConfigurationApi` — accounting config
- `AccountingReportsApi` — reports

### APIs with raw fetch (need migration)
- `company-api.ts` — Mi Empresa
- `users-api.ts` — Usuarios
- `referrals-api.ts` — Referidos
- `licenses-api.ts` — Licencias
- `plans-api.ts` — Planes
- `attendance-api.ts` — Asistencia
- `vacations-api.ts` — Vacaciones
- `payroll-api.ts` — Nómina
- `expense-concepts-api.ts` — Conceptos de gastos
- `mermas-api.ts` — Mermas
- `transfers-api.ts` — Transferencias
- `offers-api.ts` — Ofertas
- `services-api.ts` — Servicios
- `contracts-api.ts` — Contratos
- `production-api.ts` — Producción

---

## TDD Workflow (Strict)

```
RED → GREEN → REFACTOR → COMMIT
```

1. **RED**: Write a failing test that describes the real behavior
2. **GREEN**: Implement the minimum code to make the test pass
3. **REFACTOR**: Clean up while keeping tests green
4. **COMMIT**: `feat(module-name): description`

---

## Phase 1: Test Infrastructure

### 1.1 Create `api-test-harness.ts`
```typescript
// Shared test utilities for API client testing
// - createMockFetch() — intercepts fetch calls
// - createMockTokenProvider() — returns test tokens
// - createMockUnauthorizedHandler() — tracks 401 calls
// - assertRequest() — validates URL, method, headers, body
```

### 1.2 Create `api-test-harness.test.ts`
```typescript
// Test the test harness itself
// - createMockFetch returns a function that records calls
// - assertRequest validates request details
// - Token provider returns configured token
```

### 1.3 Create `api-test-server.ts`
```typescript
// MSW-like mock server for integration tests
// - registerHandler(method, path, handler)
// - mockResponse(status, body)
// - mockError(status, message)
// - resetHandlers()
```

---

## Phase 2: SDK Client Factory

### 2.1 Create `sdk-client-factory.ts`
```typescript
// Factory that creates SDK API instances with proper configuration
// - Takes baseUrl, getToken, onUnauthorized
// - Returns typed SDK API instance
// - Handles basePath normalization
// - Wraps calls with error handling
```

### 2.2 Create `sdk-client-factory.test.ts`
```typescript
// Tests for the factory
// - Creates correct SDK API instance
// - Sets basePath correctly
// - Passes token provider
// - Handles 401 responses
```

---

## Phase 3: Migration — Group by Group

### Group 1: Clients (already has SDK)
1. **RED**: Write `clients-api.integration.test.ts` with real HTTP calls
2. **GREEN**: Verify existing implementation works
3. **REFACTOR**: Clean up if needed
4. **COMMIT**: `feat(clients): real backend integration`

### Group 2: Products
1. **RED**: Write `products-api.test.ts` (unit) + `products-api.integration.test.ts`
2. **GREEN**: Implement `products-api.ts` with SDK
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(products): real backend integration`

### Group 3: Providers
1. **RED**: Write tests
2. **GREEN**: Implement with SDK
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(providers): real backend integration`

### Group 4: Warehouses
1. **RED**: Write tests
2. **GREEN**: Implement with SDK
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(warehouses): real backend integration`

### Group 5: Sales (already has SDK)
1. **RED**: Write integration tests
2. **GREEN**: Verify existing implementation
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(sales): real backend integration`

### Group 6: Dashboard
1. **RED**: Write tests
2. **GREEN**: Implement with SDK
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(dashboard): real backend integration`

### Group 7: Employees (sub-modules)
1. **RED**: Write tests for attendance, vacations, payroll
2. **GREEN**: Implement with SDK or fetch
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(employees): real backend integration`

### Group 8: Expenses
1. **RED**: Write tests
2. **GREEN**: Implement with SDK or fetch
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(expenses): real backend integration`

### Group 9: Accounting — Banking
1. **RED**: Write tests for bank accounts, transfers, adjustments
2. **GREEN**: Implement with SDK
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(accounting-banking): real backend integration`

### Group 10: Accounting — AR/AP
1. **RED**: Write tests
2. **GREEN**: Implement with SDK
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(accounting-ar-ap): real backend integration`

### Group 11: Accounting — Other (advances, capital, loans, reconciliation)
1. **RED**: Write tests
2. **GREEN**: Implement with SDK
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(accounting-other): real backend integration`

### Group 12: Admin (users, licenses, referrals)
1. **RED**: Write tests
2. **GREEN**: Implement with SDK
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(admin): real backend integration`

### Group 13: Config (company, plans)
1. **RED**: Write tests
2. **GREEN**: Implement with SDK or fetch
3. **REFACTOR**: Clean up
4. **COMMIT**: `feat(config): real backend integration`

---

## Phase 4: Error Handling + Retry

### 4.1 Create `api-error-handler.ts`
```typescript
// Centralized error handling
// - classifyError(error) → NetworkError | AuthError | ValidationError | ServerError
// - shouldRetry(error) → boolean
// - getRetryDelay(attempt) → number (exponential backoff)
```

### 4.2 Create `api-retry.ts`
```typescript
// Retry logic with exponential backoff
// - retryRequest(fn, options) → Promise<T>
// - Configurable max attempts, delay, backoff
// - Only retry on network errors and 5xx
```

### 4.3 Create `api-error-handler.test.ts` + `api-retry.test.ts`
```typescript
// Tests for error classification and retry logic
```

---

## Phase 5: Token Refresh Integration

### 5.1 Update `session-manager.ts`
```typescript
// Add automatic token refresh on 401
// - interceptRequest(request) → adds auth header
// - handleResponse(response) → refreshes token on 401
// - queue concurrent requests during refresh
```

### 5.2 Create `session-manager.test.ts`
```typescript
// Tests for token refresh behavior
// - Refreshes token on 401
// - Queues concurrent requests
// - Retries original request after refresh
```

---

## Phase 6: E2E Smoke Tests

### 6.1 Create `e2e/smoke.test.ts`
```typescript
// Smoke tests against staging
// - Login flow
// - Fetch products
// - Create client
// - Fetch dashboard stats
```

---

## Execution Order

| Step | Task | Est. Time |
|------|------|-----------|
| 1 | Create `api-test-harness.ts` + tests | 30 min |
| 2 | Create `sdk-client-factory.ts` + tests | 30 min |
| 3 | Migrate Clients (verify existing) | 15 min |
| 4 | Migrate Products | 30 min |
| 5 | Migrate Providers | 30 min |
| 6 | Migrate Warehouses | 30 min |
| 7 | Migrate Sales (verify existing) | 15 min |
| 8 | Migrate Dashboard | 30 min |
| 9 | Migrate Employees (3 sub-modules) | 45 min |
| 10 | Migrate Expenses | 30 min |
| 11 | Migrate Accounting — Banking | 45 min |
| 12 | Migrate Accounting — AR/AP | 30 min |
| 13 | Migrate Accounting — Other | 45 min |
| 14 | Migrate Admin | 30 min |
| 15 | Migrate Config | 30 min |
| 16 | Error Handler + Retry | 45 min |
| 17 | Token Refresh Integration | 30 min |
| 18 | E2E Smoke Tests | 30 min |

**Total: ~9.5 hours**

---

## Success Criteria

- [ ] All 334+ tests pass
- [ ] All API clients use SDK where available
- [ ] All API clients have unit + integration tests
- [ ] Error handling is centralized
- [ ] Token refresh works on 401
- [ ] Retry logic works for network errors
- [ ] E2E smoke tests pass against staging
