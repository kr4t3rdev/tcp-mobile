import Foundation

/// Operaciones de anticipos contra el API mobile v1.
/// Equivale a `advances-api.ts` del cliente de referencia.
@MainActor
final class AccountingAdvancesService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /accounting/advances`
    func list() async throws -> [Advance] {
        let response: AdvancesResponse = try await client.request(
            Endpoint(path: "/accounting/advances")
        )
        return response.anticipos
    }

    /// `GET /accounting/advances/available` — anticipos con saldo disponible.
    func listAvailable() async throws -> [Advance] {
        let response: AdvancesResponse = try await client.request(
            Endpoint(path: "/accounting/advances/available")
        )
        return response.anticipos
    }

    /// `GET /accounting/advances/{id}`
    func getById(_ id: String) async throws -> Advance {
        try await client.request(
            Endpoint(path: "/accounting/advances/\(id)")
        )
    }

    /// `POST /accounting/advances` — crear anticipo.
    func create(_ request: AdvanceCreateRequest) async throws -> Advance {
        try await client.request(
            Endpoint(path: "/accounting/advances", method: .post, body: request)
        )
    }

    /// `PUT /accounting/advances/{id}` — editar anticipo.
    func update(id: String, _ request: AdvanceUpdateRequest) async throws -> Advance {
        try await client.request(
            Endpoint(path: "/accounting/advances/\(id)", method: .put, body: request)
        )
    }

    /// `DELETE /accounting/advances/{id}` — eliminar anticipo.
    func delete(id: String) async throws {
        let _: DeleteResponse = try await client.request(
            Endpoint(path: "/accounting/advances/\(id)", method: .delete)
        )
    }

    /// `POST /accounting/advances/{id}/ejecutar` — aplicar el anticipo a un documento.
    func execute(id: String, _ request: AdvanceExecuteRequest) async throws -> AdvanceWorkflowResult {
        try await client.request(
            Endpoint(path: "/accounting/advances/\(id)/ejecutar", method: .post, body: request)
        )
    }

    /// `POST /accounting/advances/{id}/revertir` — revertir una ejecución.
    func revert(id: String, _ request: AdvanceRevertRequest) async throws -> AdvanceWorkflowResult {
        try await client.request(
            Endpoint(path: "/accounting/advances/\(id)/revertir", method: .post, body: request)
        )
    }
}

/// Respuesta genérica de borrado (`{message}`).
struct DeleteResponse: Decodable {
    let message: String?
}
