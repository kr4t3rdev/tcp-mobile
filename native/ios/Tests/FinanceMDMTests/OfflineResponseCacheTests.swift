import XCTest
@testable import FinanceMDM

@MainActor
final class OfflineResponseCacheTests: XCTestCase {
    /// Cuenta las peticiones que llegan al protocolo simulado.
    private actor RequestCounter {
        private var value = 0

        func increment() -> Int {
            value += 1
            return value
        }
    }

    private var directoryURL: URL!

    private let baseKey = "financemdm.apiBaseURL"
    private var previousBaseURL: String?

    private var scope: OfflineCacheScope {
        OfflineCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
    }

    override func setUp() {
        super.setUp()
        directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        previousBaseURL = UserDefaults.standard.string(forKey: baseKey)
        UserDefaults.standard.set("https://api.test.com", forKey: baseKey)
    }

    override func tearDown() {
        if let directoryURL {
            try? FileManager.default.removeItem(at: directoryURL)
        }
        if let previousBaseURL {
            UserDefaults.standard.set(previousBaseURL, forKey: baseKey)
        } else {
            UserDefaults.standard.removeObject(forKey: baseKey)
        }
        MockURLProtocol.handler = nil
        MockURLProtocol.asyncHandler = nil
        super.tearDown()
    }

    // MARK: - Archivo

    func testSaveAndLoadResponseForSameScope() throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias")
        let payload = Data(#"{"items":[{"id":"cat-1"}]}"#.utf8)

        try cache.save(payload, for: endpoint, scope: scope)
        let cached = try XCTUnwrap(cache.load(for: endpoint, scope: scope))

        XCTAssertEqual(cached.payload, payload)
        XCTAssertLessThan(abs(cached.fetchedAt.timeIntervalSinceNow), 5)
    }

