import Foundation

/// Operaciones de categorías contra el API mobile v1.
@MainActor
final class CategoriasService {
    private let client: APIClient
    private let cache: any OfflineResponseCaching

    init(
        client: APIClient,
        cache: any OfflineResponseCaching = FileOfflineResponseCache.shared
    ) {
        self.client = client
        self.cache = cache
    }

    /// `GET /mobile/v1/categorias` — listado.
    func list() async throws -> [Categoria] {
        let response: CategoriasResponse = try await client.request(
            Endpoint(path: "/categorias")
        )
        return response.items
    }

    /// `GET /mobile/v1/categorias/[id]` — detalle.
    func getById(_ id: String) async throws -> Categoria {
        let response: CategoriaDetailResponse = try await client.request(
            Endpoint(path: "/categorias/\(id)")
        )
        return response.categoria
    }

    /// Listado con respaldo offline cuando el fallo lo permite.
    func listCached(scope: OfflineCacheScope?) async throws -> CachedFetchResult<[Categoria]> {
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/categorias"),
            as: CategoriasResponse.self,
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
    func getCached(_ id: String, scope: OfflineCacheScope?) async throws -> CachedFetchResult<Categoria> {
        let listEndpoint = Endpoint(path: "/categorias")
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/categorias/\(id)"),
            as: CategoriaDetailResponse.self,
            client: client,
            cache: cache,
            scope: scope,
            fallback: { cache, scope in
                guard let cached = try? cache.load(for: listEndpoint, scope: scope) else {
                    return nil
                }
                guard let list = try? JSONDecoder.tcp.decode(
                    CategoriasResponse.self,
                    from: cached.payload
                ) else {
                    // La lista cacheada está corrupta: se descarta para no
                    // repetir el fallo en cada detalle offline.
                    try? cache.remove(for: listEndpoint, scope: scope)
                    return nil
                }
                guard let match = list.items.first(where: { $0.categoryId == id }) else {
                    return nil
                }
                return (CategoriaDetailResponse(categoria: match), cached.fetchedAt)
            }
        )
        return CachedFetchResult(
            value: result.value.categoria,
            fetchedAt: result.fetchedAt,
            isFromCache: result.isFromCache
        )
    }
}
