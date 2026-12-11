import Foundation

/// Operaciones de contratos contra el API mobile v1.
@MainActor
final class ContratosService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/contratos` — listado.
    func list() async throws -> [Contrato] {
        let response: ContratosResponse = try await client.request(
            Endpoint(path: "/contratos")
        )
        return response.items
    }

    /// `GET /mobile/v1/contratos/[id]` — detalle.
    func getById(_ id: String) async throws -> Contrato {
        let response: ContratoDetailResponse = try await client.request(
            Endpoint(path: "/contratos/\(id)")
        )
        return response.contrato
    }
}
