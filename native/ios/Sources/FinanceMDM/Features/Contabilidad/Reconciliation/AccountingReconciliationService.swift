import Foundation

/// Operaciones de conciliaciones (contabilidad) contra el API mobile v1.
/// El cliente de referencia usa la superficie de lectura; los POST existen en
/// el contrato y se exponen aquí para integridad, aunque la UI es de lectura.
@MainActor
final class AccountingReconciliationService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /accounting/reconciliation/stats`
    func getStats() async throws -> ReconciliationStats {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/stats")
        )
    }

    // MARK: - Ventas

    /// `GET /accounting/reconciliation/sales` — pendientes por conciliar.
    func listSales(page: Int = 1, limit: Int = 20) async throws -> ReconciliationListResponse {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/sales", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `GET /accounting/reconciliation/sales-history`
    func salesHistory(page: Int = 1, limit: Int = 20) async throws -> ReconciliationListResponse {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/sales-history", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `POST /accounting/reconciliation/sales`
    func reconcileSale(_ request: SaleReconciliationRequest) async throws -> Reconciliation {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/sales", method: .post, body: request)
        )
    }

    // MARK: - Servicios

    /// `GET /accounting/reconciliation/services`
    func listServices(page: Int = 1, limit: Int = 20) async throws -> ReconciliationListResponse {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/services", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `GET /accounting/reconciliation/services-history`
    func servicesHistory(page: Int = 1, limit: Int = 20) async throws -> ReconciliationListResponse {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/services-history", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `POST /accounting/reconciliation/services`
    func reconcileService(_ request: ServiceReconciliationRequest) async throws -> Reconciliation {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/services", method: .post, body: request)
        )
    }

    // MARK: - Gastos

    /// `GET /accounting/reconciliation/expenses`
    func listExpenses(page: Int = 1, limit: Int = 20) async throws -> ReconciliationListResponse {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/expenses", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `GET /accounting/reconciliation/expenses-history`
    func expensesHistory(page: Int = 1, limit: Int = 20) async throws -> ReconciliationListResponse {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/expenses-history", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `POST /accounting/reconciliation/expenses`
    func reconcileExpense(_ request: ExpenseReconciliationRequest) async throws -> Reconciliation {
        try await client.request(
            Endpoint(path: "/accounting/reconciliation/expenses", method: .post, body: request)
        )
    }
}
