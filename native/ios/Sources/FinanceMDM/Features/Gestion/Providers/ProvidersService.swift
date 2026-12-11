import Foundation

/// Operaciones de proveedores contra el API mobile v1.
/// Equivale a `providers-api.ts` del cliente de referencia.
@MainActor
final class ProvidersService {
    private let client: APIClient
    private let cache: any OfflineResponseCaching

    init(
        client: APIClient,
        cache: any OfflineResponseCaching = FileOfflineResponseCache.shared
    ) {
        self.client = client
        self.cache = cache
    }

    /// `GET /providers` — listado (la búsqueda se filtra en cliente).
    func list() async throws -> [Proveedor] {
        let response: ProveedorListResponse = try await client.request(
            Endpoint(path: "/providers")
        )
        return response.items
    }

    /// `GET /providers/{id}` — detalle.
    func getById(_ id: String) async throws -> Proveedor {
        try await client.request(
            Endpoint(path: "/providers/\(id)")
        )
    }

    /// `POST /providers/create` — crear proveedor.
    func create(_ request: ProveedorCreateRequest) async throws -> Proveedor {
        try await client.request(
            Endpoint(path: "/providers/create", method: .post, body: request)
        )
    }

    /// `PUT /providers/{id}` — editar proveedor.
    func update(id: String, _ request: ProveedorUpdateRequest) async throws -> Proveedor {
        try await client.request(
            Endpoint(path: "/providers/\(id)", method: .put, body: request)
        )
    }

    /// `DELETE /providers/{id}` — eliminar proveedor.
    @discardableResult
    func delete(id: String) async throws -> ProveedorDeleteResponse {
        try await client.request(
            Endpoint(path: "/providers/\(id)", method: .delete)
        )
    }

    /// Listado con respaldo offline.
    func listCached(scope: OfflineCacheScope?) async throws -> CachedFetchResult<[Proveedor]> {
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/providers"),
            as: ProveedorListResponse.self,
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
    func getCached(_ id: String, scope: OfflineCacheScope?) async throws -> CachedFetchResult<Proveedor> {
        let listEndpoint = Endpoint(path: "/providers")
        return try await CachedFetcher.fetch(
            Endpoint(path: "/providers/\(id)"),
            as: Proveedor.self,
            client: client,
            cache: cache,
            scope: scope,
            fallback: { cache, scope in
                guard let cached = try? cache.load(for: listEndpoint, scope: scope) else {
                    return nil
                }
                guard let list = try? JSONDecoder.tcp.decode(
                    ProveedorListResponse.self,
                    from: cached.payload
                ) else {
                    // La lista cacheada está corrupta: se descarta para no
                    // repetir el fallo en cada detalle offline.
                    try? cache.remove(for: listEndpoint, scope: scope)
                    return nil
                }
                guard let match = list.items.first(where: { $0.vendorId == id }) else {
                    return nil
                }
                return (match, cached.fetchedAt)
            }
        )
    }
}
