import XCTest
@testable import FinanceMDM

final class AdvancesModelsTests: XCTestCase {

    func testDecodeAdvance() throws {
        let json = """
        {
            "anticipoId": "a-1",
            "tipo": "COBRO",
            "montoOriginal": "1500.75",
            "saldoDisponible": 1500.75,
            "moneda": "CUP",
            "estado": "RESERVADO",
            "vigenciaHasta": "2026-12-31"
        }
        """.data(using: .utf8)!

        let advance = try JSONDecoder.tcp.decode(Advance.self, from: json)
        XCTAssertEqual(advance.id, "a-1")
        XCTAssertEqual(advance.tipo, .cobro)
        XCTAssertEqual(advance.montoOriginal, 1500.75)
        XCTAssertEqual(advance.estado, .reservado)
    }

    func testDecodeAdvancesResponse() throws {
        let json = """
        {"anticipos": [
            {"anticipoId": "a-1", "tipo": "PAGO"},
            {"anticipoId": "a-2", "tipo": "COBRO"}
        ]}
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(AdvancesResponse.self, from: json)
        XCTAssertEqual(response.anticipos.count, 2)
    }

    func testEncodeCreateRequest() throws {
        let request = AdvanceCreateRequest(
            tipo: .pago, contratoId: "CT-1", proveedorId: "p-1", clienteId: nil,
            monto: 1000, moneda: "CUP", cuentaOrigenId: "c-1", tipoPagoOrigenId: "t-1",
            referenciaExterna: nil, vigenciaHasta: nil
        )
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["tipo"] as? String, "PAGO")
        XCTAssertEqual(json?["proveedorId"] as? String, "p-1")
    }

    func testEncodeExecuteRequestIncludesIdempotencyKey() throws {
        let request = AdvanceExecuteRequest(
            contexto: "venta", documentoDestinoId: "v-1", montoObjetivo: 500,
            monedaObjetivo: "CUP", tasaAplicada: nil,
            idempotencyKey: "key-123", observaciones: nil
        )
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["idempotencyKey"] as? String, "key-123")
    }
}

@MainActor
final class AdvancesServiceTests: XCTestCase {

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

    func testListAndAvailable() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"anticipos": [{"anticipoId": "a-1"}]}"#)
        }
        let service = AccountingAdvancesService(client: makeClient())

        let all = try await service.list()
        XCTAssertEqual(all.count, 1)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/advances"
        )

        _ = try await service.listAvailable()
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/advances/available"
        )
    }

    func testCreate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"anticipoId": "a-9", "estado": "RESERVADO"}"#)
        }

        let advance = try await AccountingAdvancesService(client: makeClient()).create(
            AdvanceCreateRequest(
                tipo: .cobro, contratoId: "CT-1", proveedorId: nil, clienteId: "cl-1",
                monto: 1000, moneda: "CUP", cuentaOrigenId: nil, tipoPagoOrigenId: nil,
                referenciaExterna: nil, vigenciaHasta: nil
            )
        )

        XCTAssertEqual(advance.id, "a-9")
        XCTAssertEqual(captured?.httpMethod, "POST")
        let body = try JSONSerialization.jsonObject(with: requestBodyData(captured) ?? Data()) as? [String: Any]
        XCTAssertEqual(body?["tipo"] as? String, "COBRO")
        XCTAssertEqual(body?["clienteId"] as? String, "cl-1")
    }

    func testExecute() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"anticipoId": "a-1", "estado": "EJECUTADO"}"#)
        }

        let result = try await AccountingAdvancesService(client: makeClient()).execute(
            id: "a-1",
            AdvanceExecuteRequest(
                contexto: "venta", documentoDestinoId: "v-1", montoObjetivo: 500,
                monedaObjetivo: "CUP", tasaAplicada: nil,
                idempotencyKey: "key-1", observaciones: nil
            )
        )

        XCTAssertEqual(result.estado, "EJECUTADO")
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/advances/a-1/ejecutar"
        )
        XCTAssertEqual(captured?.httpMethod, "POST")
    }

    func testRevertAndDelete() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            if request.httpMethod == "DELETE" {
                return Self.ok(#"{"message": "Eliminado"}"#)
            }
            return Self.ok(#"{"anticipoId": "a-1", "estado": "RESERVADO"}"#)
        }
        let service = AccountingAdvancesService(client: makeClient())

        let result = try await service.revert(
            id: "a-1",
            AdvanceRevertRequest(documentoDestinoId: "v-1", montoReverso: 500, observaciones: nil)
        )
        XCTAssertEqual(result.estado, "RESERVADO")
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/advances/a-1/revertir"
        )

        try await service.delete(id: "a-1")
        XCTAssertEqual(captured?.httpMethod, "DELETE")
    }

    func testUpdate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"anticipoId": "a-1"}"#)
        }

        _ = try await AccountingAdvancesService(client: makeClient()).update(
            id: "a-1",
            AdvanceUpdateRequest(
                estado: true, saldoDisponible: 800,
                vigenciaHasta: nil, referenciaExterna: nil
            )
        )

        XCTAssertEqual(captured?.httpMethod, "PUT")
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/advances/a-1"
        )
    }
}