    func testResponsesAreIsolatedByUserTenantAndOrigin() throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias")
        let payload = Data(#"{"items":[]}"#.utf8)
        try cache.save(payload, for: endpoint, scope: scope)

        let otherUser = OfflineCacheScope(
            apiBaseURL: scope.apiBaseURL,
            userId: "user-2",
            tenantId: scope.tenantId
        )
        let otherTenant = OfflineCacheScope(
            apiBaseURL: scope.apiBaseURL,
            userId: scope.userId,
            tenantId: "tenant-2"
        )
        let otherOrigin = OfflineCacheScope(
            apiBaseURL: URL(string: "https://other.example.com")!,
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertNil(try cache.load(for: endpoint, scope: otherUser))
        XCTAssertNil(try cache.load(for: endpoint, scope: otherTenant))
        XCTAssertNil(try cache.load(for: endpoint, scope: otherOrigin))
    }

    func testScopeNormalizesTrailingSlash() {
        let withSlash = OfflineCacheScope(
            apiBaseURL: URL(string: "https://api.example.com/")!,
            userId: scope.userId,
            tenantId: scope.tenantId
        )
        XCTAssertEqual(
            OfflineResponseKey.value(for: Endpoint(path: "/categorias"), scope: scope),
            OfflineResponseKey.value(for: Endpoint(path: "/categorias"), scope: withSlash)
        )
    }

    func testDifferentPathsAndQueriesUseDifferentKeys() {
        let list = Endpoint(path: "/listas-precios")
        let detail = Endpoint(path: "/listas-precios/lp-1")
        let filtered = Endpoint(
            path: "/products/stock",
            queryItems: [URLQueryItem(name: "includeZero", value: "true")]
        )
        let unfiltered = Endpoint(path: "/products/stock")

        let keys = Set([
            OfflineResponseKey.value(for: list, scope: scope),
            OfflineResponseKey.value(for: detail, scope: scope),
            OfflineResponseKey.value(for: filtered, scope: scope),
            OfflineResponseKey.value(for: unfiltered, scope: scope)
        ])
        XCTAssertEqual(keys.count, 4)
    }

    func testQueryOrderDoesNotChangeTheKey() {
        let first = Endpoint(
            path: "/products/stock",
            queryItems: [
                URLQueryItem(name: "b", value: "2"),
                URLQueryItem(name: "a", value: "1")
            ]
        )
        let second = Endpoint(
            path: "/products/stock",
            queryItems: [
                URLQueryItem(name: "a", value: "1"),
                URLQueryItem(name: "b", value: "2")
            ]
        )
        XCTAssertEqual(
            OfflineResponseKey.value(for: first, scope: scope),
            OfflineResponseKey.value(for: second, scope: scope)
        )
    }

    func testSavedResponseIsExcludedFromBackup() throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        try cache.save(Data(#"{"items":[]}"#.utf8), for: Endpoint(path: "/units"), scope: scope)
        let fileURL = try XCTUnwrap(
            FileManager.default.contentsOfDirectory(
                at: directoryURL,
                includingPropertiesForKeys: [.isExcludedFromBackupKey]
            ).first
        )
        let excluded = try fileURL.resourceValues(forKeys: [.isExcludedFromBackupKey])
        XCTAssertEqual(excluded.isExcludedFromBackup, true)
    }

    func testSavedResponseUsesCompleteFileProtection() throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        try cache.save(Data(#"{"items":[]}"#.utf8), for: Endpoint(path: "/units"), scope: scope)
        let fileURL = try XCTUnwrap(
            FileManager.default.contentsOfDirectory(
                at: directoryURL,
                includingPropertiesForKeys: nil
            ).first
        )
        let attributes = try FileManager.default.attributesOfItem(atPath: fileURL.path)

        #if targetEnvironment(simulator)
        throw XCTSkip("The iOS Simulator does not expose file-protection metadata.")
        #else
        XCTAssertEqual(attributes[.protectionKey] as? FileProtectionType, .complete)
        #endif
    }

    func testQueryValuesWithSeparatorsDoNotCollide() {
        // Un valor con `&` y `=` no puede producir la misma clave que dos
        // parámetros distintos.
        let oneValue = Endpoint(
            path: "/products/stock",
            queryItems: [URLQueryItem(name: "a", value: "b&c=d")]
        )
        let twoValues = Endpoint(
            path: "/products/stock",
            queryItems: [
                URLQueryItem(name: "a", value: "b"),
                URLQueryItem(name: "c", value: "d")
            ]
        )
        XCTAssertNotEqual(
            OfflineResponseKey.value(for: oneValue, scope: scope),
            OfflineResponseKey.value(for: twoValues, scope: scope)
        )
    }

    func testSaveDoesNotLeaveTemporaryFilesBehind() throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/units")
        try cache.save(Data(#"{"items":[{"id":"u-1","nombre":"Uno"}]}"#.utf8), for: endpoint, scope: scope)
        try cache.save(Data(#"{"items":[{"id":"u-2","nombre":"Dos"}]}"#.utf8), for: endpoint, scope: scope)

        let contents = try FileManager.default.contentsOfDirectory(
            at: directoryURL,
            includingPropertiesForKeys: [.isExcludedFromBackupKey]
        )
        XCTAssertEqual(contents.count, 1)
        XCTAssertEqual(contents.first?.pathExtension, "json")

        // El archivo publicado tras el reemplazo sigue siendo legible y
        // fuera de backup.
        let stored = try XCTUnwrap(cache.load(for: endpoint, scope: scope))
        XCTAssertEqual(
            try JSONDecoder.tcp.decode(Response.self, from: stored.payload).items.first?.id,
            "u-2"
        )
        let excluded = try XCTUnwrap(contents.first).resourceValues(
            forKeys: [.isExcludedFromBackupKey]
        )
        XCTAssertEqual(excluded.isExcludedFromBackup, true)
    }

    func testStaleResponseDoesNotOverwriteNewerCachedPayload() async throws {
        // Dos cargas del mismo endpoint se solapan: la primera responde tarde
        // con datos viejos y no debe dejar obsoleta la caché.
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias", maxRetries: 0)
        let counter = RequestCounter()
        let firstStarted = expectation(description: "La primera petición está en curso")
        MockURLProtocol.asyncHandler = { _ in
            let count = await counter.increment()
            if count == 1 {
                firstStarted.fulfill()
                try await Task.sleep(nanoseconds: 300_000_000)
                return Self.status(200, #"{"items":[{"id":"viejo","nombre":"Viejo"}]}"#)
            }
            return Self.status(200, #"{"items":[{"id":"nuevo","nombre":"Nuevo"}]}"#)
        }

        let first = Task {
            try await CachedFetcher.fetch(
                endpoint,
                as: Response.self,
                client: self.makeClient(),
                cache: cache,
                scope: self.scope
            )
        }
        await fulfillment(of: [firstStarted], timeout: 5)
        let second = Task {
            try await CachedFetcher.fetch(
                endpoint,
                as: Response.self,
                client: self.makeClient(),
                cache: cache,
                scope: self.scope
            )
        }

        _ = try await first.value
        _ = try await second.value

        let stored = try XCTUnwrap(cache.load(for: endpoint, scope: scope))
        XCTAssertEqual(
            try JSONDecoder.tcp.decode(Response.self, from: stored.payload).items.first?.id,
            "nuevo",
            "La respuesta obsoleta no debe sobrescribir la caché"
        )
    }

    func testCorruptedCacheIsDiscarded() throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/units")
        try cache.save(Data(#"{"items":[]}"#.utf8), for: endpoint, scope: scope)
        let fileURL = try XCTUnwrap(
            FileManager.default.contentsOfDirectory(
                at: directoryURL,
                includingPropertiesForKeys: nil
            ).first
        )
        try Data("not-json".utf8).write(to: fileURL)

        XCTAssertNil(try cache.load(for: endpoint, scope: scope))
        XCTAssertFalse(FileManager.default.fileExists(atPath: fileURL.path))
    }

    func testClearAllRemovesEveryResponse() throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        try cache.save(Data(#"{"items":[]}"#.utf8), for: Endpoint(path: "/units"), scope: scope)
        try cache.save(
            Data(#"{"items":[]}"#.utf8),
            for: Endpoint(path: "/warehouses"),
            scope: scope
        )

        try cache.clearAll()

        XCTAssertNil(try cache.load(for: Endpoint(path: "/units"), scope: scope))
        XCTAssertNil(try cache.load(for: Endpoint(path: "/warehouses"), scope: scope))
    }

    // MARK: - CachedFetcher

    private struct Item: Codable, Equatable {
        let id: String
        let nombre: String
    }

    private struct Response: Codable, Equatable {
        let items: [Item]
    }

    private func makeClient() -> APIClient {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [MockURLProtocol.self]
        let client = APIClient(urlSession: URLSession(configuration: configuration))
        client.setAccessToken("test-token")
        return client
    }

    private func ok(_ json: String) -> (HTTPURLResponse, Data) {
        Self.status(200, json)
    }

    nonisolated private static func status(
        _ statusCode: Int,
        _ json: String
    ) -> (HTTPURLResponse, Data) {
        let response = HTTPURLResponse(
            url: URL(string: "https://api.test.com")!,
            statusCode: statusCode,
            httpVersion: nil,
            headerFields: nil
        )!
        return (response, Data(json.utf8))
    }

    func testFetcherSavesSuccessfulResponse() async throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias", maxRetries: 0)
        MockURLProtocol.handler = { _ in
            self.ok(#"{"items":[{"id":"cat-1","nombre":"Bebidas"}]}"#)
        }

        let result = try await CachedFetcher.fetch(
            endpoint,
            as: Response.self,
            client: makeClient(),
            cache: cache,
            scope: scope
        )

        XCTAssertFalse(result.isFromCache)
        XCTAssertEqual(result.value.items, [Item(id: "cat-1", nombre: "Bebidas")])
        let stored = try XCTUnwrap(cache.load(for: endpoint, scope: scope))
        XCTAssertEqual(
            try JSONDecoder.tcp.decode(Response.self, from: stored.payload),
            result.value
        )
    }

    func testFetcherFallsBackToCacheOnNetworkFailure() async throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias", maxRetries: 0)
        try cache.save(
            Data(#"{"items":[{"id":"cat-cached","nombre":"Guardada"}]}"#.utf8),
            for: endpoint,
            scope: scope
        )
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }

        let result = try await CachedFetcher.fetch(
            endpoint,
            as: Response.self,
            client: makeClient(),
            cache: cache,
            scope: scope
        )

        XCTAssertTrue(result.isFromCache)
        XCTAssertEqual(result.value.items.map(\.id), ["cat-cached"])
        XCTAssertLessThan(abs(result.fetchedAt.timeIntervalSinceNow), 60)
    }

    func testFetcherFallsBackToCacheOnServerError() async throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias", maxRetries: 0)
        try cache.save(
            Data(#"{"items":[{"id":"cat-cached","nombre":"Guardada"}]}"#.utf8),
            for: endpoint,
            scope: scope
        )
        MockURLProtocol.handler = { _ in
            let response = HTTPURLResponse(
                url: URL(string: "https://api.test.com")!,
                statusCode: 503,
                httpVersion: nil,
                headerFields: nil
            )!
            return (response, Data(#"{"message":"caído"}"#.utf8))
        }

        let result = try await CachedFetcher.fetch(
            endpoint,
            as: Response.self,
            client: makeClient(),
            cache: cache,
            scope: scope
        )

        XCTAssertTrue(result.isFromCache)
        XCTAssertEqual(result.value.items.map(\.id), ["cat-cached"])
    }

    func testFetcherDiscardsEntryWithCorruptedPayload() async throws {
        // El envoltorio guardado es válido, pero el JSON interno no se puede
        // decodificar: la entrada se descarta y no se degrada en silencio.
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias", maxRetries: 0)
        try cache.save(Data("not-json".utf8), for: endpoint, scope: scope)
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }

        do {
            _ = try await CachedFetcher.fetch(
                endpoint,
                as: Response.self,
                client: makeClient(),
                cache: cache,
                scope: scope
            )
            XCTFail("Un payload corrupto no debe devolverse")
        } catch let error as APIError {
            guard case .network = error else {
                return XCTFail("Se esperaba network, llegó \(error)")
            }
        }

        XCTAssertNil(try cache.load(for: endpoint, scope: scope))
    }

    func testFetcherDoesNotUseCacheOnUnauthorized() async throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias", maxRetries: 0)
        try cache.save(
            Data(#"{"items":[{"id":"cat-cached","nombre":"Guardada"}]}"#.utf8),
            for: endpoint,
            scope: scope
        )
        MockURLProtocol.handler = { _ in
            let response = HTTPURLResponse(
                url: URL(string: "https://api.test.com")!,
                statusCode: 401,
                httpVersion: nil,
                headerFields: nil
            )!
            return (response, Data(#"{"message":"no autorizado"}"#.utf8))
        }

        do {
            _ = try await CachedFetcher.fetch(
                endpoint,
                as: Response.self,
                client: makeClient(),
                cache: cache,
                scope: scope
            )
            XCTFail("Un 401 no debe devolver datos cacheados")
        } catch let error as APIError {
            guard case .unauthorized = error else {
                return XCTFail("Se esperaba unauthorized, llegó \(error)")
            }
        }
    }

    func testFetcherWithoutScopeDoesNotUseCache() async throws {
        let cache = FileOfflineResponseCache(directoryURL: directoryURL)
        let endpoint = Endpoint(path: "/categorias", maxRetries: 0)
        try cache.save(Data(#"{"items":[]}"#.utf8), for: endpoint, scope: scope)
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }

        do {
            _ = try await CachedFetcher.fetch(
                endpoint,
                as: Response.self,
                client: makeClient(),
                cache: cache,
                scope: nil
            )
            XCTFail("Sin scope no debe haber respuesta")
        } catch let error as APIError {
            guard case .network = error else {
                return XCTFail("Se esperaba network, llegó \(error)")
            }
        }
    }
}
