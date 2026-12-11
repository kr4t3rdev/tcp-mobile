import Foundation

/// Operaciones de productos contra el API mobile v1.
/// Equivale a `products-api.ts` del cliente de referencia.
@MainActor
final class ProductsService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /products` — catálogo completo (la búsqueda se filtra en cliente,
    /// igual que el referencia).
    func list() async throws -> [Product] {
        let response: ProductsResponse = try await client.request(
            Endpoint(path: "/products")
        )
        return response.items
    }

    /// Página del snapshot inicial del catálogo offline.
    func syncSnapshot(
        limit: Int = 200,
        pageToken: String? = nil
    ) async throws -> ProductSyncSnapshotResponse {
        var queryItems = [URLQueryItem(name: "limit", value: String(limit))]
        if let pageToken {
            queryItems.append(URLQueryItem(name: "pageToken", value: pageToken))
        }
        return try await client.request(
            Endpoint(path: "/products/sync/snapshot", queryItems: queryItems)
        )
    }

    /// Página de eventos posteriores al cursor de snapshot o pull anterior.
    func syncChanges(
        cursor: String,
        limit: Int = 200
    ) async throws -> ProductSyncChangesResponse {
        try await client.request(
            Endpoint(
                path: "/products/sync/changes",
                queryItems: [
                    URLQueryItem(name: "cursor", value: cursor),
                    URLQueryItem(name: "limit", value: String(limit))
                ]
            )
        )
    }

    /// `GET /products/{id}` — detalle de un producto.
    func getById(_ id: String) async throws -> Product {
        try await client.request(
            Endpoint(path: "/products/\(id)")
        )
    }

    /// `GET /products/stock` — existencias por ubicación.
    func stock(
        ubicacionId: String? = nil,
        tipoUbicacion: StockLocationType? = nil,
        includeZero: Bool = false
    ) async throws -> [Product] {
        var queryItems: [URLQueryItem] = [
            URLQueryItem(name: "includeZero", value: includeZero ? "true" : "false")
        ]
        if let ubicacionId {
            queryItems.append(URLQueryItem(name: "ubicacionId", value: ubicacionId))
        }
        if let tipoUbicacion {
            queryItems.append(URLQueryItem(name: "tipoUbicacion", value: tipoUbicacion.rawValue))
        }
        let response: ProductStockResponse = try await client.request(
            Endpoint(path: "/products/stock", queryItems: queryItems)
        )
        return response.items
    }

    /// `GET /products/{id}` con respaldo offline.
    func getCached(_ id: String, scope: OfflineCacheScope?) async throws -> CachedFetchResult<Product> {
        try await CachedFetcher.fetch(
            Endpoint(path: "/products/\(id)"),
            as: Product.self,
            client: client,
            scope: scope
        )
    }

    /// `GET /products/stock` con respaldo offline.
    func stockCached(
        includeZero: Bool = false,
        scope: OfflineCacheScope?
    ) async throws -> CachedFetchResult<[Product]> {
        let result = try await CachedFetcher.fetch(
            Endpoint(
                path: "/products/stock",
                queryItems: [
                    URLQueryItem(name: "includeZero", value: includeZero ? "true" : "false")
                ]
            ),
            as: ProductStockResponse.self,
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
