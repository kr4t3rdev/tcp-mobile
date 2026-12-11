import Foundation

/// Operaciones de unidades de medida contra el API mobile v1.
@MainActor
final class UnitsService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// GET /units — listado de unidades.
    func list() async throws -> [Unidad] {
        let response: UnidadListResponse = try await client.request(
            Endpoint(path: "/units")
        )
        return response.items
    }

    /// POST /units/create — crear unidad.
    func create(_ request: UnidadCreateRequest) async throws -> Unidad {
        let response: UnidadResponse = try await client.request(
            Endpoint(path: "/units/create", method: .post, body: request)
        )
        return response.unit
    }

    /// PUT /units/{id} — editar unidad.
    func update(id: String, _ request: UnidadUpdateRequest) async throws -> Unidad {
        let response: UnidadResponse = try await client.request(
            Endpoint(path: "/units/\(id)", method: .put, body: request)
        )
        return response.unit
    }

    /// DELETE /units/{id} — eliminar unidad.
    @discardableResult
    func delete(id: String) async throws -> UnidadDeleteResponse {
        try await client.request(
            Endpoint(path: "/units/\(id)", method: .delete)
        )
    }

    /// GET /units/{id} — detalle.
    func getById(_ id: String) async throws -> Unidad {
        let response: UnidadResponse = try await client.request(
            Endpoint(path: "/units/\(id)")
        )
        return response.unit
    }

    /// Listado con respaldo offline.
    func listCached(scope: OfflineCacheScope?) async throws -> CachedFetchResult<[Unidad]> {
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/units"),
            as: UnidadListResponse.self,
            client: client,
            scope: scope
        )
        return CachedFetchResult(
            value: result.value.items,
            fetchedAt: result.fetchedAt,
            isFromCache: result.isFromCache
        )
    }
}
