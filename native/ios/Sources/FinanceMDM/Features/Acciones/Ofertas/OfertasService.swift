import Foundation

/// Operaciones de ofertas contra el API mobile v1.
@MainActor
final class OfertasService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/ofertas` — listado.
    func list() async throws -> [Oferta] {
        let response: OfertasResponse = try await client.request(
            Endpoint(path: "/ofertas")
        )
        return response.items
    }

    /// `GET /mobile/v1/ofertas/[id]` — detalle.
    func getById(_ id: String) async throws -> Oferta {
        let response: OfertaDetailResponse = try await client.request(
            Endpoint(path: "/ofertas/\(id)")
        )
        return response.oferta
    }
}
