import Foundation

/// Operaciones de facturación contra el API mobile v1.
@MainActor
final class FacturasService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/facturas` — listado con filtros opcionales.
    func list(search: String? = nil, estado: String? = nil) async throws -> [Factura] {
        var queryItems: [URLQueryItem] = []
        if let search, !search.isEmpty {
            queryItems.append(URLQueryItem(name: "search", value: search))
        }
        if let estado, !estado.isEmpty {
            queryItems.append(URLQueryItem(name: "estado", value: estado))
        }
        let response: FacturasResponse = try await client.request(
            Endpoint(path: "/facturas", queryItems: queryItems)
        )
        return response.data
    }

    /// `GET /mobile/v1/facturas/[id]` — detalle.
    func getById(_ id: String) async throws -> Factura {
        let response: FacturaDetailResponse = try await client.request(
            Endpoint(path: "/facturas/\(id)")
        )
        return response.factura
    }
}
