import Foundation

/// Operaciones de ventas contra el API mobile v1.
/// Equivale a `sales-api.ts` del cliente de referencia.
@MainActor
final class SalesService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /sales` — listado.
    func list() async throws -> [Sale] {
        let response: SalesResponse = try await client.request(
            Endpoint(path: "/sales")
        )
        return response.items
    }

    /// `GET /sales/{id}` — detalle con items.
    func getById(_ id: String) async throws -> Sale {
        try await client.request(
            Endpoint(path: "/sales/\(id)")
        )
    }

    /// `POST /sales/create` — crear venta.
    func create(_ request: SaleCreateRequest) async throws -> Sale {
        try await client.request(
            Endpoint(path: "/sales/create", method: .post, body: request)
        )
    }

    /// `PATCH /sales/{id}/update` — editar (solo observaciones y descuento).
    func update(id: String, _ request: SaleUpdateRequest) async throws -> Sale {
        try await client.request(
            Endpoint(path: "/sales/\(id)/update", method: .patch, body: request)
        )
    }

    /// `POST /sales/{id}/cancel` — anular con motivo.
    func cancel(id: String, motivo: String?) async throws -> Sale {
        try await client.request(
            Endpoint(path: "/sales/\(id)/cancel", method: .post, body: SaleCancelRequest(motivo: motivo))
        )
    }
}
