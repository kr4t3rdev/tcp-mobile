import Foundation

/// Operaciones de listas de precios contra el API mobile v1.
@MainActor
final class ListasPreciosService {
    private let client: APIClient
    private let cache: any OfflineResponseCaching

    init(
        client: APIClient,
        cache: any OfflineResponseCaching = FileOfflineResponseCache.shared
    ) {
        self.client = client
        self.cache = cache
    }

    /// `GET /mobile/v1/listas-precios` — listado.
    func list() async throws -> [ListaPrecio] {
        let response: ListasPreciosResponse = try await client.request(
            Endpoint(path: "/listas-precios")
        )
        return response.items
    }

    /// `GET /mobile/v1/listas-precios/[id]` — detalle con precios.
    func getById(_ id: String) async throws -> ListaPrecio {
        let response: ListaPrecioDetailResponse = try await client.request(
            Endpoint(path: "/listas-precios/\(id)")
        )
        return response.listaPrecio
    }

    /// Listado con respaldo offline.
    func listCached(scope: OfflineCacheScope?) async throws -> CachedFetchResult<[ListaPrecio]> {
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/listas-precios"),
            as: ListasPreciosResponse.self,
            client: client,
            scope: scope
        )
        return CachedFetchResult(
            value: result.value.items,
            fetchedAt: result.fetchedAt,
            isFromCache: result.isFromCache
        )
    }

    /// Detalle con respaldo offline. Si el detalle no se abrió online, se
    /// reconstruye desde la lista cacheada (sin precios, que son exclusivos
    /// del detalle, pero con nombre, descripción y marca de predeterminada).
    func getCached(_ id: String, scope: OfflineCacheScope?) async throws -> CachedFetchResult<ListaPrecio> {
        let listEndpoint = Endpoint(path: "/listas-precios")
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/listas-precios/\(id)"),
            as: ListaPrecioDetailResponse.self,
            client: client,
            cache: cache,
            scope: scope,
            fallback: { cache, scope in
                guard let cached = try? cache.load(for: listEndpoint, scope: scope) else {
                    return nil
                }
                guard let list = try? JSONDecoder.tcp.decode(
                    ListasPreciosResponse.self,
                    from: cached.payload
                ) else {
                    // La lista cacheada está corrupta: se descarta para no
                    // repetir el fallo en cada detalle offline.
                    try? cache.remove(for: listEndpoint, scope: scope)
                    return nil
                }
                guard let match = list.items.first(where: { $0.listaId == id }) else {
                    return nil
                }
                return (ListaPrecioDetailResponse(listaPrecio: match), cached.fetchedAt)
            }
        )
        return CachedFetchResult(
            value: result.value.listaPrecio,
            fetchedAt: result.fetchedAt,
            isFromCache: result.isFromCache
        )
    }
}
