import Foundation

/// Operaciones de préstamos y deudas cash contra el API mobile v1.
/// Equivale a `cash-financing-api.ts` del cliente de referencia.
@MainActor
final class AccountingCashFinancingService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    // MARK: - Deudas

    /// `GET /accounting/cash-debts`
    func listDebts(page: Int = 1, limit: Int = 20) async throws -> CashDebtsResponse {
        try await client.request(
            Endpoint(path: "/accounting/cash-debts", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `GET /accounting/cash-debts/{id}`
    func getDebt(_ id: String) async throws -> CashDebt {
        try await client.request(
            Endpoint(path: "/accounting/cash-debts/\(id)")
        )
    }

    /// `GET /accounting/cash-debts/stats`
    func debtsStats() async throws -> CashFinancingStats {
        try await client.request(
            Endpoint(path: "/accounting/cash-debts/stats")
        )
    }

    /// `POST /accounting/cash-debts`
    func createDebt(_ request: CashDebtCreateRequest) async throws -> CashDebt {
        try await client.request(
            Endpoint(path: "/accounting/cash-debts", method: .post, body: request)
        )
    }

    /// `POST /accounting/cash-debts/{id}/payments`
    func registerDebtPayment(id: String, _ request: CashPaymentRequest) async throws -> CashDebt {
        try await client.request(
            Endpoint(path: "/accounting/cash-debts/\(id)/payments", method: .post, body: request)
        )
    }

    /// `PUT /accounting/cash-debts/{id}`
    func updateDebt(id: String, _ request: CashOperationUpdateRequest) async throws -> CashDebt {
        try await client.request(
            Endpoint(path: "/accounting/cash-debts/\(id)", method: .put, body: request)
        )
    }

    // MARK: - Préstamos

    /// `GET /accounting/cash-loans`
    func listLoans(page: Int = 1, limit: Int = 20) async throws -> CashLoansResponse {
        try await client.request(
            Endpoint(path: "/accounting/cash-loans", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `GET /accounting/cash-loans/{id}`
    func getLoan(_ id: String) async throws -> CashLoan {
        try await client.request(
            Endpoint(path: "/accounting/cash-loans/\(id)")
        )
    }

    /// `GET /accounting/cash-loans/stats`
    func loansStats() async throws -> CashFinancingStats {
        try await client.request(
            Endpoint(path: "/accounting/cash-loans/stats")
        )
    }

    /// `GET /accounting/cash-loans/{id}/history`
    func loanHistory(_ id: String) async throws -> CashLoan {
        try await client.request(
            Endpoint(path: "/accounting/cash-loans/\(id)/history")
        )
    }

    /// `GET /accounting/cash-loans/{id}/comprobante` — comprobante binario.
    func loanComprobante(_ id: String) async throws -> Data {
        try await client.download(
            Endpoint(path: "/accounting/cash-loans/\(id)/comprobante")
        )
    }

    /// `POST /accounting/cash-loans`
    func createLoan(_ request: CashLoanCreateRequest) async throws -> CashLoan {
        try await client.request(
            Endpoint(path: "/accounting/cash-loans", method: .post, body: request)
        )
    }

    /// `POST /accounting/cash-loans/{id}/payments`
    func registerLoanPayment(id: String, _ request: CashPaymentRequest) async throws -> CashLoan {
        try await client.request(
            Endpoint(path: "/accounting/cash-loans/\(id)/payments", method: .post, body: request)
        )
    }

    /// `PUT /accounting/cash-loans/{id}`
    func updateLoan(id: String, _ request: CashOperationUpdateRequest) async throws -> CashLoan {
        try await client.request(
            Endpoint(path: "/accounting/cash-loans/\(id)", method: .put, body: request)
        )
    }
}

/// Tipos de pago (`GET /accounting/payment-types`).
/// La sección Configuración amplía esta superficie (PUT/DELETE).
@MainActor
final class PaymentTypesService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    func list() async throws -> [PaymentType] {
        let response: PaymentTypesResponse = try await client.request(
            Endpoint(path: "/accounting/payment-types")
        )
        return response.items
    }
}
