import XCTest
@testable import FinanceMDM

@MainActor
final class APIClientSessionTests: XCTestCase {
    /// Cuerpo mínimo para exercising un POST.
    private struct EmptyBody: Encodable {}

    /// Cuenta cuántas veces expiró la sesión.
    private final class ExpirationCounter: @unchecked Sendable {
        private let lock = NSLock()
        private var value = 0

        func record() {
            lock.lock()
            value += 1
            lock.unlock()
        }

        var count: Int {
            lock.lock()
            defer { lock.unlock() }
            return value
        }
    }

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

    func testForbiddenDoesNotExpireSession() async {
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("access-token")
        var didExpire = false
        client.onSessionExpired = { didExpire = true }
        MockURLProtocol.handler = { _ in
            Self.status(403, #"{"message":"Plan insuficiente"}"#)
        }

        do {
            let _: Product = try await client.request(Endpoint(path: "/products/p-1"))
            XCTFail("Debió lanzar forbidden")
        } catch let error as APIError {
            XCTAssertEqual(error, .forbidden(message: "Plan insuficiente"))
        } catch {
            XCTFail("Error inesperado: \(error)")
        }

        XCTAssertFalse(didExpire)
        XCTAssertEqual(tokens.token, "refresh-token")
    }

    func testRefreshServerFailureDoesNotRetryRotationAutomatically() async throws {
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("access-token")
        let lock = NSLock()
        var refreshCount = 0
        MockURLProtocol.handler = { request in
            if request.url?.path.hasSuffix("/auth/refresh") == true {
                lock.lock()
                refreshCount += 1
                lock.unlock()
                return Self.status(503, #"{"message":"Temporal"}"#)
            }
            return Self.status(401, #"{"message":"expired"}"#)
        }

        do {
            let _: Product = try await client.request(Endpoint(path: "/products/p-1"))
            XCTFail("Se esperaba un error temporal")
        } catch let error as APIError {
            // El 401 impide el respaldo offline, aunque la renovación fallara
            // por un error temporal del servidor.
            guard case let .refreshUnavailable(reason, statusCode) = error else {
                return XCTFail("Se esperaba refreshUnavailable, llegó \(error)")
            }
            XCTAssertEqual(reason, "Temporal")
            XCTAssertEqual(statusCode, 503)
            XCTAssertFalse(error.allowsOfflineFallback)
        } catch {
            XCTFail("Error inesperado: \(error)")
        }
        lock.lock()
        let observedCount = refreshCount
        lock.unlock()
        XCTAssertEqual(observedCount, 1, "No se debe repetir una rotación fallida")
        XCTAssertEqual(tokens.token, "refresh-token")
    }

    func testRefreshNetworkErrorKeepsSessionButDisablesOfflineFallback() async throws {
        // El recurso protegido respondió 401 y /auth/refresh falló por red.
        // La sesión y el refresh token se conservan, pero el error NO habilita
        // el respaldo offline: el origen de la petición fue un 401.
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("access-token")
        var didExpire = false
        client.onSessionExpired = { didExpire = true }

        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/auth/refresh") {
                throw URLError(.notConnectedToInternet)
            }
            return Self.status(401, #"{"message":"Sesión expirada"}"#)
        }

        do {
            let _: Product = try await client.request(
                Endpoint(path: "/products/p-1", maxRetries: 0)
            )
            XCTFail("Debió lanzar un error de renovación")
        } catch let error as APIError {
            guard case let .refreshUnavailable(reason, statusCode) = error else {
                return XCTFail("Se esperaba refreshUnavailable, llegó \(error)")
            }
            XCTAssertNil(statusCode, "Un fallo de red no tiene código de servidor")
            XCTAssertFalse(error.allowsOfflineFallback, "Un 401 no debe permitir el respaldo con la caché")
            XCTAssertFalse(didExpire, "La sesión no debe expirar ante un fallo temporal de refresh")
            XCTAssertEqual(tokens.token, "refresh-token", "El refresh token debe preservarse")
            XCTAssertFalse(reason.isEmpty)
        } catch {
            XCTFail("Error inesperado: \(error)")
        }
    }

    func testRefreshedRequestStillUnauthorizedExpiresSession() async throws {
        // El recurso responde 401, el refresh funciona, pero la petición
        // reintentada vuelve a recibir 401: la sesión ya no es recuperable y
        // debe expirarse una sola vez.
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("access-token")
        let expirationCounter = ExpirationCounter()
        client.onSessionExpired = { expirationCounter.record() }

        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/auth/refresh") {
                return Self.status(
                    200,
                    #"{"accessToken":{"token":"new-access","expiresInSeconds":3600},"refreshToken":{"token":"new-refresh","expiresInSeconds":3600}}"#
                )
            }
            return Self.status(401, #"{"message":"Sesión expirada"}"#)
        }

        do {
            let _: Product = try await client.request(
                Endpoint(path: "/products/p-1", maxRetries: 0)
            )
            XCTFail("Debió lanzar unauthorized")
        } catch let error as APIError {
            XCTAssertEqual(error, .unauthorized)
        } catch {
            XCTFail("Error inesperado: \(error)")
        }

        XCTAssertEqual(expirationCounter.count, 1, "La sesión debe expirar una sola vez")
        XCTAssertNil(tokens.token, "El refresh token debe eliminarse al expirar la sesión")
    }

    func testPostIsNotRetriedAutomatically() async throws {
        // Un POST puede crear un duplicado si el servidor ya aplicó la
        // escritura y se perdió la respuesta: no se reintenta solo.
        let client = makeClient(tokenStore: makeRefreshTokens())
        client.setAccessToken("access-token")
        let lock = NSLock()
        var attempts = 0
        MockURLProtocol.handler = { _ in
            lock.lock()
            attempts += 1
            lock.unlock()
            throw URLError(.notConnectedToInternet)
        }

        do {
            let _: Product = try await client.request(
                Endpoint(path: "/ventas", method: .post, body: EmptyBody())
            )
            XCTFail("Debió lanzar un error de red")
        } catch let error as APIError {
            guard case .network = error else {
                return XCTFail("Se esperaba un error de red, llegó \(error)")
            }
        } catch {
            XCTFail("Error inesperado: \(error)")
        }

        lock.lock()
        let observed = attempts
        lock.unlock()
        XCTAssertEqual(observed, 1, "Un POST no debe reintentarse automáticamente")
    }

    func testNotFoundIsNotRetried() async throws {
        let client = makeClient(tokenStore: makeRefreshTokens())
        client.setAccessToken("access-token")
        let lock = NSLock()
        var attempts = 0
        MockURLProtocol.handler = { _ in
            lock.lock()
            attempts += 1
            lock.unlock()
            return Self.status(404, #"{"message":"No existe"}"#)
        }

        do {
            let _: Product = try await client.request(Endpoint(path: "/products/p-404"))
            XCTFail("Debió lanzar un error de servidor")
        } catch let error as APIError {
            guard case .server(let statusCode, _) = error else {
                return XCTFail("Se esperaba server, llegó \(error)")
            }
            XCTAssertEqual(statusCode, 404)
        } catch {
            XCTFail("Error inesperado: \(error)")
        }

        lock.lock()
        let observed = attempts
        lock.unlock()
        XCTAssertEqual(observed, 1, "Un 404 no debe reintentarse")
    }

    func testRestoreSessionKeepsCatalogOnForbidden() async throws {
        let directoryURL = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directoryURL) }
        let cache = FileProductCatalogCache(directoryURL: directoryURL)
        let scope = ProductCatalogCacheScope(
            apiBaseURL: URL(string: "https://api.test.com")!,
            userId: "user-1",
            tenantId: "tenant-1"
        )
        let product = try JSONDecoder.tcp.decode(
            Product.self,
            from: #"{"id":"p-1","nombre":"Arroz"}"#.data(using: .utf8)!
        )
        try cache.save(
            CachedProductCatalog(
                products: [product],
                fetchedAt: Date(timeIntervalSince1970: 1_800_000_000)
            ),
            for: scope
        )
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("access-token")
        MockURLProtocol.handler = { _ in
            Self.status(403, #"{"message":"Sin permiso para este recurso"}"#)
        }
        let manager = SessionManager(client: client, cache: cache, tokenStore: tokens)

        await manager.restoreSession()

        XCTAssertFalse(manager.isAuthenticated)
        XCTAssertNotNil(try cache.load(for: scope))
        XCTAssertEqual(tokens.token, "refresh-token")
    }

    private func makeClient(tokenStore: any RefreshTokenStoring) -> APIClient {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [MockURLProtocol.self]
        return APIClient(
            urlSession: URLSession(configuration: config),
            tokenStore: tokenStore
        )
    }

    private nonisolated static func status(
        _ statusCode: Int,
        _ body: String
    ) -> (HTTPURLResponse, Data) {
        let response = HTTPURLResponse(
            url: URL(string: "https://api.test.com")!,
            statusCode: statusCode,
            httpVersion: nil,
            headerFields: nil
        )!
        return (response, Data(body.utf8))
    }

    func testConcurrent401ShareSingleRefresh() async throws {
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("access-token")
        var didExpire = false
        client.onSessionExpired = { didExpire = true }

        let refreshCounter = RefreshCallCounter()
        let productCounter = ProductCallCounter()
        let suspended = SuspendedRefreshResponse()
        let joined = expectation(description: "La segunda petición se unió al refresh en curso")
        client.onSharedRefreshWait = { joined.fulfill() }

        MockURLProtocol.asyncHandler = { request in
            let path = request.url?.path ?? ""
            if path.contains("/auth/refresh") {
                _ = await refreshCounter.increment()
                return try await suspended.waitForResponse()
            }
            if path.contains("/products/") {
                let count = await productCounter.increment(for: path)
                if count == 1 {
                    return Self.status(401, #"{"message":"Sesión expirada"}"#)
                }
                if path.contains("/p-1") {
                    return Self.status(200, #"{"id":"p-1","nombre":"Arroz"}"#)
                }
                return Self.status(200, #"{"id":"p-2","nombre":"Frijol"}"#)
            }
            return Self.status(404, #"{"message":"No encontrado"}"#)
        }

        let result1 = Task<Product, Error> {
            try await client.request(Endpoint(path: "/products/p-1", maxRetries: 0))
        }
        await suspended.waitUntilStarted()
        let result2 = Task<Product, Error> {
            try await client.request(Endpoint(path: "/products/p-2", maxRetries: 0))
        }
        await fulfillment(of: [joined], timeout: 5)
        await suspended.release(Self.status(
            200,
            #"{"accessToken":{"token":"new-access","expiresInSeconds":3600},"refreshToken":{"token":"new-refresh","expiresInSeconds":3600}}"#
        ))

        let p1 = try await result1.value
        let p2 = try await result2.value
        let refreshCount = await refreshCounter.current

        XCTAssertEqual(p1.id, "p-1")
        XCTAssertEqual(p2.id, "p-2")
        XCTAssertEqual(refreshCount, 1, "Solo una renovación para dos pedidos concurrentes")
        XCTAssertFalse(didExpire, "La sesión no debe expirar ante refresh compartido")
        XCTAssertEqual(tokens.token, "new-refresh", "El refresh token se actualizó tras la renovación")
    }

    func testConcurrent401ShareTemporaryRefreshFailure() async throws {
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("access-token")
        var didExpire = false
        client.onSessionExpired = { didExpire = true }

        let refreshCounter = RefreshCallCounter()
        let productCounter = ProductCallCounter()
        let suspended = SuspendedRefreshResponse()
        let joined = expectation(description: "La segunda petición se unió al refresh en curso")
        client.onSharedRefreshWait = { joined.fulfill() }
        MockURLProtocol.asyncHandler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/auth/refresh") {
                _ = await refreshCounter.increment()
                return try await suspended.waitForResponse()
            }
            if path.contains("/products/") {
                _ = await productCounter.increment(for: path)
                return Self.status(401, #"{"message":"Sesión expirada"}"#)
            }
            return Self.status(404, #"{"message":"No encontrado"}"#)
        }

        let first = Task<Product, Error> {
            try await client.request(Endpoint(path: "/products/p-1", maxRetries: 0))
        }
        await suspended.waitUntilStarted()
        let second = Task<Product, Error> {
            try await client.request(Endpoint(path: "/products/p-2", maxRetries: 0))
        }
        await fulfillment(of: [joined], timeout: 5)
        await suspended.release(Self.status(503, #"{"message":"Temporal"}"#))

        let firstResult = await first.result
        let secondResult = await second.result
        let refreshCount = await refreshCounter.current
        for result in [firstResult, secondResult] {
            guard case let .failure(error) = result,
                  let apiError = error as? APIError else {
                XCTFail("Ambas peticiones deben propagar el error temporal")
                continue
            }
            guard case let .refreshUnavailable(reason, statusCode) = apiError else {
                XCTFail("Se esperaba refreshUnavailable, llegó \(apiError)")
                continue
            }
            XCTAssertEqual(reason, "Temporal")
            XCTAssertEqual(statusCode, 503)
            XCTAssertFalse(apiError.allowsOfflineFallback)
        }
        XCTAssertEqual(refreshCount, 1, "Ambas peticiones deben compartir un solo refresh")
        XCTAssertFalse(didExpire, "Un fallo temporal no debe expirar la sesión")
        XCTAssertEqual(tokens.token, "refresh-token", "Debe conservarse el refresh token")
    }

    func testLateOldRefreshDoesNotClearNewRefreshFlight() async throws {
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("old-access")

        let refreshCounter = RefreshCallCounter()
        let productCounter = ProductCallCounter()
        let oldRefresh = SuspendedRefreshResponse()
        let newRefresh = SuspendedRefreshResponse()
        let joined = expectation(description: "La segunda petición se unió al refresh nuevo")
        client.onSharedRefreshWait = { joined.fulfill() }
        MockURLProtocol.asyncHandler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/auth/refresh") {
                let count = await refreshCounter.increment()
                if count == 1 {
                    return try await oldRefresh.waitForResponse()
                }
                return try await newRefresh.waitForResponse()
            }
            if path.contains("/products/") {
                let count = await productCounter.increment(for: path)
                if count == 1 {
                    return Self.status(401, #"{"message":"Sesión expirada"}"#)
                }
                return Self.status(
                    200,
                    path.contains("p-old")
                        ? #"{"id":"p-old","nombre":"Antiguo"}"#
                        : #"{"id":"p-new","nombre":"Nuevo"}"#
                )
            }
            return Self.status(404, #"{"message":"No encontrado"}"#)
        }

        let staleRequest = Task<Product, Error> {
            try await client.request(Endpoint(path: "/products/p-old", maxRetries: 0))
        }
        await oldRefresh.waitUntilStarted()

        client.setAccessToken("new-access")
        tokens.saveRefreshToken("new-refresh")
        let currentRequest = Task<Product, Error> {
            try await client.request(Endpoint(path: "/products/p-new", maxRetries: 0))
        }
        await newRefresh.waitUntilStarted()

        await oldRefresh.release(Self.status(
            200,
            #"{"accessToken":{"token":"stale-access","expiresInSeconds":3600},"refreshToken":{"token":"stale-rotated","expiresInSeconds":3600}}"#
        ))
        do {
            _ = try await staleRequest.value
            XCTFail("La petición de la generación anterior debe cancelarse")
        } catch is CancellationError {
        } catch {
            XCTFail("Error inesperado: \(error)")
        }

        let secondCurrentRequest = Task<Product, Error> {
            try await client.request(Endpoint(path: "/products/p-new-2", maxRetries: 0))
        }
        await fulfillment(of: [joined], timeout: 5)
        let countBeforeRelease = await refreshCounter.current
        XCTAssertEqual(countBeforeRelease, 2, "El refresh antiguo no debe crear un tercero")

        await newRefresh.release(Self.status(
            200,
            #"{"accessToken":{"token":"rotated-access","expiresInSeconds":3600},"refreshToken":{"token":"rotated-refresh","expiresInSeconds":3600}}"#
        ))
        let current = try await currentRequest.value
        let secondCurrent = try await secondCurrentRequest.value
        let finalRefreshCount = await refreshCounter.current

        XCTAssertEqual(current.id, "p-new")
        XCTAssertEqual(secondCurrent.id, "p-new")
        XCTAssertEqual(finalRefreshCount, 2)
        XCTAssertEqual(tokens.token, "rotated-refresh")
    }

    func testClearCredentialsDuringInflightRefreshDoesNotRestoreToken() async throws {
        // RED 3: credenciales limpiadas mientras el refresh está en vuelo.
        // Una respuesta tardía no debe restaurar el access token ni el refresh token.
        let tokens = makeRefreshTokens()
        let client = makeClient(tokenStore: tokens)
        client.setAccessToken("old-access-token")
        var didExpire = false
        client.onSessionExpired = { didExpire = true }

        let suspended = SuspendedRefreshResponse()
        var authHeaders: [String] = []

        MockURLProtocol.asyncHandler = { request in
            let path = request.url?.path ?? ""
            if path.contains("/auth/refresh") {
                return try await suspended.waitForResponse()
            }
            if path.contains("/products/p-1") {
                authHeaders.append(request.value(forHTTPHeaderField: "Authorization") ?? "")
                if authHeaders.count == 1 {
                    return Self.status(401, #"{"message":"Sesión expirada"}"#)
                }
                return Self.status(200, #"{"id":"p-1","nombre":"Arroz"}"#)
            }
            return Self.status(404, #"{"message":"No encontrado"}"#)
        }

        let requestTask = Task<Product, Error> {
            try await client.request(Endpoint(path: "/products/p-1", maxRetries: 0))
        }

        try await suspended.waitUntilStarted()

        // Limpiar credenciales mientras el refresh está en vuelo
        client.clearCredentials()

        // Liberar el refresh con tokens nuevos
        await suspended.release(Self.status(
            200,
            #"{"accessToken":{"token":"new-access","expiresInSeconds":3600},"refreshToken":{"token":"new-refresh","expiresInSeconds":3600}}"#
        ))

        do {
            let _: Product = try await requestTask.value
            XCTFail("Una petición obsoleta no debe completarse")
        } catch is CancellationError {
            // El cambio de generación cancela la petición sin expirar otra sesión.
        } catch {
            XCTFail("Error inesperado: \(error)")
        }

        XCTAssertEqual(authHeaders.count, 1, "Solo la petición original; no hay reintento tras borrar credenciales")
        XCTAssertEqual(authHeaders.first, "Bearer old-access-token", "La petición original usó el token previo")
        XCTAssertFalse(didExpire, "La sesión no debe expirar ante clearCredentials durante refresh")
        XCTAssertNil(tokens.token, "El refresh token no debe restaurarse tras clearCredentials")
    }
}

private actor RefreshCallCounter {
    private var value = 0
    func increment() -> Int { value += 1; return value }
    var current: Int { value }
}

private actor ProductCallCounter {
    private var counts: [String: Int] = [:]
    func increment(for path: String) -> Int {
        let newValue = (counts[path] ?? 0) + 1
        counts[path] = newValue
        return newValue
    }
}

private actor SuspendedRefreshResponse {
    private var continuations: [CheckedContinuation<(HTTPURLResponse, Data), Error>] = []
    private var startedContinuation: CheckedContinuation<Void, Never>?
    private var hasStarted = false
    private var releasedResponse: (HTTPURLResponse, Data)?

    func waitForResponse() async throws -> (HTTPURLResponse, Data) {
        hasStarted = true
        startedContinuation?.resume()
        startedContinuation = nil
        if let releasedResponse { return releasedResponse }
        return try await withCheckedThrowingContinuation {
            continuations.append($0)
        }
    }

    func waitUntilStarted() async {
        guard !hasStarted else { return }
        await withCheckedContinuation { startedContinuation = $0 }
    }

    func release(_ response: (HTTPURLResponse, Data)) {
        releasedResponse = response
        let waitingContinuations = continuations
        continuations.removeAll()
        for continuation in waitingContinuations {
            continuation.resume(returning: response)
        }
    }
}
