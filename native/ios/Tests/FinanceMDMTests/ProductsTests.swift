import XCTest
@testable import FinanceMDM

final class ProductsModelsTests: XCTestCase {

    func testDecodeProduct() throws {
        let json = """
        {
            "id": "p-1",
            "nombre": "Arroz 1kg",
            "codigo": "ARR-001",
            "precio": 120.5,
            "costo": 90,
            "stock": 25,
            "isActive": true
        }
        """.data(using: .utf8)!

        let product = try JSONDecoder.tcp.decode(Product.self, from: json)
        XCTAssertEqual(product.id, "p-1")
        XCTAssertEqual(product.displayName, "Arroz 1kg")
        XCTAssertEqual(product.precio, 120.5)
        XCTAssertEqual(product.stockStatus, .normal)
    }

    func testDecodeTolerante() throws {
        // El contrato a veces devuelve números como cadenas.
        let json = """
        {"id": "p-2", "precio": "99.99", "stock": "5", "costo": null}
        """.data(using: .utf8)!

        let product = try JSONDecoder.tcp.decode(Product.self, from: json)
        XCTAssertEqual(product.precio ?? 0, 99.99, accuracy: 0.001)
        XCTAssertEqual(product.stock ?? 0, 5, accuracy: 0.001)
        XCTAssertNil(product.costo)
        XCTAssertEqual(product.stockStatus, .bajo)
        XCTAssertEqual(product.displayName, "Producto")
    }

    func testStockStatusSinStock() throws {
        let json = #"{"id": "p-3", "stock": 0}"#.data(using: .utf8)!
        let product = try JSONDecoder.tcp.decode(Product.self, from: json)
        XCTAssertEqual(product.stockStatus, .sinStock)
        XCTAssertEqual(StockStatus.sinStock.title, "Sin stock")
    }

