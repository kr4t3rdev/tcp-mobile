import XCTest
@testable import FinanceMDM

@MainActor
final class ProductDetailTests: XCTestCase {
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

    func testDetailFallsBackToCachedCatalogWhenNetworkUnavailable() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = try seedCatalog(in: cache)
        MockURLProtocol.handler = { _ in
            throw URLError(.notConnectedToInternet)
        }
        let viewModel = ProductDetailViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            productId: "p-1",
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        guard case .loaded(let product, _) = viewModel.state else {
            return XCTFail("Se esperaba el producto cacheado, fue \(viewModel.state)")
        }
        XCTAssertEqual(product.id, "p-1")
        XCTAssertEqual(product.nombre, "Arroz")
        XCTAssertEqual(product.precio, 120)
        XCTAssertTrue(viewModel.isShowingCachedData)
    }

    func testRetryWithoutCurrentContextDoesNotReusePreviousAccount() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = try seedCatalog(in: cache)
        let viewModel = ProductDetailViewModel(cache: cache)
        let client = makeClient()
        MockURLProtocol.handler = { _ in Self.status(403) }

        await viewModel.load(using: client, productId: "p-1",
                             userId: scope.userId, tenantId: scope.tenantId)
        guard case .failed = viewModel.state else {
            return XCTFail("La primera carga debe fallar sin usar caché")
        }

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        await viewModel.load(using: client, productId: "p-1", userId: "", tenantId: nil)

        guard case .failed = viewModel.state else {
            return XCTFail("Un contexto ausente no debe recuperar datos de la cuenta anterior")
        }
        XCTAssertFalse(viewModel.isShowingCachedData)
        XCTAssertNil(viewModel.lastUpdatedAt)
    }

    func testDetailDoesNotFallBackToCacheOnForbidden() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = try seedCatalog(in: cache)
        MockURLProtocol.handler = { _ in Self.status(403) }
        let viewModel = ProductDetailViewModel(cache: cache)

        await viewModel.load(using: makeClient(), productId: "p-1",
                             userId: scope.userId, tenantId: scope.tenantId)

        guard case .failed = viewModel.state else {
            return XCTFail("403 no debe mostrar datos cacheados")
        }
        XCTAssertFalse(viewModel.isShowingCachedData)
        XCTAssertNil(viewModel.lastUpdatedAt)
        XCTAssertNotNil(try cache.load(for: scope))
    }

    func testDetailDoesNotFallBackToCacheOnUnauthorized() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        _ = try seedCatalog(in: cache)
        MockURLProtocol.handler = { _ in
            Self.status(401)
        }
        let viewModel = ProductDetailViewModel(cache: cache)

        await viewModel.load(
            using: makeClient(),
            productId: "p-1",
            userId: "user-1",
            tenantId: "tenant-1"
        )

        guard case .failed = viewModel.state else {
            return XCTFail("Se esperaba estado failed, fue \(viewModel.state)")
        }
        XCTAssertFalse(viewModel.isShowingCachedData)
    }

    func testDetailRetryWithCurrentContextUsesCachedCatalog() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = try seedCatalog(in: cache)
        let viewModel = ProductDetailViewModel(cache: cache)

        // El rechazo inicial no permite usar caché.
        MockURLProtocol.handler = { _ in Self.status(403) }
        await viewModel.load(
            using: makeClient(),
            productId: "p-1",
            userId: scope.userId,
            tenantId: scope.tenantId
        )
        guard case .failed = viewModel.state else {
            return XCTFail("Carga inicial debe fallar sin usar caché")
        }

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        await viewModel.load(
            using: makeClient(),
            productId: "p-1",
            userId: scope.userId,
            tenantId: scope.tenantId
        )

        // Debería seguir mostrando el producto cacheado
        guard case .loaded(let product, _) = viewModel.state else {
            return XCTFail("Reintentar con contexto vigente debería usar caché, fue \(viewModel.state)")
        }
        XCTAssertEqual(product.id, "p-1")
        XCTAssertTrue(viewModel.isShowingCachedData)
        XCTAssertEqual(viewModel.lastUpdatedAt, Date(timeIntervalSince1970: 1_800_000_000))
    }

    private func makeClient() -> APIClient {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [MockURLProtocol.self]
        let client = APIClient(
            urlSession: URLSession(configuration: config),
            tokenStore: InMemoryRefreshTokenStore()
        )
        client.setAccessToken("test-token")
        return client
    }

    private func seedCatalog(
        in cache: FileProductCatalogCache
    ) throws -> ProductCatalogCacheScope {
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let product = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-1","nombre":"Arroz","precioVenta":120,"stock":5}"#
                .data(using: .utf8)!
        )
        try cache.save(
            CachedProductCatalog(
                products: [product],
                fetchedAt: Date(timeIntervalSince1970: 1_800_000_000),
                changesCursor: "c1"
            ),
            for: scope
        )
        return scope
    }

    private nonisolated static func status(
        _ statusCode: Int
    ) -> (HTTPURLResponse, Data) {
        let response = HTTPURLResponse(
            url: URL(string: "https://api.test.com")!,
            statusCode: statusCode,
            httpVersion: nil,
            headerFields: nil
        )!
        return (response, Data(#"{"message":"error"}"#.utf8))
    }
}
