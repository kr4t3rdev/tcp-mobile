import Foundation

/// Resultado de una carga con posible respaldo offline.
struct CachedFetchResult<Value> {
    let value: Value
    let fetchedAt: Date
    let isFromCache: Bool
}

/// Ejecuta un GET y, si el fallo acredita que los datos locales siguen siendo
/// válidos (red o 5xx), devuelve la última respuesta guardada. Nunca usa caché
/// para 401/403, validaciones ni decodificaciones fallidas.
enum CachedFetcher {
    /// Respaldo alternativo cuando no existe una respuesta guardada para el
    /// endpoint exacto: por ejemplo, el detalle de una fila que nunca se abrió
    /// online puede reconstruirse desde la lista cacheada.
    typealias Fallback<T> = (any OfflineResponseCaching, OfflineCacheScope) -> (T, Date)?

    /// Secuencia por clave de caché. Si dos cargas del mismo endpoint se
    /// solapan, solo la más reciente puede escribir: así una respuesta vieja
    /// que llega tarde no deja obsoleta la caché.
    private static var latestSequence: [String: UInt64] = [:]
    private static var sequenceCounter: UInt64 = 0

    @MainActor
    static func fetch<T: Decodable>(
        _ endpoint: Endpoint,
        as type: T.Type,
        client: APIClient,
        cache: any OfflineResponseCaching = FileOfflineResponseCache.shared,
        scope: OfflineCacheScope?,
        fallback: Fallback<T>? = nil
    ) async throws -> CachedFetchResult<T> {
        let sequence = scope.map { beginSequence(for: endpoint, scope: $0) }
        do {
            let data = try await client.data(for: endpoint)
            let value = try decode(data, as: T.self)
            if let scope, let sequence, isLatest(sequence, for: endpoint, scope: scope) {
                try? cache.save(data, for: endpoint, scope: scope)
            }
            return CachedFetchResult(value: value, fetchedAt: Date(), isFromCache: false)
        } catch {
            if Task.isCancelled { throw error }
            guard let apiError = error as? APIError,
                  apiError.allowsOfflineFallback,
                  let scope
            else {
                throw error
            }
            if let cached = cachedResponse(for: endpoint, cache: cache, scope: scope) {
                if let value = try? decode(cached.payload, as: T.self) {
                    return CachedFetchResult(
                        value: value,
                        fetchedAt: cached.fetchedAt,
                        isFromCache: true
                    )
                }
                // El envoltorio era válido pero el JSON interno no se pudo
                // decodificar: se descarta la entrada corrupta en lugar de
                // degradar la caché en silencio.
                try? cache.remove(for: endpoint, scope: scope)
            }
            if let fallback, let (value, fetchedAt) = fallback(cache, scope) {
                return CachedFetchResult(
                    value: value,
                    fetchedAt: fetchedAt,
                    isFromCache: true
                )
            }
            throw error
        }
    }

    private static func cachedResponse(
        for endpoint: Endpoint,
        cache: any OfflineResponseCaching,
        scope: OfflineCacheScope
    ) -> CachedResponse? {
        (try? cache.load(for: endpoint, scope: scope)) ?? nil
    }

    private static func beginSequence(for endpoint: Endpoint, scope: OfflineCacheScope) -> UInt64 {
        sequenceCounter &+= 1
        latestSequence[OfflineResponseKey.value(for: endpoint, scope: scope)] = sequenceCounter
        return sequenceCounter
    }

    private static func isLatest(
        _ sequence: UInt64,
        for endpoint: Endpoint,
        scope: OfflineCacheScope
    ) -> Bool {
        latestSequence[OfflineResponseKey.value(for: endpoint, scope: scope)] == sequence
    }

    private static func decode<T: Decodable>(_ data: Data, as type: T.Type) throws -> T {
        do {
            return try JSONDecoder.tcp.decode(T.self, from: data)
        } catch {
            throw APIError.decoding
        }
    }
}