    func testDecodeProductsResponse() throws {
        let json = """
        {"items": [
            {"id": "p-1", "nombre": "A"},
            {"id": "p-2", "nombre": "B", "isActive": false}
        ]}
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(ProductsResponse.self, from: json)
        XCTAssertEqual(response.items.count, 2)
        XCTAssertEqual(response.items[1].isActive, false)
    }

    func testStockLocationTypeRawValues() {
        XCTAssertEqual(StockLocationType.almacen.rawValue, "almacen")
        XCTAssertEqual(StockLocationType.puntoVenta.rawValue, "punto_venta")
    }

    /// `GET /products` y `GET /products/{id}` devuelven la fila de
    /// `ProductoService` (contrato real verificado en el backend):
    /// `precioVenta`/`precioCosto` y los tres códigos, no `precio`/`costo`.
    func testDecodeRealMobileProductsPayload() throws {
        let json = """
        {
            "id": "p-real",
            "nombre": "Arroz 1kg",
            "precioVenta": 120,
            "precioCosto": 90,
            "stock": 7,
            "codigoInterno": "INT-1",
            "codigoNegocio": "NEG-1",
            "sku": "SKU-1"
        }
        """.data(using: .utf8)!

        let product = try JSONDecoder.tcp.decode(Product.self, from: json)

        XCTAssertEqual(product.precio, 120)
        XCTAssertEqual(product.costo, 90)
        XCTAssertEqual(product.codigo, "NEG-1")
    }
}

final class ProductCatalogCacheTests: XCTestCase {
    private var directoryURL: URL!

    private func makeProduct() throws -> Product {
        try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"product-1","nombre":"Arroz"}"#.data(using: .utf8)!
        )
    }

    override func setUp() {
        super.setUp()
        directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
    }

    override func tearDown() {
        if let directoryURL {
            try? FileManager.default.removeItem(at: directoryURL)
        }
        super.tearDown()
    }

    func testSaveAndLoadCatalogForSameScope() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let fetchedAt = Date(timeIntervalSince1970: 1_800_000_000)
        let catalog = CachedProductCatalog(
            products: [try makeProduct()],
            fetchedAt: fetchedAt
        )

        try cache.save(catalog, for: scope)

        XCTAssertEqual(try cache.load(for: scope), catalog)
    }

    func testSavedCatalogIsExcludedFromBackup() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        try cache.save(
            CachedProductCatalog(products: [try makeProduct()], fetchedAt: Date()),
            for: scope
        )
        let fileURL = try XCTUnwrap(
            FileManager.default.contentsOfDirectory(
                at: directoryURL,
                includingPropertiesForKeys: [.isExcludedFromBackupKey]
            ).first
        )
        let excludedFromBackup = try fileURL.resourceValues(
            forKeys: [.isExcludedFromBackupKey]
        ).isExcludedFromBackup

        XCTAssertEqual(excludedFromBackup, true)
    }

    func testCatalogIsIsolatedByUserAndTenant() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let firstScope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let otherTenant = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-2"
        )
        let catalog = CachedProductCatalog(
            products: [try makeProduct()],
            fetchedAt: Date(timeIntervalSince1970: 1_800_000_000)
        )

        try cache.save(catalog, for: firstScope)

        XCTAssertNil(try cache.load(for: otherTenant))
    }

    func testCatalogIsIsolatedByAPIOrigin() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let firstOrigin = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api-one.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let otherOrigin = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api-two.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let catalog = CachedProductCatalog(
            products: [try makeProduct()],
            fetchedAt: Date(timeIntervalSince1970: 1_800_000_000)
        )

        try cache.save(catalog, for: firstOrigin)

        XCTAssertNil(try cache.load(for: otherOrigin))
    }

    func testScopeNormalizesTrailingSlashInAPIOrigin() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let normalizedOrigin = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let trailingSlashOrigin = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com/")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let catalog = CachedProductCatalog(
            products: [try makeProduct()],
            fetchedAt: Date(timeIntervalSince1970: 1_800_000_000)
        )

        try cache.save(catalog, for: normalizedOrigin)

        XCTAssertEqual(normalizedOrigin.cacheKey, trailingSlashOrigin.cacheKey)
        XCTAssertEqual(try cache.load(for: trailingSlashOrigin), catalog)
    }

    func testSavedCatalogUsesCompleteFileProtection() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        try cache.save(
            CachedProductCatalog(products: [try makeProduct()], fetchedAt: Date()),
            for: scope
        )
        let fileURL = try XCTUnwrap(
            FileManager.default.contentsOfDirectory(
                at: directoryURL,
                includingPropertiesForKeys: nil
            ).first
        )
        let attributes = try FileManager.default.attributesOfItem(atPath: fileURL.path)

        #if targetEnvironment(simulator)
        // The simulator's filesystem drops NSFileProtectionKey even when a
        // direct FileManager.setAttributes(.complete) call succeeds.
        throw XCTSkip("The iOS Simulator does not expose file-protection metadata.")
        #else
        XCTAssertEqual(attributes[.protectionKey] as? FileProtectionType, .complete)
        #endif
    }

    func testClearRemovesOnlyRequestedScope() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let anotherScope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-2",
            tenantId: "tenant-1"
        )
        let catalog = CachedProductCatalog(
            products: [try makeProduct()],
            fetchedAt: Date(timeIntervalSince1970: 1_800_000_000)
        )
        try cache.save(catalog, for: scope)
        try cache.save(catalog, for: anotherScope)

        try cache.clear(for: scope)

        XCTAssertNil(try cache.load(for: scope))
        XCTAssertEqual(try cache.load(for: anotherScope), catalog)
    }

    func testClearAllRemovesEveryCachedCatalog() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        try cache.save(
            CachedProductCatalog(products: [try makeProduct()], fetchedAt: Date()),
            for: scope
        )

        try cache.clearAll()

        XCTAssertNil(try cache.load(for: scope))
    }

    func testSavedCatalogDoesNotPersistProductCost() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let product = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"product-1","nombre":"Arroz","costo":42.5}"#.data(using: .utf8)!
        )
        try cache.save(
            CachedProductCatalog(products: [product], fetchedAt: Date()),
            for: scope
        )
        let fileURL = try XCTUnwrap(
            FileManager.default.contentsOfDirectory(
                at: directoryURL,
                includingPropertiesForKeys: nil
            ).first
        )
        let storedText = try String(contentsOf: fileURL, encoding: .utf8)
        let restored = try XCTUnwrap(cache.load(for: scope)?.products.first)

        XCTAssertFalse(storedText.contains("costo"))
        XCTAssertNil(restored.costo)
    }

    func testCachedCatalogPersistsIncrementalCursor() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let catalog = CachedProductCatalog(
            products: [try makeProduct()],
            fetchedAt: Date(timeIntervalSince1970: 1_800_000_000),
            changesCursor: "opaque-cursor"
        )

        try cache.save(catalog, for: scope)

        XCTAssertEqual(try cache.load(for: scope)?.changesCursor, "opaque-cursor")
    }

    func testCorruptedCacheIsDiscardedAndCanBeReplaced() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        try FileManager.default.createDirectory(
            at: directoryURL,
            withIntermediateDirectories: true
        )
        let fileURL = directoryURL.appendingPathComponent("\(scope.cacheKey).json")
        try Data("not valid catalog json".utf8).write(to: fileURL)

        XCTAssertNil(try cache.load(for: scope))
        XCTAssertFalse(FileManager.default.fileExists(atPath: fileURL.path))

        let replacement = CachedProductCatalog(
            products: [try makeProduct()],
            fetchedAt: Date(timeIntervalSince1970: 1_800_000_000)
        )
        try cache.save(replacement, for: scope)
        XCTAssertEqual(try cache.load(for: scope), replacement)
    }

    func testLegacyCatalogWithoutIncrementalMetadataRemainsReadable() throws {
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.example.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        try FileManager.default.createDirectory(
            at: directoryURL,
            withIntermediateDirectories: true
        )
        let legacyFileURL = directoryURL.appendingPathComponent("\(scope.cacheKey).json")
        let legacyJSON = """
        {
          "entries": [{
            "id": "legacy-product",
            "nombre": "Arroz",
            "codigo": "ARR-OLD",
            "precio": 12.5,
            "stock": 3,
            "isActive": true
          }],
          "fetchedAt": 0
        }
        """
        try Data(legacyJSON.utf8).write(to: legacyFileURL)

        let restored = try XCTUnwrap(cache.load(for: scope))
        let product = try XCTUnwrap(restored.products.first)
        XCTAssertEqual(product.id, "legacy-product")
        XCTAssertEqual(product.codigo, "ARR-OLD")
        XCTAssertEqual(product.precio, 12.5)
        XCTAssertNil(restored.changesCursor)
    }
}

// MARK: - Stub de red

final class MockURLProtocol: URLProtocol {
    static var handler: ((URLRequest) throws -> (HTTPURLResponse, Data))?
    static var asyncHandler: ((URLRequest) async throws -> (HTTPURLResponse, Data))?
    private var loadingTask: Task<Void, Never>?

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        if let asyncHandler = MockURLProtocol.asyncHandler {
            loadingTask = Task { [weak self] in
                do {
                    let (response, data) = try await asyncHandler(request)
                    guard let self, !Task.isCancelled else { return }
                    self.client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
                    self.client?.urlProtocol(self, didLoad: data)
                    self.client?.urlProtocolDidFinishLoading(self)
                } catch {
                    guard let self, !Task.isCancelled else { return }
                    self.client?.urlProtocol(self, didFailWithError: error)
                }
            }
            return
        }
        guard let handler = MockURLProtocol.handler else { return }
        do {
            let (response, data) = try handler(request)
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: data)
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }

    override func stopLoading() {
        loadingTask?.cancel()
    }
}

private actor SuspendedHTTPResponse {
    typealias Response = (HTTPURLResponse, Data)

    private var continuation: CheckedContinuation<Response, Error>?
    private var startedContinuation: CheckedContinuation<Void, Never>?
    private var hasStarted = false
    private var suspensionCount = 0

    func waitForResponse() async throws -> Response {
        hasStarted = true
        startedContinuation?.resume()
        startedContinuation = nil
        return try await withCheckedThrowingContinuation { continuation = $0 }
    }

    /// Permite suspender solo la primera petición; los reintentos posteriores
    /// del cliente deben fallar de inmediato en vez de esperar otra respuesta.
    func consumeSuspension() -> Bool {
        suspensionCount += 1
        return suspensionCount == 1
    }

    func waitUntilStarted() async {
        guard !hasStarted else { return }
        await withCheckedContinuation { startedContinuation = $0 }
    }

    func release(_ response: Response) {
        continuation?.resume(returning: response)
        continuation = nil
    }

    func fail(_ error: Error) {
        continuation?.resume(throwing: error)
        continuation = nil
    }
}

/// Lee el cuerpo de una petición capturada: URLSession puede mover
/// `httpBody` a `httpBodyStream`, así que se intenta en ambos.
func requestBodyData(_ request: URLRequest?) -> Data? {
    if let body = request?.httpBody, !body.isEmpty {
        return body
    }
    guard let stream = request?.httpBodyStream else { return nil }
    stream.open()
    defer { stream.close() }
    var data = Data()
    let bufferSize = 1024
    let buffer = UnsafeMutablePointer<UInt8>.allocate(capacity: bufferSize)
    defer { buffer.deallocate() }
    while stream.hasBytesAvailable {
        let read = stream.read(buffer, maxLength: bufferSize)
        guard read > 0 else { break }
        data.append(buffer, count: read)
    }
    return data.isEmpty ? nil : data
}

@MainActor
final class ProductsServiceTests: XCTestCase {

    private let baseKey = "financemdm.apiBaseURL"
    private var previousBaseURL: String?

    override func setUp() {
        super.setUp()
        previousBaseURL = UserDefaults.standard.string(forKey: baseKey)
        UserDefaults.standard.set("https://api.test.com", forKey: baseKey)
    }

    override func tearDown() {
        if let previousBaseURL {
            UserDefaults.standard.set(previousBaseURL, forKey: baseKey)
        } else {
            UserDefaults.standard.removeObject(forKey: baseKey)
        }
        MockURLProtocol.handler = nil
        MockURLProtocol.asyncHandler = nil
        super.tearDown()
    }

    private func makeClient() -> APIClient {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [MockURLProtocol.self]
        let client = APIClient(urlSession: URLSession(configuration: config))
        client.setAccessToken("test-token")
        return client
    }

    private nonisolated static func ok(_ json: String) -> (HTTPURLResponse, Data) {
        status(200, json)
    }

    private nonisolated static func status(
        _ statusCode: Int,
        _ json: String
    ) -> (HTTPURLResponse, Data) {
        let response = HTTPURLResponse(
            url: URL(string: "https://api.test.com")!,
            statusCode: statusCode,
            httpVersion: nil,
            headerFields: nil
        )!
        return (response, json.data(using: .utf8)!)
    }

    func testListLlamaAProductsConAuth() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"id": "p-1", "nombre": "A"}]}"#)
        }

        let products = try await ProductsService(client: makeClient()).list()

        XCTAssertEqual(products.count, 1)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/products")
        XCTAssertEqual(captured?.value(forHTTPHeaderField: "Authorization"), "Bearer test-token")
        XCTAssertEqual(captured?.httpMethod, "GET")
    }

    func testLoadBuildsSnapshotThenAppliesIncrementalUpsertsAndDeletes() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        var snapshotRequested = false
        var changesRequests = 0
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/products/sync/snapshot") {
                snapshotRequested = true
                return Self.ok("""
                {
                  "items": [{
                    "id": "p-1", "nombre": "Arroz", "precioVenta": 120,
                    "stock": 5, "codigoInterno": "ARR-1"
                  }],
                  "nextPageToken": null,
                  "changesCursor": "snapshot-cursor"
                }
                """)
            }
            if path.hasSuffix("/products/sync/changes") {
                changesRequests += 1
                if changesRequests == 1 {
                    XCTAssertTrue(request.url?.query?.contains("cursor=snapshot-cursor") ?? false)
                    return Self.ok("""
                    {
                      "changes": [
                        {
                          "sequence": "1", "productId": "p-1", "operation": "UPSERT",
                          "product": {
                            "id": "p-1", "nombre": "Arroz actualizado",
                            "precioVenta": 125, "stock": 8, "codigoInterno": "ARR-1"
                          }
                        },
                        { "sequence": "2", "productId": "p-old", "operation": "DELETE" }
                      ],
                      "cursor": "after-two"
                    }
                    """)
                }
                return Self.ok(#"{"changes":[],"cursor":"after-two"}"#)
            }
            XCTFail("Ruta inesperada: \(path)")
            return Self.ok(#"{"items":[]}"#)
        }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertTrue(snapshotRequested)
        XCTAssertEqual(changesRequests, 2)
        XCTAssertEqual(viewModel.filteredProducts.count, 1)
        XCTAssertEqual(viewModel.filteredProducts.first?.nombre, "Arroz actualizado")
        XCTAssertEqual(viewModel.filteredProducts.first?.precio, 125)
        XCTAssertEqual(viewModel.filteredProducts.first?.stock, 8)
        let savedCatalog = try XCTUnwrap(cache.load(for: scope))
        XCTAssertEqual(savedCatalog.changesCursor, "after-two")
        XCTAssertNil(savedCatalog.products.first?.costo)
    }

    func testDeltaDeleteRemovesExistingProductFromViewAndCache() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let keep = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-2","nombre":"Frijol"}"#.data(using: .utf8)!
        )
        let doomed = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-1","nombre":"Arroz"}"#.data(using: .utf8)!
        )
        try cache.save(
            CachedProductCatalog(
                products: [doomed, keep],
                fetchedAt: Date(timeIntervalSince1970: 1_800_000_000),
                changesCursor: "c1"
            ),
            for: scope
        )
        var requestedCursors: [String] = []
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            guard path.hasSuffix("/products/sync/changes") else {
                XCTFail("Ruta inesperada: \(path)")
                return Self.ok(#"{"items":[]}"#)
            }
            let cursor = URLComponents(
                url: request.url!,
                resolvingAgainstBaseURL: false
            )?.queryItems?.first(where: { $0.name == "cursor" })?.value ?? "unknown"
            requestedCursors.append(cursor)
            if cursor == "c1" {
                return Self.ok("""
                {
                  "changes": [
                    { "sequence": "9", "productId": "p-1", "operation": "DELETE" }
                  ],
                  "cursor": "c2"
                }
                """)
            }
            return Self.ok(#"{"changes":[],"cursor":"c2"}"#)
        }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertEqual(requestedCursors, ["c1", "c2"])
        XCTAssertEqual(viewModel.filteredProducts.compactMap(\.id), ["p-2"])
        let saved = try XCTUnwrap(cache.load(for: scope))
        XCTAssertEqual(saved.changesCursor, "c2")
        XCTAssertEqual(saved.products.compactMap(\.id), ["p-2"])
    }

    func testReplayedDeltaIsIdempotent() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let old = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-1","nombre":"Arroz viejo"}"#.data(using: .utf8)!
        )
        let doomed = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-2","nombre":"Frijol"}"#.data(using: .utf8)!
        )
        try cache.save(
            CachedProductCatalog(
                products: [old, doomed],
                fetchedAt: Date(timeIntervalSince1970: 1_800_000_000),
                changesCursor: "c0"
            ),
            for: scope
        )
        let replayedDelta = """
        {
          "changes": [
            {
              "sequence": "1", "productId": "p-1", "operation": "UPSERT",
              "product": {
                "id": "p-1", "nombre": "Arroz nuevo",
                "precioVenta": 130, "stock": 9
              }
            },
            { "sequence": "2", "productId": "p-2", "operation": "DELETE" }
          ],
          "cursor": "%@"
        }
        """
        var changesRequests = 0
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            guard path.hasSuffix("/products/sync/changes") else {
                XCTFail("Ruta inesperada: \(path)")
                return Self.ok(#"{"items":[]}"#)
            }
            changesRequests += 1
            // c0 → delta; c1 → vacío; c1 otra vez → replay del delta; c2 → vacío.
            switch changesRequests {
            case 1:
                return Self.ok(String(format: replayedDelta, "c1"))
            case 2:
                return Self.ok(#"{"changes":[],"cursor":"c1"}"#)
            case 3:
                return Self.ok(String(format: replayedDelta, "c2"))
            default:
                return Self.ok(#"{"changes":[],"cursor":"c2"}"#)
            }
        }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )
        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertEqual(viewModel.filteredProducts.compactMap(\.id), ["p-1"])
        XCTAssertEqual(viewModel.filteredProducts.first?.nombre, "Arroz nuevo")
        let saved = try XCTUnwrap(cache.load(for: scope))
        XCTAssertEqual(saved.products.compactMap(\.id), ["p-1"])
        XCTAssertEqual(saved.changesCursor, "c2")
    }

    func testLoadUsesCachedCatalogAndMarksItStaleWhenNetworkIsUnavailable() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }

        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let cachedProduct = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-cached","nombre":"Arroz en caché"}"#.data(using: .utf8)!
        )
        let fetchedAt = Date(timeIntervalSince1970: 1_800_000_000)
        try cache.save(
            CachedProductCatalog(products: [cachedProduct], fetchedAt: fetchedAt),
            for: scope
        )
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertEqual(viewModel.filteredProducts, [cachedProduct])
        XCTAssertTrue(viewModel.isShowingCachedData)
        XCTAssertEqual(viewModel.lastUpdatedAt, fetchedAt)
    }

    /// Pull-to-refresh sin red: el catálogo ya visible debe seguir en pantalla
    /// mientras se recarga. Si la vista vuelve a `.loading`, SwiftUI destruye
    /// el contenedor del refresh y cancela la carga en curso, con lo que se
    /// pierde el fallback a la caché y aparece un error genérico.
    func testRefreshKeepsVisibleCatalogWhileReloadingAndFallsBackToCache() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let suspendedFailure = SuspendedHTTPResponse()
        var isOffline = false
        MockURLProtocol.asyncHandler = { request in
            // Con un catálogo ya en caché, el refresco incremental pide
            // /sync/changes en vez de /sync/snapshot: la caída de red debe
            // afectar a ambas rutas.
            if isOffline {
                if await suspendedFailure.consumeSuspension() {
                    return try await suspendedFailure.waitForResponse()
                }
                throw URLError(.notConnectedToInternet)
            }
            let path = request.url?.path ?? ""
            if path.hasSuffix("/products/sync/snapshot") {
                return Self.ok("""
                {
                  "items": [{
                    "id": "p-live", "nombre": "Arroz en vivo",
                    "precioVenta": 120, "stock": 5
                  }],
                  "nextPageToken": null,
                  "changesCursor": "live-cursor"
                }
                """)
            }
            if path.hasSuffix("/products/sync/changes") {
                return Self.ok(#"{"changes":[],"cursor":"live-cursor"}"#)
            }
            XCTFail("Ruta inesperada: \(path)")
            return Self.ok(#"{"items":[]}"#)
        }
        let client = makeClient()
        let viewModel = ProductsViewModel(cache: cache)
        await viewModel.load(using: client, userId: scope.userId, tenantId: scope.tenantId)
        XCTAssertEqual(viewModel.filteredProducts.compactMap(\.id), ["p-live"])

        isOffline = true
        let refresh = Task {
            await viewModel.load(using: client, userId: scope.userId, tenantId: scope.tenantId)
        }
        await suspendedFailure.waitUntilStarted()
        XCTAssertEqual(
            viewModel.filteredProducts.compactMap(\.id),
            ["p-live"],
            "La lista visible no debe desaparecer mientras se refresca"
        )
        guard case .loaded = viewModel.state else {
            return XCTFail("Un refresco con contenido visible no debe volver a .loading")
        }
        await suspendedFailure.fail(URLError(.notConnectedToInternet))
        await refresh.value

        XCTAssertEqual(viewModel.filteredProducts.compactMap(\.id), ["p-live"])
        XCTAssertTrue(viewModel.isShowingCachedData)
    }

    func testInvalidSyncCursorRestartsFromSnapshotOnce() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let cachedProduct = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-cached","nombre":"Arroz viejo"}"#.data(using: .utf8)!
        )
        try cache.save(
            CachedProductCatalog(
                products: [cachedProduct],
                fetchedAt: Date(timeIntervalSince1970: 1_800_000_000),
                changesCursor: "cursor-caducado"
            ),
            for: scope
        )
        var snapshotRequests = 0
        var requestedCursors: [String] = []
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/products/sync/snapshot") {
                snapshotRequests += 1
                return Self.ok("""
                {
                  "items": [{
                    "id": "p-1", "nombre": "Arroz nuevo",
                    "precioVenta": 120, "stock": 5
                  }],
                  "nextPageToken": null,
                  "changesCursor": "fresh-cursor"
                }
                """)
            }
            if path.hasSuffix("/products/sync/changes") {
                let cursor = URLComponents(
                    url: request.url!,
                    resolvingAgainstBaseURL: false
                )?.queryItems?.first(where: { $0.name == "cursor" })?.value ?? "unknown"
                requestedCursors.append(cursor)
                if cursor == "cursor-caducado" {
                    return Self.status(
                        400,
                        #"{"code":"INVALID_SYNC_CURSOR","message":"Cursor inválido"}"#
                    )
                }
                return Self.ok(#"{"changes":[],"cursor":"fresh-cursor"}"#)
            }
            XCTFail("Ruta inesperada: \(path)")
            return Self.ok(#"{"items":[]}"#)
        }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertEqual(viewModel.filteredProducts.compactMap(\.id), ["p-1"])
        XCTAssertFalse(viewModel.isShowingCachedData)
        XCTAssertEqual(snapshotRequests, 1)
        XCTAssertEqual(requestedCursors, ["cursor-caducado", "fresh-cursor"])
        XCTAssertEqual(try cache.load(for: scope)?.changesCursor, "fresh-cursor")
    }

    func testRepeatedInvalidSyncCursorFailsWithoutLooping() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let cachedProduct = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-cached","nombre":"Arroz viejo"}"#.data(using: .utf8)!
        )
        try cache.save(
            CachedProductCatalog(
                products: [cachedProduct],
                fetchedAt: Date(timeIntervalSince1970: 1_800_000_000),
                changesCursor: "cursor-caducado"
            ),
            for: scope
        )
        var snapshotRequests = 0
        var requestedCursors: [String] = []
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/products/sync/snapshot") {
                snapshotRequests += 1
                return Self.ok("""
                {
                  "items": [{
                    "id": "p-1", "nombre": "Arroz nuevo",
                    "precioVenta": 120, "stock": 5
                  }],
                  "nextPageToken": null,
                  "changesCursor": "fresh-cursor"
                }
                """)
            }
            if path.hasSuffix("/products/sync/changes") {
                let cursor = URLComponents(
                    url: request.url!,
                    resolvingAgainstBaseURL: false
                )?.queryItems?.first(where: { $0.name == "cursor" })?.value ?? "unknown"
                requestedCursors.append(cursor)
                return Self.status(
                    400,
                    #"{"code":"INVALID_SYNC_CURSOR","message":"Cursor inválido"}"#
                )
            }
            XCTFail("Ruta inesperada: \(path)")
            return Self.ok(#"{"items":[]}"#)
        }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        guard case .failed(let message) = viewModel.state else {
            return XCTFail("Se esperaba estado failed, fue \(viewModel.state)")
        }
        XCTAssertEqual(message, "Cursor inválido")
        XCTAssertEqual(snapshotRequests, 1)
        XCTAssertEqual(requestedCursors, ["cursor-caducado", "fresh-cursor"])
        XCTAssertEqual(try cache.load(for: scope)?.changesCursor, "cursor-caducado")
    }

    func testSnapshotPageFailureDoesNotWritePartialCacheAndRetryStartsOver() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        var snapshotRequests: [String] = []
        var shouldFailSecondPage = true
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/products/sync/changes") {
                return Self.ok(#"{"changes":[],"cursor":"fresh-cursor"}"#)
            }
            guard path.hasSuffix("/products/sync/snapshot") else {
                XCTFail("Ruta inesperada: \(path)")
                return Self.ok(#"{"items":[]}"#)
            }
            let pageToken = URLComponents(
                url: request.url!,
                resolvingAgainstBaseURL: false
            )?.queryItems?.first(where: { $0.name == "pageToken" })?.value
            snapshotRequests.append(pageToken ?? "<first>")
            if pageToken == "page-2" {
                if shouldFailSecondPage {
                    throw URLError(.notConnectedToInternet)
                }
                return Self.ok("""
                {
                  "items": [{
                    "id": "p-2", "nombre": "Producto 2",
                    "precioVenta": 50, "stock": 2
                  }],
                  "nextPageToken": null,
                  "changesCursor": "fresh-cursor"
                }
                """)
            }
            return Self.ok("""
            {
              "items": [{
                "id": "p-1", "nombre": "Producto 1",
                "precioVenta": 100, "stock": 1
              }],
              "nextPageToken": "page-2",
              "changesCursor": "partial-cursor"
            }
            """)
        }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        guard case .failed = viewModel.state else {
            return XCTFail("Se esperaba estado failed, fue \(viewModel.state)")
        }
        XCTAssertEqual(snapshotRequests.first, "<first>")
        XCTAssertTrue(snapshotRequests.dropFirst().allSatisfy { $0 == "page-2" })
        XCTAssertNil(try cache.load(for: scope))

        shouldFailSecondPage = false
        snapshotRequests = []
        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertEqual(snapshotRequests, ["<first>", "page-2"])
        XCTAssertEqual(
            viewModel.filteredProducts.compactMap(\.id).sorted(),
            ["p-1", "p-2"]
        )
        XCTAssertEqual(try cache.load(for: scope)?.changesCursor, "fresh-cursor")
    }

    func testSearchMatchesAllSyncedProductCodes() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/products/sync/snapshot") {
                return Self.ok("""
                {
                  "items": [{
                    "id": "p-1", "nombre": "Arroz", "precioVenta": 120,
                    "stock": 5, "codigoInterno": "INT-1",
                    "codigoNegocio": "NEG-1", "sku": "SKU-1"
                  }],
                  "nextPageToken": null,
                  "changesCursor": "snapshot-cursor"
                }
                """)
            }
            if path.hasSuffix("/products/sync/changes") {
                return Self.ok(#"{"changes":[],"cursor":"snapshot-cursor"}"#)
            }
            XCTFail("Ruta inesperada: \(path)")
            return Self.ok(#"{"items":[]}"#)
        }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertEqual(viewModel.filteredProducts.count, 1)
        for term in ["NEG-1", "INT-1", "SKU-1"] {
            viewModel.searchText = term
            XCTAssertEqual(
                viewModel.filteredProducts.first?.id,
                "p-1",
                "La búsqueda por \(term) debe encontrar el producto"
            )
        }
    }

    func testOlderConcurrentLoadCannotReplaceNewerCatalog() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let suspendedOldSnapshot = SuspendedHTTPResponse()
        let oldClient = makeClient()
        oldClient.setAccessToken("old-token")
        let newClient = makeClient()
        newClient.setAccessToken("new-token")
        let oldSnapshot = Self.ok("""
        {
          "items": [{
            "id": "old-product", "nombre": "Old snapshot",
            "precioVenta": 10, "stock": 1
          }],
          "nextPageToken": null,
          "changesCursor": "old-cursor"
        }
        """)
        MockURLProtocol.asyncHandler = { request in
            let path = request.url?.path ?? ""
            let authorization = request.value(forHTTPHeaderField: "Authorization")
            if path.hasSuffix("/products/sync/snapshot"), authorization == "Bearer old-token" {
                return try await suspendedOldSnapshot.waitForResponse()
            }
            if path.hasSuffix("/products/sync/snapshot"), authorization == "Bearer new-token" {
                return Self.ok("""
                {
                  "items": [{
                    "id": "new-product", "nombre": "New snapshot",
                    "precioVenta": 20, "stock": 2
                  }],
                  "nextPageToken": null,
                  "changesCursor": "new-cursor"
                }
                """)
            }
            if path.hasSuffix("/products/sync/changes") {
                let cursor = URLComponents(
                    url: request.url!,
                    resolvingAgainstBaseURL: false
                )?.queryItems?.first(where: { $0.name == "cursor" })?.value ?? "unknown"
                return Self.ok(#"{"changes":[],"cursor":"\#(cursor)"}"#)
            }
            XCTFail("Ruta inesperada: \(path)")
            return Self.ok(#"{"items":[]}"#)
        }
        let viewModel = ProductsViewModel(cache: cache)
        let oldLoad = Task {
            await viewModel.load(using: oldClient, userId: scope.userId, tenantId: scope.tenantId)
        }

        await suspendedOldSnapshot.waitUntilStarted()
        await viewModel.load(using: newClient, userId: scope.userId, tenantId: scope.tenantId)
        await suspendedOldSnapshot.release(oldSnapshot)
        await oldLoad.value

        XCTAssertEqual(viewModel.filteredProducts.compactMap(\.id), ["new-product"])
        XCTAssertEqual(
            try cache.load(for: scope)?.products.compactMap(\.id),
            ["new-product"]
        )
    }

    func testCachedCatalogKeepsAllCodesForOfflineSearch() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/products/sync/snapshot") {
                return Self.ok("""
                {
                  "items": [{
                    "id": "p-1", "nombre": "Arroz", "precioVenta": 120,
                    "stock": 5, "codigoInterno": "INT-1",
                    "codigoNegocio": "NEG-1", "sku": "SKU-1"
                  }],
                  "nextPageToken": null,
                  "changesCursor": "snapshot-cursor"
                }
                """)
            }
            if path.hasSuffix("/products/sync/changes") {
                return Self.ok(#"{"changes":[],"cursor":"snapshot-cursor"}"#)
            }
            XCTFail("Ruta inesperada: \(path)")
            return Self.ok(#"{"items":[]}"#)
        }
        await ProductsViewModel(cache: cache).load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        // Reinicio de la app sin red: solo queda el archivo en disco.
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let relaunched = ProductsViewModel(cache: cache)
        await relaunched.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertTrue(relaunched.isShowingCachedData)
        for term in ["NEG-1", "INT-1", "SKU-1"] {
            relaunched.searchText = term
            XCTAssertEqual(
                relaunched.filteredProducts.first?.id,
                "p-1",
                "Tras reiniciar, la búsqueda por \(term) debe funcionar sin red"
            )
        }
    }

    func testSnapshotPaginationLoadsAll205Products() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        func productJSON(_ index: Int) -> String {
            "{\"id\":\"p-\(index)\",\"nombre\":\"Producto \(index)\","
                + "\"precioVenta\":10,\"stock\":1}"
        }
        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/products/sync/snapshot") {
                let pageToken = URLComponents(
                    url: request.url!,
                    resolvingAgainstBaseURL: false
                )?.queryItems?.first(where: { $0.name == "pageToken" })?.value
                if pageToken == nil {
                    let items = (1...200).map(productJSON).joined(separator: ",")
                    return Self.ok("""
                    {"items":[\(items)],"nextPageToken":"page-2","changesCursor":"cursor-205"}
                    """)
                }
                let items = (201...205).map(productJSON).joined(separator: ",")
                return Self.ok("""
                {"items":[\(items)],"nextPageToken":null,"changesCursor":"cursor-205"}
                """)
            }
            if path.hasSuffix("/products/sync/changes") {
                return Self.ok(#"{"changes":[],"cursor":"cursor-205"}"#)
            }
            XCTFail("Ruta inesperada: \(path)")
            return Self.ok(#"{"items":[]}"#)
        }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertEqual(viewModel.filteredProducts.count, 205)
        XCTAssertEqual(try cache.load(for: scope)?.products.count, 205)
        XCTAssertEqual(try cache.load(for: scope)?.changesCursor, "cursor-205")
    }

    func testOfflineWithoutCacheEndsInRecoverableError() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: "user-1",
            tenantId: "tenant-1"
        )

        guard case .failed(let message) = viewModel.state else {
            return XCTFail("Sin caché y sin red el estado debe ser .failed")
        }
        XCTAssertFalse(message.isEmpty)
        XCTAssertFalse(viewModel.isShowingCachedData)
        XCTAssertNil(viewModel.lastUpdatedAt)
    }

    func testIncrementalSyncFailureKeepsCachedCatalog() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let cachedProduct = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-cached","nombre":"Arroz en caché"}"#.data(using: .utf8)!
        )
        let fetchedAt = Date(timeIntervalSince1970: 1_800_000_000)
        try cache.save(
            CachedProductCatalog(
                products: [cachedProduct],
                fetchedAt: fetchedAt,
                changesCursor: "cursor-vigente"
            ),
            for: scope
        )
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let viewModel = ProductsViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        XCTAssertEqual(viewModel.filteredProducts, [cachedProduct])
        XCTAssertTrue(viewModel.isShowingCachedData)
        XCTAssertEqual(viewModel.lastUpdatedAt, fetchedAt)
        XCTAssertEqual(try cache.load(for: scope)?.changesCursor, "cursor-vigente")
    }

    func testGetById() async throws {
        MockURLProtocol.handler = { request in
            XCTAssertTrue(request.url?.absoluteString.hasSuffix("/api/mobile/v1/products/p-9") ?? false)
            return Self.ok(#"{"id": "p-9", "nombre": "Detalle"}"#)
        }

        let product = try await ProductsService(client: makeClient()).getById("p-9")
        XCTAssertEqual(product.nombre, "Detalle")
    }

    func testStockConstruyeQuery() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": []}"#)
        }

        _ = try await ProductsService(client: makeClient()).stock(
            ubicacionId: "u-1",
            tipoUbicacion: .almacen,
            includeZero: true
        )

        let url = captured?.url?.absoluteString ?? ""
        XCTAssertTrue(url.hasPrefix("https://api.test.com/api/mobile/v1/products/stock?"))
        XCTAssertTrue(url.contains("ubicacionId=u-1"))
        XCTAssertTrue(url.contains("tipoUbicacion=almacen"))
        XCTAssertTrue(url.contains("includeZero=true"))
    }

    func testError401PropagaUnauthorized() async {
        MockURLProtocol.handler = { _ in
            let response = HTTPURLResponse(
                url: URL(string: "https://api.test.com")!,
                statusCode: 401,
                httpVersion: nil,
                headerFields: nil
            )!
            return (response, Data())
        }
        // Sin refresh token en Keychain el refresh falla y expira la sesión.
        TokenStore.deleteRefreshToken()

        do {
            _ = try await ProductsService(client: makeClient()).list()
            XCTFail("Debió lanzar")
        } catch let error as APIError {
            XCTAssertEqual(error, .unauthorized)
        } catch {
            XCTFail("Error inesperado: \(error)")
        }
    }
}
