import XCTest
@testable import FinanceMDM

final class ReconciliationModelsTests: XCTestCase {

    func testDecodeReconciliationLenient() throws {
        let json = """
        {
            "reconciliacionId": "r-1",
            "monto": "1250.75",
            "moneda": "CUP",
            "tasaCambio": null,
            "fechaReconciliacion": "2026-09-15T12:00:00.000Z",
            "observaciones": "Venta #100"
        }
        """.data(using: .utf8)!

        let item = try JSONDecoder.tcp.decode(Reconciliation.self, from: json)
        XCTAssertEqual(item.id, "r-1")
        XCTAssertEqual(item.monto, 1250.75)
        XCTAssertNil(item.tasaCambio)
        XCTAssertNotNil(item.fechaReconciliacion)
    }

    func testDecodeStats() throws {
        let json = """
        {
            "modules": {
                "ventas": {"pending": 5, "completedToday": 2, "totalToday": 7},
                "servicios": {"pending": 0, "completedToday": 1, "totalToday": 1},
                "gastos": {"pending": 3, "completedToday": 0, "totalToday": 3}
            },
            "stats": {"totalPending": 8, "completedToday": 3, "reconciledAmount": 9000, "efficiency": 85.5},
            "recentActivity": [
                {
                    "id": "a-1",
                    "type": "venta",
                    "description": "Venta #100",
                    "accountName": "Banco Sur",
                    "amount": 500,
                    "date": "2026-09-15T12:00:00.000Z",
                    "reference": "REF-1"
                }
            ]
        }
        """.data(using: .utf8)!

        let stats = try JSONDecoder.tcp.decode(ReconciliationStats.self, from: json)
        XCTAssertEqual(stats.modules.ventas.pending, 5)
        XCTAssertEqual(stats.stats.efficiency, 85.5)
        XCTAssertEqual(stats.recentActivity.count, 1)
        XCTAssertEqual(stats.recentActivity.first?.type, .venta)
    }

    func testEncodeSaleReconciliationRequest() throws {
        let request = SaleReconciliationRequest(
            ventaId: "v-1", cuentaId: "c-1", tipoPagoId: "t-1", monto: 500,
            moneda: "CUP", fechaReconciliacion: nil, observaciones: "ok"
        )
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["ventaId"] as? String, "v-1")
        XCTAssertEqual(json?["monto"] as? Double, 500)
    }
}

@MainActor
final class ReconciliationServiceTests: XCTestCase {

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

    func testGetStats() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"""
            {"modules": {
                "ventas": {"pending": 1, "completedToday": 0, "totalToday": 1},
                "servicios": {"pending": 0, "completedToday": 0, "totalToday": 0},
                "gastos": {"pending": 0, "completedToday": 0, "totalToday": 0}},
             "stats": {"totalPending": 1, "completedToday": 0, "reconciledAmount": 0, "efficiency": 0},
             "recentActivity": []}
            """#)
        }

        let stats = try await AccountingReconciliationService(client: makeClient()).getStats()

        XCTAssertEqual(stats.stats.totalPending, 1)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/accounting/reconciliation/stats")
    }

    func testListSalesAndHistory() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"reconciliacionId": "r-1", "monto": 100}]}"#)
        }
        let service = AccountingReconciliationService(client: makeClient())

        let pending = try await service.listSales()
        XCTAssertEqual(pending.items.count, 1)
        XCTAssertTrue(captured?.url?.absoluteString.contains("/accounting/reconciliation/sales?") ?? false)

        _ = try await service.salesHistory()
        XCTAssertTrue(captured?.url?.absoluteString.contains("/accounting/reconciliation/sales-history") ?? false)
    }

    func testListServicesAndExpenses() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": []}"#)
        }
        let service = AccountingReconciliationService(client: makeClient())

        _ = try await service.listServices()
        XCTAssertTrue(captured?.url?.absoluteString.contains("/accounting/reconciliation/services?") ?? false)

        _ = try await service.expensesHistory()
        XCTAssertTrue(captured?.url?.absoluteString.contains("/accounting/reconciliation/expenses-history") ?? false)
    }

    func testReconcileSale() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"reconciliacionId": "r-9"}"#)
        }

        let result = try await AccountingReconciliationService(client: makeClient()).reconcileSale(
            SaleReconciliationRequest(
                ventaId: "v-1", cuentaId: "c-1", tipoPagoId: "t-1", monto: 500,
                moneda: nil, fechaReconciliacion: nil, observaciones: nil
            )
        )

        XCTAssertEqual(result.id, "r-9")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/accounting/reconciliation/sales")
        XCTAssertEqual(captured?.httpMethod, "POST")
    }
}
