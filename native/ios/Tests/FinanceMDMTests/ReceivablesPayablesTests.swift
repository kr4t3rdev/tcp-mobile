import XCTest
@testable import FinanceMDM

final class ReceivablesPayablesModelsTests: XCTestCase {

    func testDecodeAccountReceivable() throws {
        let json = """
        {
            "id": "r-1",
            "montoDeuda": "800.25",
            "montoPagado": 200,
            "estado": "PENDIENTE",
            "fechaVencimiento": "2026-10-15"
        }
        """.data(using: .utf8)!

        let item = try JSONDecoder.tcp.decode(AccountReceivable.self, from: json)
        XCTAssertEqual(item.identifier, "r-1")
        XCTAssertEqual(item.montoDeuda, 800.25)
        XCTAssertEqual(item.montoPagado, 200)
        XCTAssertEqual(item.fechaVencimiento, "2026-10-15")
    }

    func testDecodeAccountPayable() throws {
        let json = """
        {
            "cuentaPorPagarId": "p-1",
            "numeroFactura": "F-100",
            "montoDeuda": 1000,
            "saldoPendiente": "600",
            "moneda": "CUP",
            "estado": "PARCIAL",
            "fechaVencimiento": null
        }
        """.data(using: .utf8)!

        let item = try JSONDecoder.tcp.decode(AccountPayable.self, from: json)
        XCTAssertEqual(item.id, "p-1")
        XCTAssertEqual(item.numeroFactura, "F-100")
        XCTAssertEqual(item.saldoPendiente, 600)
        XCTAssertNil(item.fechaVencimiento)
    }

    func testDecodeReceivableMetrics() throws {
        let json = """
        {"total": 10, "pendiente": "5000", "pagado": 3000, "vencido": 0}
        """.data(using: .utf8)!

        let metrics = try JSONDecoder.tcp.decode(ReceivableMetrics.self, from: json)
        XCTAssertEqual(metrics.total, 10)
        XCTAssertEqual(metrics.pendiente, 5000)
    }

    func testDecodePayablesResponseWithMetricas() throws {
        let json = """
        {
            "items": [{"cuentaPorPagarId": "p-1"}],
            "metricas": {"totalRegistros": 1, "montoTotal": 600}
        }
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(PayablesResponse.self, from: json)
        XCTAssertEqual(response.items.count, 1)
        XCTAssertEqual(response.metricas?.montoTotal, 600)
    }
}

@MainActor
final class ReceivablesPayablesServiceTests: XCTestCase {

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

    func testListReceivables() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"id": "r-1", "estado": "PENDIENTE"}]}"#)
        }

        let response = try await AccountingReceivablesPayablesService(client: makeClient())
            .listReceivables()

        XCTAssertEqual(response.items.count, 1)
        let url = captured?.url?.absoluteString ?? ""
        XCTAssertTrue(url.hasPrefix("https://api.test.com/api/mobile/v1/accounting/accounts-receivable?"))
        XCTAssertTrue(url.contains("page=1"))
    }

    func testReceivableMetrics() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"total": 5, "pendiente": 1000, "pagado": 500, "vencido": 100}"#)
        }

        let metrics = try await AccountingReceivablesPayablesService(client: makeClient())
            .receivableMetrics()

        XCTAssertEqual(metrics.total, 5)
        XCTAssertEqual(metrics.vencido, 100)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/accounts-receivable/metrics"
        )
    }

    func testListPayables() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"cuentaPorPagarId": "p-1"}], "metricas": {"montoTotal": 600}}"#)
        }

        let response = try await AccountingReceivablesPayablesService(client: makeClient())
            .listPayables()

        XCTAssertEqual(response.items.count, 1)
        XCTAssertEqual(response.metricas?.montoTotal, 600)
        XCTAssertTrue(
            (captured?.url?.absoluteString ?? "").hasPrefix(
                "https://api.test.com/api/mobile/v1/accounting/accounts-payable?"
            )
        )
    }
}
