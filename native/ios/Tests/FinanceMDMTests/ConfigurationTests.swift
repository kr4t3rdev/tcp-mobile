import XCTest
@testable import FinanceMDM

final class ConfigurationModelsTests: XCTestCase {

    func testDecodeCurrency() throws {
        let json = """
        {"monedaId": "m-1", "codigo": "CUP", "nombre": "Peso cubano", "simbolo": "$", "isActive": true}
        """.data(using: .utf8)!

        let currency = try JSONDecoder.tcp.decode(Currency.self, from: json)
        XCTAssertEqual(currency.id, "m-1")
        XCTAssertEqual(currency.codigo, "CUP")
    }

    func testDecodeExchangeRate() throws {
        let json = """
        {
            "tasaId": "t-1",
            "monedaOrigen": "USD",
            "monedaDestino": "CUP",
            "tasa": "120.5",
            "fecha": "2026-09-01T10:00:00.000Z"
        }
        """.data(using: .utf8)!

        let rate = try JSONDecoder.tcp.decode(ExchangeRate.self, from: json)
        XCTAssertEqual(rate.tasa, 120.5)
        XCTAssertNotNil(rate.fecha)
    }

    func testDecodeAuditLog() throws {
        let json = """
        {
            "id": "log-1",
            "accion": "crear",
            "entidad": "transferencia",
            "entidadId": "t-1",
            "usuarioId": "u-1",
            "createdAt": "2026-09-01T10:00:00.000Z"
        }
        """.data(using: .utf8)!

        let log = try JSONDecoder.tcp.decode(AuditLog.self, from: json)
        XCTAssertEqual(log.identifier, "log-1")
        XCTAssertEqual(log.accion, "crear")
        XCTAssertNotNil(log.createdAt)
    }

    func testEncodePaymentTypeUpdateRequest() throws {
        let request = PaymentTypeUpdateRequest(
            nombre: "Efectivo", descripcion: nil, requiereCuenta: false,
            cuentaDefecto: nil, isActive: true
        )
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["nombre"] as? String, "Efectivo")
        XCTAssertEqual(json?["isActive"] as? Bool, true)
    }
}

@MainActor
final class ConfigurationServiceTests: XCTestCase {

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

    func testListCurrencies() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"monedaId": "m-1", "codigo": "CUP"}]}"#)
        }

        let currencies = try await AccountingConfigurationService(client: makeClient())
            .listCurrencies()

        XCTAssertEqual(currencies.count, 1)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/exchange/monedas"
        )
    }

    func testListExchangeRates() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"tasaId": "t-1", "tasa": 120}]}"#)
        }

        let rates = try await AccountingConfigurationService(client: makeClient())
            .listExchangeRates()

        XCTAssertEqual(rates.count, 1)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/exchange/tasas"
        )
    }

    func testListLogs() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"id": "log-1", "accion": "crear"}]}"#)
        }

        let response = try await AccountingConfigurationService(client: makeClient()).listLogs()

        XCTAssertEqual(response.items.count, 1)
        XCTAssertTrue(
            (captured?.url?.absoluteString ?? "").hasPrefix(
                "https://api.test.com/api/mobile/v1/accounting/logs?"
            )
        )
    }

    func testUpdatePaymentType() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"tipoId": "t-1", "nombre": "Efectivo"}"#)
        }

        let type = try await AccountingConfigurationService(client: makeClient())
            .updatePaymentType(
                id: "t-1",
                PaymentTypeUpdateRequest(
                    nombre: "Efectivo", descripcion: nil, requiereCuenta: false,
                    cuentaDefecto: nil, isActive: true
                )
            )

        XCTAssertEqual(type.nombre, "Efectivo")
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/payment-types/t-1"
        )
        XCTAssertEqual(captured?.httpMethod, "PUT")
    }

    func testDeletePaymentType() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"message": "Eliminado"}"#)
        }

        _ = try await AccountingConfigurationService(client: makeClient())
            .deletePaymentType(id: "t-1")

        XCTAssertEqual(captured?.httpMethod, "DELETE")
    }
}
