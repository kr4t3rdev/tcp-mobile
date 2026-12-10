import Foundation

/// Operaciones de servicios contra el API mobile v1.
@MainActor
final class ServiciosService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/servicios` — listado.
    func list() async throws -> [Servicio] {
        let response: ServiciosResponse = try await client.request(
            Endpoint(path: "/servicios")
        )
        return response.items
    }

    /// `GET /mobile/v1/servicios/[id]` — detalle.
    func getById(_ id: String) async throws -> Servicio {
        let response: ServicioDetailResponse = try await client.request(
            Endpoint(path: "/servicios/\(id)")
        )
        return response.servicio
    }
}
