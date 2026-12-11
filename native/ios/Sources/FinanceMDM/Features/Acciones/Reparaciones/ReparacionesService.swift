import Foundation

/// Operaciones de reparaciones contra el API mobile v1.
@MainActor
final class ReparacionesService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/reparaciones` — listado de órdenes.
    func list(estado: String? = nil) async throws -> [OrdenReparacion] {
        var queryItems: [URLQueryItem] = []
        if let estado, !estado.isEmpty {
            queryItems.append(URLQueryItem(name: "estado", value: estado))
        }
        let response: ReparacionesResponse = try await client.request(
            Endpoint(path: "/reparaciones", queryItems: queryItems)
        )
        return response.items
    }

    /// `GET /mobile/v1/reparaciones/[id]` — detalle.
    func getById(_ id: String) async throws -> OrdenReparacion {
        let response: ReparacionDetailResponse = try await client.request(
            Endpoint(path: "/reparaciones/\(id)")
        )
        return response.orden
    }
}
