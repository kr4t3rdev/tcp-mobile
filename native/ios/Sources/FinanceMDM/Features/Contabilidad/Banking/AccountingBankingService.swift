import Foundation

/// Operaciones de bancos (contabilidad) contra el API mobile v1.
/// Equivale a la parte de `AccountingBankingApi` del cliente de referencia.
@MainActor
final class AccountingBankingService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    // MARK: - Cuentas

    /// `GET /accounting/bank-accounts`
    func listAccounts() async throws -> [BankAccount] {
        let response: BankAccountsResponse = try await client.request(
            Endpoint(path: "/accounting/bank-accounts")
        )
        return response.items
    }

    /// `GET /accounting/bank-accounts/{id}`
    func getAccount(_ id: String) async throws -> BankAccount {
        try await client.request(
            Endpoint(path: "/accounting/bank-accounts/\(id)")
        )
    }

    /// `GET /accounting/bank-accounts/{id}/history`
    func accountHistory(_ id: String) async throws -> BankAccountHistoryResponse {
        try await client.request(
            Endpoint(path: "/accounting/bank-accounts/\(id)/history")
        )
    }

    // MARK: - Transferencias

    /// `GET /accounting/bank-transfers`
    func listTransfers(page: Int = 1, limit: Int = 20) async throws -> BankTransfersResponse {
        try await client.request(
            Endpoint(path: "/accounting/bank-transfers", queryItems: [
                URLQueryItem(name: "page", value: String(page)),
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `GET /accounting/bank-transfers/{id}`
    func getTransfer(_ id: String) async throws -> BankTransfer {
        try await client.request(
            Endpoint(path: "/accounting/bank-transfers/\(id)")
        )
    }

    /// `POST /accounting/bank-transfers` — crear transferencia.
    func createTransfer(_ request: BankTransferCreateRequest) async throws -> BankTransfer {
        try await client.request(
            Endpoint(path: "/accounting/bank-transfers", method: .post, body: request)
        )
    }

    /// `POST /accounting/bank-transfers/validate` — validar antes de crear.
    func validateTransfer(_ request: BankTransferValidationRequest) async throws -> BankTransferValidation {
        try await client.request(
            Endpoint(path: "/accounting/bank-transfers/validate", method: .post, body: request)
        )
    }

    /// `GET /accounting/bank-transfers/{id}/comprobante` — comprobante binario.
    func transferComprobante(_ id: String) async throws -> Data {
        try await client.download(
            Endpoint(path: "/accounting/bank-transfers/\(id)/comprobante")
        )
    }

    // MARK: - Ajustes

    /// `GET /accounting/bank-adjustments` (filtros opcionales).
    func listAdjustments(cuentaId: String? = nil, tipo: TipoAjuste? = nil) async throws -> BankAdjustmentsResponse {
        var queryItems: [URLQueryItem] = []
        if let cuentaId {
            queryItems.append(URLQueryItem(name: "cuentaId", value: cuentaId))
        }
        if let tipo {
            queryItems.append(URLQueryItem(name: "tipo", value: tipo.rawValue))
        }
        return try await client.request(
            Endpoint(path: "/accounting/bank-adjustments", queryItems: queryItems)
        )
    }

    /// `POST /accounting/bank-adjustments` — crear ajuste.
    func createAdjustment(_ request: BankAdjustmentRequest) async throws -> BankAdjustment {
        try await client.request(
            Endpoint(path: "/accounting/bank-adjustments", method: .post, body: request)
        )
    }
}
