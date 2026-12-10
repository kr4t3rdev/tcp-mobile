import Foundation

/// Operaciones de clientes contra el API mobile v1.
/// Equivale a `clients-api.ts` del cliente de referencia.
@MainActor
final class ClientsService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /clients` — listado (la búsqueda se filtra en cliente).
    func list() async throws -> [Cliente] {
        let response: ClienteListResponse = try await client.request(
            Endpoint(path: "/clients")
        )
        return response.items
    }

    /// `GET /clients/{id}` — detalle.
    func getById(_ id: String) async throws -> Cliente {
        try await client.request(
            Endpoint(path: "/clients/\(id)")
        )
    }

    /// `POST /clients/create` — crear cliente.
    func create(_ request: ClienteCreateRequest) async throws -> Cliente {
        try await client.request(
            Endpoint(path: "/clients/create", method: .post, body: request)
        )
    }

    /// `PUT /clients/{id}` — editar cliente.
    func update(id: String, _ request: ClienteUpdateRequest) async throws -> Cliente {
        try await client.request(
            Endpoint(path: "/clients/\(id)", method: .put, body: request)
        )
    }

    /// `DELETE /clients/{id}` — eliminar cliente.
    @discardableResult
    func delete(id: String) async throws -> ClienteDeleteResponse {
        try await client.request(
            Endpoint(path: "/clients/\(id)", method: .delete)
        )
    }
}
