import XCTest
@testable import FinanceMDM

final class ClientsModelsTests: XCTestCase {

    func testDecodeCliente() throws {
        let json = """
        {
            "clienteId": "c-1",
            "nombre": "Bodega Central",
            "direccion": "Calle 10 #123",
            "telefono": "555-0101",
            "logoUrl": null,
            "numeroCuentaCUP": "123456",
            "numeroCuentaUSD": null,
            "numeroContrato": "CT-9",
            "createdAt": "2026-09-01T10:00:00.000Z",
            "updatedAt": "2026-09-02T10:00:00Z"
        }
        """.data(using: .utf8)!

        let cliente = try JSONDecoder.tcp.decode(Cliente.self, from: json)
        XCTAssertEqual(cliente.id, "c-1")
        XCTAssertEqual(cliente.nombre, "Bodega Central")
        XCTAssertEqual(cliente.numeroCuentaCUP, "123456")
        XCTAssertNil(cliente.numeroCuentaUSD)
        XCTAssertNotNil(cliente.createdAt)
        XCTAssertNotNil(cliente.updatedAt)
    }

    func testDecodeClienteListResponse() throws {
        let json = """
        {"items": [
            {"clienteId": "c-1", "nombre": "A"},
            {"clienteId": "c-2", "nombre": "B"}
        ]}
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(ClienteListResponse.self, from: json)
        XCTAssertEqual(response.items.count, 2)
    }

    func testDecodeDeleteResponse() throws {
        let json = #"{"id": "c-1", "eliminado": true}"#.data(using: .utf8)!
        let response = try JSONDecoder.tcp.decode(ClienteDeleteResponse.self, from: json)
        XCTAssertTrue(response.eliminado)
        XCTAssertEqual(response.id, "c-1")
    }

    func testEncodeCreateRequest() throws {
        let request = ClienteCreateRequest(
            nombre: "Nuevo",
            direccion: nil,
            telefono: "555",
            logoUrl: nil,
            numeroCuentaCUP: nil,
            numeroCuentaUSD: nil,
            numeroContrato: nil
        )
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["nombre"] as? String, "Nuevo")
        XCTAssertEqual(json?["telefono"] as? String, "555")
    }
}

@MainActor
final class ClientsServiceTests: XCTestCase {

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
            return Self.ok(#"{"items": [{"clienteId": "c-1", "nombre": "A"}]}"#)
        }

        let clientes = try await ClientsService(client: makeClient()).list()

        XCTAssertEqual(clientes.count, 1)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/clients")
        XCTAssertEqual(captured?.httpMethod, "GET")
        XCTAssertEqual(captured?.value(forHTTPHeaderField: "Authorization"), "Bearer test-token")
    }

    func testGetById() async throws {
        MockURLProtocol.handler = { request in
            XCTAssertTrue(request.url?.absoluteString.hasSuffix("/api/mobile/v1/clients/c-1") ?? false)
            return Self.ok(#"{"clienteId": "c-1", "nombre": "A"}"#)
        }

        let cliente = try await ClientsService(client: makeClient()).getById("c-1")
        XCTAssertEqual(cliente.nombre, "A")
    }

    func testCreate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"clienteId": "c-9", "nombre": "Nuevo"}"#)
        }

        let creado = try await ClientsService(client: makeClient()).create(
            ClienteCreateRequest(
                nombre: "Nuevo", direccion: nil, telefono: nil, logoUrl: nil,
                numeroCuentaCUP: nil, numeroCuentaUSD: nil, numeroContrato: nil
            )
        )

        XCTAssertEqual(creado.clienteId, "c-9")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/clients/create")
        XCTAssertEqual(captured?.httpMethod, "POST")
        let body = try JSONSerialization.jsonObject(with: requestBodyData(captured) ?? Data()) as? [String: Any]
        XCTAssertEqual(body?["nombre"] as? String, "Nuevo")
    }

    func testUpdate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"clienteId": "c-1", "nombre": "Editado"}"#)
        }

        let actualizado = try await ClientsService(client: makeClient()).update(
            id: "c-1",
            ClienteUpdateRequest(
                nombre: "Editado", direccion: nil, telefono: nil, logoUrl: nil,
                numeroCuentaCUP: nil, numeroCuentaUSD: nil, numeroContrato: nil
            )
        )

        XCTAssertEqual(actualizado.nombre, "Editado")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/clients/c-1")
        XCTAssertEqual(captured?.httpMethod, "PUT")
    }

    func testDelete() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"id": "c-1", "eliminado": true}"#)
        }

        let respuesta = try await ClientsService(client: makeClient()).delete(id: "c-1")

        XCTAssertTrue(respuesta.eliminado)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/clients/c-1")
        XCTAssertEqual(captured?.httpMethod, "DELETE")
    }
}
