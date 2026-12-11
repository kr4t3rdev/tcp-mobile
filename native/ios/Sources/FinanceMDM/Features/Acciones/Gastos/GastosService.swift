import Foundation

/// Operaciones de gastos contra el API mobile v1.
@MainActor
final class GastosService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/gastos` — listado.
    func list() async throws -> [Gasto] {
        let response: GastosResponse = try await client.request(
            Endpoint(path: "/gastos")
        )
        return response.items
    }

    /// `GET /mobile/v1/gastos/[id]` — detalle.
    func getById(_ id: String) async throws -> Gasto {
        let response: GastoDetailResponse = try await client.request(
            Endpoint(path: "/gastos/\(id)")
        )
        return response.gasto
    }
}
