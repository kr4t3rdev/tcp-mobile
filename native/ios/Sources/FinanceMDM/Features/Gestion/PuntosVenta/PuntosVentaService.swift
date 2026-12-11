import Foundation

/// Operaciones de puntos de venta contra el API mobile v1.
@MainActor
final class PuntosVentaService {
    private let client: APIClient
    private let cache: any OfflineResponseCaching

    init(
        client: APIClient,
        cache: any OfflineResponseCaching = FileOfflineResponseCache.shared
    ) {
        self.client = client
        self.cache = cache
    }

    /// `GET /mobile/v1/puntos-venta` — listado.
    func list() async throws -> [PuntoVenta] {
        let response: PuntosVentaResponse = try await client.request(
            Endpoint(path: "/puntos-venta")
        )
        return response.items
    }

    /// `GET /mobile/v1/puntos-venta/[id]` — detalle.
    func getById(_ id: String) async throws -> PuntoVenta {
        let response: PuntoVentaDetailResponse = try await client.request(
            Endpoint(path: "/puntos-venta/\(id)")
        )
        return response.puntoVenta
    }

    /// Listado con respaldo offline.
    func listCached(scope: OfflineCacheScope?) async throws -> CachedFetchResult<[PuntoVenta]> {
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/puntos-venta"),
            as: PuntosVentaResponse.self,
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
    /// reconstruye desde la lista cacheada.
    func getCached(_ id: String, scope: OfflineCacheScope?) async throws -> CachedFetchResult<PuntoVenta> {
        let listEndpoint = Endpoint(path: "/puntos-venta")
        let result = try await CachedFetcher.fetch(
            Endpoint(path: "/puntos-venta/\(id)"),
            as: PuntoVentaDetailResponse.self,
            client: client,
            cache: cache,
            scope: scope,
            fallback: { cache, scope in
                guard let cached = try? cache.load(for: listEndpoint, scope: scope) else {
                    return nil
                }
                guard let list = try? JSONDecoder.tcp.decode(
                    PuntosVentaResponse.self,
                    from: cached.payload
                ) else {
                    // La lista cacheada está corrupta: se descarta para no
                    // repetir el fallo en cada detalle offline.
                    try? cache.remove(for: listEndpoint, scope: scope)
                    return nil
                }
                guard let match = list.items.first(where: { $0.pvId == id }) else {
                    return nil
                }
                return (PuntoVentaDetailResponse(puntoVenta: match), cached.fetchedAt)
            }
        )
        return CachedFetchResult(
            value: result.value.puntoVenta,
            fetchedAt: result.fetchedAt,
            isFromCache: result.isFromCache
        )
    }
}
