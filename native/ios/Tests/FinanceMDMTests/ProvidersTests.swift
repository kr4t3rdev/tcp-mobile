import XCTest
@testable import FinanceMDM

final class ProvidersModelsTests: XCTestCase {

    func testDecodeProveedor() throws {
        let json = """
        {
            "vendorId": "v-1",
            "nombre": "Distribuidora Sur",
            "contacto": "Juan Pérez",
            "direccion": "Ave. 5 #200",
            "telefono": "555-0202",
            "cuentaCUP": "654321",
            "cuentaUSD": null,
            "logo": null,
            "contrato": "CT-12",
            "vendorCode": "PROV-001",
            "createdAt": "2026-08-01T10:00:00.000Z",
            "updatedAt": "2026-08-02T10:00:00Z"
        }
        """.data(using: .utf8)!

        let proveedor = try JSONDecoder.tcp.decode(Proveedor.self, from: json)
        XCTAssertEqual(proveedor.id, "v-1")
        XCTAssertEqual(proveedor.nombre, "Distribuidora Sur")
        XCTAssertEqual(proveedor.contacto, "Juan Pérez")
        XCTAssertEqual(proveedor.vendorCode, "PROV-001")
        XCTAssertNil(proveedor.cuentaUSD)
        XCTAssertNotNil(proveedor.createdAt)
    }

    func testDecodeProveedorListResponse() throws {
        let json = """
        {"items": [
            {"vendorId": "v-1", "nombre": "A"},
            {"vendorId": "v-2", "nombre": "B"}
        ]}
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(ProveedorListResponse.self, from: json)
        XCTAssertEqual(response.items.count, 2)
    }

    func testEncodeCreateRequest() throws {
        let request = ProveedorCreateRequest(
            nombre: "Nuevo", contacto: "Ana", direccion: nil, telefono: nil,
            cuentaCUP: nil, cuentaUSD: nil, logo: nil, contrato: nil
        )
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["nombre"] as? String, "Nuevo")
        XCTAssertEqual(json?["contacto"] as? String, "Ana")
    }
}

@MainActor
final class ProvidersServiceTests: XCTestCase {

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
            return Self.ok(#"{"items": [{"vendorId": "v-1", "nombre": "A"}]}"#)
        }

        let proveedores = try await ProvidersService(client: makeClient()).list()

        XCTAssertEqual(proveedores.count, 1)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/providers")
        XCTAssertEqual(captured?.httpMethod, "GET")
        XCTAssertEqual(captured?.value(forHTTPHeaderField: "Authorization"), "Bearer test-token")
    }

    func testGetById() async throws {
        MockURLProtocol.handler = { request in
            XCTAssertTrue(request.url?.absoluteString.hasSuffix("/api/mobile/v1/providers/v-1") ?? false)
            return Self.ok(#"{"vendorId": "v-1", "nombre": "A"}"#)
        }

        let proveedor = try await ProvidersService(client: makeClient()).getById("v-1")
        XCTAssertEqual(proveedor.nombre, "A")
    }

    func testCreate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"vendorId": "v-9", "nombre": "Nuevo"}"#)
        }

        let creado = try await ProvidersService(client: makeClient()).create(
            ProveedorCreateRequest(
                nombre: "Nuevo", contacto: nil, direccion: nil, telefono: nil,
                cuentaCUP: nil, cuentaUSD: nil, logo: nil, contrato: nil
            )
        )

        XCTAssertEqual(creado.vendorId, "v-9")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/providers/create")
        XCTAssertEqual(captured?.httpMethod, "POST")
    }

    func testUpdate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"vendorId": "v-1", "nombre": "Editado"}"#)
        }

        let actualizado = try await ProvidersService(client: makeClient()).update(
            id: "v-1",
            ProveedorUpdateRequest(
                nombre: "Editado", contacto: nil, direccion: nil, telefono: nil,
                cuentaCUP: nil, cuentaUSD: nil, logo: nil, contrato: nil
            )
        )

        XCTAssertEqual(actualizado.nombre, "Editado")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/providers/v-1")
        XCTAssertEqual(captured?.httpMethod, "PUT")
    }

    func testDelete() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"id": "v-1", "eliminado": true}"#)
        }

        let respuesta = try await ProvidersService(client: makeClient()).delete(id: "v-1")

        XCTAssertTrue(respuesta.eliminado)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/providers/v-1")
        XCTAssertEqual(captured?.httpMethod, "DELETE")
    }
}
