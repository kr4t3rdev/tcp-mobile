import Foundation

/// Operaciones de cuentas por cobrar y pagar contra el API mobile v1.
/// Superficie de lectura (igual que el cliente de referencia).
@MainActor
final class AccountingReceivablesPayablesService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /accounting/accounts-receivable`
    func listReceivables(page: Int = 1, limit: Int = 20) async throws -> ReceivablesResponse {
        try await client.request(
            Endpoint(path: "/accounting/accounts-receivable", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `GET /accounting/accounts-receivable/metrics`
    func receivableMetrics() async throws -> ReceivableMetrics {
        try await client.request(
            Endpoint(path: "/accounting/accounts-receivable/metrics")
        )
    }

    /// `GET /accounting/accounts-payable`
    func listPayables(page: Int = 1, limit: Int = 20) async throws -> PayablesResponse {
        try await client.request(
            Endpoint(path: "/accounting/accounts-payable", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }
}
