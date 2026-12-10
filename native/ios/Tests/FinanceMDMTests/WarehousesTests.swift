import XCTest
@testable import FinanceMDM

final class WarehousesModelsTests: XCTestCase {

    func testDecodeAlmacen() throws {
        let json = """
        {
            "almacenId": "a-1",
            "nombre": "Almacén Central",
            "createdAt": "2026-07-01T10:00:00.000Z",
            "updatedAt": null
        }
        """.data(using: .utf8)!

        let almacen = try JSONDecoder.tcp.decode(Almacen.self, from: json)
        XCTAssertEqual(almacen.id, "a-1")
        XCTAssertEqual(almacen.nombre, "Almacén Central")
        XCTAssertNotNil(almacen.createdAt)
        XCTAssertNil(almacen.updatedAt)
    }

    func testDecodeAlmacenListResponse() throws {
        let json = """
        {"items": [
            {"almacenId": "a-1", "nombre": "A"},
            {"almacenId": "a-2", "nombre": "B"}
        ]}
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(AlmacenListResponse.self, from: json)
        XCTAssertEqual(response.items.count, 2)
    }

    func testEncodeCreateRequest() throws {
        let data = try JSONEncoder.tcp.encode(AlmacenCreateRequest(nombre: "Nuevo"))
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["nombre"] as? String, "Nuevo")
    }
}

@MainActor
final class WarehousesServiceTests: XCTestCase {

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
        super.tearDown()
    }

    private func makeClient() -> APIClient {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [MockURLProtocol.self]
        let client = APIClient(urlSession: URLSession(configuration: config))
        client.setAccessToken("test-token")
        return client
    }

    private static func ok(_ json: String) -> (HTTPURLResponse, Data) {
        let response = HTTPURLResponse(
            url: URL(string: "https://api.test.com")!,
            statusCode: 200,
            httpVersion: nil,
            headerFields: nil
        )!
        return (response, json.data(using: .utf8)!)
    }

    func testList() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"almacenId": "a-1", "nombre": "A"}]}"#)
        }

        let almacenes = try await WarehousesService(client: makeClient()).list()

        XCTAssertEqual(almacenes.count, 1)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/warehouses")
        XCTAssertEqual(captured?.httpMethod, "GET")
        XCTAssertEqual(captured?.value(forHTTPHeaderField: "Authorization"), "Bearer test-token")
    }

    func testGetById() async throws {
        MockURLProtocol.handler = { request in
            XCTAssertTrue(request.url?.absoluteString.hasSuffix("/api/mobile/v1/warehouses/a-1") ?? false)
            return Self.ok(#"{"almacenId": "a-1", "nombre": "A"}"#)
        }

        let almacen = try await WarehousesService(client: makeClient()).getById("a-1")
        XCTAssertEqual(almacen.nombre, "A")
    }

    func testCreate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"almacenId": "a-9", "nombre": "Nuevo"}"#)
        }

        let creado = try await WarehousesService(client: makeClient()).create(
            AlmacenCreateRequest(nombre: "Nuevo")
        )

        XCTAssertEqual(creado.almacenId, "a-9")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/warehouses/create")
        XCTAssertEqual(captured?.httpMethod, "POST")
        let body = try JSONSerialization.jsonObject(with: requestBodyData(captured) ?? Data()) as? [String: Any]
        XCTAssertEqual(body?["nombre"] as? String, "Nuevo")
    }

    func testUpdate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"almacenId": "a-1", "nombre": "Editado"}"#)
        }

        let actualizado = try await WarehousesService(client: makeClient()).update(
            id: "a-1",
            AlmacenUpdateRequest(nombre: "Editado")
        )

        XCTAssertEqual(actualizado.nombre, "Editado")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/warehouses/a-1")
        XCTAssertEqual(captured?.httpMethod, "PUT")
    }

    func testDelete() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"id": "a-1", "eliminado": true}"#)
        }

        let respuesta = try await WarehousesService(client: makeClient()).delete(id: "a-1")

        XCTAssertTrue(respuesta.eliminado)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/warehouses/a-1")
        XCTAssertEqual(captured?.httpMethod, "DELETE")
    }
}
