import Foundation

/// Operaciones de compras contra el API mobile v1.
@MainActor
final class ComprasService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/compras` — listado con filtros opcionales.
    func list(search: String? = nil, estado: String? = nil) async throws -> [Compra] {
        var queryItems: [URLQueryItem] = []
        if let search, !search.isEmpty {
            queryItems.append(URLQueryItem(name: "search", value: search))
        }
        if let estado, !estado.isEmpty {
            queryItems.append(URLQueryItem(name: "estado", value: estado))
        }
        let response: ComprasResponse = try await client.request(
            Endpoint(path: "/compras", queryItems: queryItems)
        )
        return response.items
    }

    /// `GET /mobile/v1/compras/[id]` — detalle con items.
    func getById(_ id: String) async throws -> Compra {
        let response: CompraDetailResponse = try await client.request(
            Endpoint(path: "/compras/\(id)")
        )
        return response.compra
    }
}
