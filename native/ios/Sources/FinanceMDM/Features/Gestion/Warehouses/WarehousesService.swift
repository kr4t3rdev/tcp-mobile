import Foundation

/// Operaciones de almacenes contra el API mobile v1.
/// Equivale a `warehouses-api.ts` del cliente de referencia.
@MainActor
final class WarehousesService {
    private let client: APIClient
    private let cache: any OfflineResponseCaching

    init(
        client: APIClient,
        cache: any OfflineResponseCaching = FileOfflineResponseCache.shared
    ) {
        self.client = client
        self.cache = cache
    }

    /// `GET /warehouses` — listado (la búsqueda se filtra en cliente).
    func list() async throws -> [Almacen] {
        let response: AlmacenListResponse = try await client.request(
            Endpoint(path: "/warehouses")
        )
        return response.items
    }

    /// `GET /warehouses/{id}` — detalle.
    func getById(_ id: String) async throws -> Almacen {
        try await client.request(
            Endpoint(path: "/warehouses/\(id)")
        )
    }

    /// `POST /warehouses/create` — crear almacén.
    func create(_ request: AlmacenCreateRequest) async throws -> Almacen {
        try await client.request(
            Endpoint(path: "/warehouses/create", method: .post, body: request)
        )
    }

    /// `PUT /warehouses/{id}` — editar almacén.
    func update(id: String, _ request: AlmacenUpdateRequest) async throws -> Almacen {
        try await client.request(
            Endpoint(path: "/warehouses/\(id)", method: .put, body: request)
        )
    }

    /// `DELETE /warehouses/{id}` — eliminar almacén.
    @discardableResult
    func delete(id: String) async throws -> AlmacenDeleteResponse {
        try await client.request(
            Endpoint(path: "/warehouses/\(id)", method: .delete)
        )
    }

    /// Listado con respaldo offline.
    func listCached(scope: OfflineCacheScope?) async throws -> CachedFetchResult<[Almacen]> {
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/warehouses"),
            as: AlmacenListResponse.self,
            client: client,
            cache: cache,
            scope: scope
        )
        return CachedFetchResult(
            value: result.value.items,
            fetchedAt: result.fetchedAt,
            isFromCache: result.isFromCache
        )
    }

    /// Detalle con respaldo offline. Si el detalle no se abrió online, se
    /// reconstruye desde la lista cacheada.
    func getCached(_ id: String, scope: OfflineCacheScope?) async throws -> CachedFetchResult<Almacen> {
        let listEndpoint = Endpoint(path: "/warehouses")
        return try await CachedFetcher.fetch(
            Endpoint(path: "/warehouses/\(id)"),
            as: Almacen.self,
            client: client,
            cache: cache,
            scope: scope,
            fallback: { cache, scope in
                guard let cached = try? cache.load(for: listEndpoint, scope: scope) else {
                    return nil
                }
                guard let list = try? JSONDecoder.tcp.decode(
                    AlmacenListResponse.self,
                    from: cached.payload
                ) else {
                    // La lista cacheada está corrupta: se descarta para no
                    // repetir el fallo en cada detalle offline.
                    try? cache.remove(for: listEndpoint, scope: scope)
                    return nil
                }
                guard let match = list.items.first(where: { $0.almacenId == id }) else {
                    return nil
                }
                return (match, cached.fetchedAt)
            }
        )
    }
}
