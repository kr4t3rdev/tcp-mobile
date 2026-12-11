import Foundation

/// Operaciones de producción contra el API mobile v1.
@MainActor
final class ProduccionService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/produccion` — listado de órdenes.
    func list(estado: String? = nil) async throws -> [OrdenProduccion] {
        var queryItems: [URLQueryItem] = []
        if let estado, !estado.isEmpty {
            queryItems.append(URLQueryItem(name: "estado", value: estado))
        }
        let response: ProduccionResponse = try await client.request(
            Endpoint(path: "/produccion", queryItems: queryItems)
        )
        return response.items
    }

    /// `GET /mobile/v1/produccion/[id]` — detalle.
    func getById(_ id: String) async throws -> OrdenProduccion {
        let response: ProduccionDetailResponse = try await client.request(
            Endpoint(path: "/produccion/\(id)")
        )
        return response.orden
    }
}
