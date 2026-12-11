import XCTest
@testable import FinanceMDM

final class ReportsModelsTests: XCTestCase {

    func testDecodeReportTotals() throws {
        let json = """
        {
            "total": "15000.5",
            "totalIngresos": 10000,
            "totalEgresos": 4000,
            "flujoNeto": 6000,
            "cantidad": 25
        }
        """.data(using: .utf8)!

        let totales = try JSONDecoder.tcp.decode(ReportTotals.self, from: json)
        XCTAssertEqual(totales.total, 15000.5)
        XCTAssertEqual(totales.flujoNeto, 6000)
        XCTAssertEqual(totales.entries.count, 5)
        XCTAssertNil(totales.montoTotal)
    }

    func testDecodeReportRowHeterogeneous() throws {
        let json = """
        {
            "descripcion": "Venta #1",
            "monto": 500.25,
            "activa": true,
            "nota": null
        }
        """.data(using: .utf8)!

        let row = try JSONDecoder.tcp.decode(ReportRow.self, from: json)
        let entries = Dictionary(uniqueKeysWithValues: row.visibleEntries)
        XCTAssertEqual(entries["descripcion"], "Venta #1")
        XCTAssertEqual(entries["activa"], "Sí")
        XCTAssertNil(entries["nota"])
        XCTAssertNotNil(entries["monto"])
    }

    func testDecodeReportResponse() throws {
        let json = """
        {
            "items": [{"a": 1}, {"b": "x"}],
            "totales": {"total": 100},
            "exportContent": null
        }
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(ReportResponse.self, from: json)
        XCTAssertEqual(response.items?.count, 2)
        XCTAssertEqual(response.totales?.total, 100)
        XCTAssertNil(response.exportContent)
    }

    func testReportKindCoversTenReports() {
        XCTAssertEqual(ReportKind.allCases.count, 10)
        XCTAssertTrue(ReportKind.advancesCustomers.usesAdvanceItems)
        XCTAssertTrue(ReportKind.advancesProviders.usesAdvanceItems)
        XCTAssertFalse(ReportKind.summary.usesAdvanceItems)
    }
}

@MainActor
final class ReportsServiceTests: XCTestCase {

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

    func testSummary() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"totales": {"total": 1000, "pendiente": 200}}"#)
        }

        let response = try await AccountingReportsService(client: makeClient()).summary()

        XCTAssertEqual(response.totales?.total, 1000)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/reports/summary"
        )
    }

    func testMovementsSendsFilters() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [], "totales": {}}"#)
        }

        let inicio = Date(timeIntervalSince1970: 1_700_000_000)
        _ = try await AccountingReportsService(client: makeClient()).movements(
            busqueda: "venta",
            fechaInicio: inicio,
            moneda: "CUP"
        )

        let url = captured?.url?.absoluteString ?? ""
        XCTAssertTrue(url.hasPrefix("https://api.test.com/api/mobile/v1/accounting/reports/movements?"))
        XCTAssertTrue(url.contains("busqueda=venta"))
        XCTAssertTrue(url.contains("fechaInicio="))
        XCTAssertTrue(url.contains("moneda=CUP"))
        XCTAssertTrue(url.contains("limit=20"))
    }

    func testAllReportPaths() async throws {
        let expectations: [(String, @MainActor () async throws -> Void)] = [
            ("/accounting/reports/transfers", { _ = try await AccountingReportsService(client: self.makeClient()).transfers() }),
            ("/accounting/reports/overdue-invoices", { _ = try await AccountingReportsService(client: self.makeClient()).overdueInvoices() }),
            ("/accounting/reports/client-account-analysis", { _ = try await AccountingReportsService(client: self.makeClient()).clientAccountAnalysis() }),
            ("/accounting/reports/exchange", { _ = try await AccountingReportsService(client: self.makeClient()).exchange() }),
            ("/accounting/reports/exchange-impact", { _ = try await AccountingReportsService(client: self.makeClient()).exchangeImpact() }),
            ("/accounting/advances/reports/summary", { _ = try await AccountingReportsService(client: self.makeClient()).advancesSummary() }),
        ]
        for (path, call) in expectations {
            var captured: URLRequest?
            MockURLProtocol.handler = { request in
                captured = request
                return Self.ok(#"{"items": []}"#)
            }
            try await call()
            XCTAssertEqual(
                captured?.url?.absoluteString,
                "https://api.test.com/api/mobile/v1\(path)",
                "path mismatch: \(path)"
            )
        }
    }

    func testAdvancesCustomersDecodesAdvances() async throws {
        MockURLProtocol.handler = { _ in
            Self.ok(#"{"items": [{"anticipoId": "a-1", "tipo": "COBRO"}]}"#)
        }

        let advances = try await AccountingReportsService(client: makeClient())
            .advancesCustomers()

        XCTAssertEqual(advances.count, 1)
        XCTAssertEqual(advances.first?.tipo, .cobro)
    }
}
