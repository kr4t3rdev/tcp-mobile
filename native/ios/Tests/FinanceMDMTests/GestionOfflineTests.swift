import XCTest
@testable import FinanceMDM

/// Cubre el respaldo offline de las pantallas de Gestión: el cuerpo JSON que
/// devuelve cada servicio debe guardarse y reutilizarse solo ante fallos
/// temporales, nunca ante un 401.
@MainActor
final class GestionOfflineTests: XCTestCase {
    private var directoryURL: URL!
    private let baseURLDefaultsKey = "financemdm.apiBaseURL"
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
        // El APIClient exige una base configurada para construir peticiones.
        previousBaseURL = UserDefaults.standard.string(forKey: baseURLDefaultsKey)
        UserDefaults.standard.set("https://api.example.com", forKey: baseURLDefaultsKey)
    }

    override func tearDown() {
        if let directoryURL {
            try? FileManager.default.removeItem(at: directoryURL)
        }
        if let previousBaseURL {
            UserDefaults.standard.set(previousBaseURL, forKey: baseURLDefaultsKey)
        } else {
            UserDefaults.standard.removeObject(forKey: baseURLDefaultsKey)
        }
        MockURLProtocol.handler = nil
        MockURLProtocol.asyncHandler = nil
        super.tearDown()
    }

    private func makeClient() -> APIClient {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [MockURLProtocol.self]
        let client = APIClient(urlSession: URLSession(configuration: configuration))
        client.setAccessToken("test-token")
        return client
    }

    private func cache() -> FileOfflineResponseCache {
        FileOfflineResponseCache(directoryURL: directoryURL)
    }

    private func respond(_ json: String, status: Int = 200) -> (HTTPURLResponse, Data) {
        let response = HTTPURLResponse(
            url: URL(string: "https://api.example.com")!,
            statusCode: status,
            httpVersion: nil,
            headerFields: nil
        )!
        return (response, Data(json.utf8))
    }

    private func failWithNetwork() -> (HTTPURLResponse, Data) {
        fatalError("unreachable")
    }

    // MARK: - Listados

    func testWarehousesListCachesAndFallsBack() async throws {
        let service = WarehousesService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"almacenId":"wh-1","nombre":"Central"}]}"#)
        }
        let fresh = try await service.listCached(scope: scope)
        XCTAssertFalse(fresh.isFromCache)
        XCTAssertEqual(fresh.value.map(\.almacenId), ["wh-1"])

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.listCached(scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.map(\.nombre), ["Central"])
        XCTAssertLessThan(abs(offline.fetchedAt.timeIntervalSinceNow), 60)
    }

    func testProvidersListCachesAndFallsBack() async throws {
        let service = ProvidersService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"vendorId":"prov-1","nombre":"Distribuidora"}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.listCached(scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.map(\.vendorId), ["prov-1"])
    }

    func testUnitsListCachesAndFallsBack() async throws {
        let service = UnitsService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"unidadId":"u-1","nombre":"Caja","simbolo":"cj"}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.listCached(scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.first?.simbolo, "cj")
    }

    func testCategoriasListCachesAndFallsBack() async throws {
        let service = CategoriasService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"categoryId":"cat-1","nombre":"Bebidas"}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.listCached(scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.map(\.categoryId), ["cat-1"])
    }

    func testListasPreciosListCachesAndFallsBack() async throws {
        let service = ListasPreciosService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"listaId":"lp-1","nombre":"General","esDefault":true}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.listCached(scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.first?.nombre, "General")
        XCTAssertEqual(offline.value.first?.esDefault, true)
    }

    func testPuntosVentaListCachesAndFallsBack() async throws {
        let service = PuntosVentaService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"pvId":"pv-1","nombre":"Caja 1"}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.listCached(scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.map(\.pvId), ["pv-1"])
    }

    // MARK: - Detalles

    func testCategoriaDetailUsesWrapperAndFallsBack() async throws {
        let service = CategoriasService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"categoria":{"categoryId":"cat-1","nombre":"Bebidas"}}"#)
        }
        let fresh = try await service.getCached("cat-1", scope: scope)
        XCTAssertEqual(fresh.value.nombre, "Bebidas")

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.getCached("cat-1", scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.categoryId, "cat-1")
    }

    func testListaPrecioDetailCachesPricesAndFallsBack() async throws {
        let service = ListasPreciosService(client: makeClient())
        let json = #"{"listaPrecio":{"listaId":"lp-1","nombre":"General","esDefault":true,"precios":[{"productoId":"p-1","productoNombre":"Arroz","precio":12.5}]}}"#
        MockURLProtocol.handler = { _ in self.respond(json) }
        _ = try await service.getCached("lp-1", scope: scope)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.getCached("lp-1", scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.precios?.first?.precio, 12.5)
    }

    func testPuntoVentaDetailCachesAndFallsBack() async throws {
        let service = PuntosVentaService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"puntoVenta":{"pvId":"pv-1","nombre":"Caja 1"}}"#)
        }
        _ = try await service.getCached("pv-1", scope: scope)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.getCached("pv-1", scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.nombre, "Caja 1")
    }

    func testWarehouseAndProviderDetailsUsePlainEntity() async throws {
        let warehouses = WarehousesService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"almacenId":"wh-1","nombre":"Central"}"#)
        }
        let warehouse = try await warehouses.getCached("wh-1", scope: scope)
        XCTAssertEqual(warehouse.value.nombre, "Central")

        let providers = ProvidersService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"vendorId":"prov-1","nombre":"Distribuidora"}"#)
        }
        let provider = try await providers.getCached("prov-1", scope: scope)
        XCTAssertEqual(provider.value.nombre, "Distribuidora")
    }

    // MARK: - Detalles nunca abiertos online

    /// Si solo se cacheó la lista, abrir una fila sin conexión debe mostrar su
    /// detalle derivado de la lista en lugar de fallar.
    func testUnvisitedDetailsFallBackToCachedLists() async throws {
        let categorias = CategoriasService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"categoryId":"cat-1","nombre":"Bebidas"}]}"#)
        }
        _ = try await categorias.listCached(scope: scope)
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let categoria = try await categorias.getCached("cat-1", scope: scope)
        XCTAssertTrue(categoria.isFromCache)
        XCTAssertEqual(categoria.value.nombre, "Bebidas")

        let warehouses = WarehousesService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"almacenId":"wh-1","nombre":"Central"}]}"#)
        }
        _ = try await warehouses.listCached(scope: scope)
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let almacen = try await warehouses.getCached("wh-1", scope: scope)
        XCTAssertTrue(almacen.isFromCache)
        XCTAssertEqual(almacen.value.nombre, "Central")

        let providers = ProvidersService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"vendorId":"prov-1","nombre":"Distribuidora"}]}"#)
        }
        _ = try await providers.listCached(scope: scope)
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let proveedor = try await providers.getCached("prov-1", scope: scope)
        XCTAssertTrue(proveedor.isFromCache)
        XCTAssertEqual(proveedor.value.nombre, "Distribuidora")

        let listas = ListasPreciosService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"listaId":"lp-1","nombre":"General","esDefault":true}]}"#)
        }
        _ = try await listas.listCached(scope: scope)
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let lista = try await listas.getCached("lp-1", scope: scope)
        XCTAssertTrue(lista.isFromCache)
        XCTAssertEqual(lista.value.nombre, "General")

        let puntos = PuntosVentaService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"pvId":"pv-1","nombre":"Caja 1"}]}"#)
        }
        _ = try await puntos.listCached(scope: scope)
        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let punto = try await puntos.getCached("pv-1", scope: scope)
        XCTAssertTrue(punto.isFromCache)
        XCTAssertEqual(punto.value.nombre, "Caja 1")
    }

    /// Una fila que no está en la lista cacheada sigue fallando: no se inventa
    /// contenido ante un identificador desconocido.
    func testUnknownDetailStillThrowsWhenListIsCached() async throws {
        let service = CategoriasService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"categoryId":"cat-1","nombre":"Bebidas"}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        do {
            _ = try await service.getCached("cat-404", scope: scope)
            XCTFail("Un id ausente en la lista no debe devolver datos")
        } catch let error as APIError {
            guard case .network = error else {
                return XCTFail("Se esperaba un error de red, llegó \(error)")
            }
        }
    }

    // MARK: - Stock

    func testStockCachesIncludeZeroQueryAndFallsBack() async throws {
        let service = ProductsService(client: makeClient())
        var requestedURL: URL?
        MockURLProtocol.handler = { request in
            requestedURL = request.url
            return self.respond(#"{"items":[{"id":"p-1","nombre":"Arroz","stock":5}]}"#)
        }
        let fresh = try await service.stockCached(includeZero: true, scope: scope)
        XCTAssertFalse(fresh.isFromCache)
        XCTAssertEqual(requestedURL?.query?.contains("includeZero=true"), true)

        MockURLProtocol.handler = { _ in throw URLError(.notConnectedToInternet) }
        let offline = try await service.stockCached(includeZero: true, scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.first?.stock, 5)
    }

    // MARK: - Seguridad

    func testUnauthorizedDoesNotUseCachedData() async throws {
        let service = WarehousesService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"almacenId":"wh-1","nombre":"Central"}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { _ in
            self.respond(#"{"message":"no autorizado"}"#, status: 401)
        }
        do {
            _ = try await service.listCached(scope: scope)
            XCTFail("Un 401 no debe devolver almacenes cacheados")
        } catch let error as APIError {
            guard case .unauthorized = error else {
                return XCTFail("Se esperaba unauthorized, llegó \(error)")
            }
        }
    }

    func testUnauthorizedWithFailedRefreshDoesNotUseCachedData() async throws {
        // El recurso responde 401 y la renovación falla por red: el origen fue
        // un 401, así que la caché no debe mostrarse aunque la sesión se
        // conserve para un reintento posterior.
        let tokens = makeRefreshTokens()
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [MockURLProtocol.self]
        let client = APIClient(
            urlSession: URLSession(configuration: configuration),
            tokenStore: tokens
        )
        client.setAccessToken("test-token")
        let service = WarehousesService(client: client)

        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"almacenId":"wh-1","nombre":"Central"}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { request in
            let path = request.url?.path ?? ""
            if path.hasSuffix("/auth/refresh") {
                throw URLError(.notConnectedToInternet)
            }
            return self.respond(#"{"message":"no autorizado"}"#, status: 401)
        }

        do {
            _ = try await service.listCached(scope: scope)
            XCTFail("Un 401 no debe devolver almacenes cacheados")
        } catch let error as APIError {
            guard case let .refreshUnavailable(_, statusCode) = error else {
                return XCTFail("Se esperaba refreshUnavailable, llegó \(error)")
            }
            XCTAssertNil(statusCode, "Un fallo de red no tiene código de servidor")
            XCTAssertFalse(error.allowsOfflineFallback)
        }
        XCTAssertEqual(tokens.token, "refresh-token", "El refresh token debe preservarse")
    }

    func testServerErrorUsesCachedDataForLists() async throws {
        let service = UnitsService(client: makeClient())
        MockURLProtocol.handler = { _ in
            self.respond(#"{"items":[{"unidadId":"u-1","nombre":"Caja"}]}"#)
        }
        _ = try await service.listCached(scope: scope)

        MockURLProtocol.handler = { _ in
            self.respond(#"{"message":"caído"}"#, status: 503)
        }
        let offline = try await service.listCached(scope: scope)
        XCTAssertTrue(offline.isFromCache)
        XCTAssertEqual(offline.value.map(\.unidadId), ["u-1"])
    }
}
