import Foundation

/// Operaciones de mermas contra el API mobile v1.
@MainActor
final class MermasService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/mermas` — listado.
    func list() async throws -> [Merma] {
        let response: MermasResponse = try await client.request(
            Endpoint(path: "/mermas")
        )
        return response.items
    }

    /// `GET /mobile/v1/mermas/[id]` — detalle.
    func getById(_ id: String) async throws -> Merma {
        let response: MermaDetailResponse = try await client.request(
            Endpoint(path: "/mermas/\(id)")
        )
        return response.merma
    }
}
