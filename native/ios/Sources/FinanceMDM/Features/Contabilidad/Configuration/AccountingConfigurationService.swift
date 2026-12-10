import Foundation

/// Configuración contable contra el API mobile v1.
/// Equivale a la parte de `AccountingConfigurationApi` del cliente de referencia.
/// Nota: el contrato no tiene `POST /accounting/payment-types`.
@MainActor
final class AccountingConfigurationService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    // MARK: - Tipos de pago

    /// `GET /accounting/payment-types`
    func listPaymentTypes() async throws -> [PaymentType] {
        let response: PaymentTypesResponse = try await client.request(
            Endpoint(path: "/accounting/payment-types")
        )
        return response.items
    }

    /// `GET /accounting/payment-types/{id}`
    func getPaymentType(_ id: String) async throws -> PaymentType {
        try await client.request(
            Endpoint(path: "/accounting/payment-types/\(id)")
        )
    }

    /// `PUT /accounting/payment-types/{id}`
    func updatePaymentType(id: String, _ request: PaymentTypeUpdateRequest) async throws -> PaymentType {
        try await client.request(
            Endpoint(path: "/accounting/payment-types/\(id)", method: .put, body: request)
        )
    }

    /// `DELETE /accounting/payment-types/{id}`
    @discardableResult
    func deletePaymentType(id: String) async throws -> DeleteResponse {
        try await client.request(
            Endpoint(path: "/accounting/payment-types/\(id)", method: .delete)
        )
    }

    // MARK: - Monedas y tasas

    /// `GET /accounting/exchange/monedas`
    func listCurrencies() async throws -> [Currency] {
        let response: CurrenciesResponse = try await client.request(
            Endpoint(path: "/accounting/exchange/monedas")
        )
        return response.items ?? []
    }

    /// `GET /accounting/exchange/tasas`
    func listExchangeRates() async throws -> [ExchangeRate] {
        let response: ExchangeRatesResponse = try await client.request(
            Endpoint(path: "/accounting/exchange/tasas")
        )
        return response.items ?? []
    }

    // MARK: - Auditoría

    /// `GET /accounting/logs`
    func listLogs(page: Int = 1, limit: Int = 20) async throws -> AuditLogsResponse {
        try await client.request(
            Endpoint(path: "/accounting/logs", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }
}
