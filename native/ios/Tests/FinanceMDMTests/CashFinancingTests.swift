import XCTest
@testable import FinanceMDM

final class CashFinancingModelsTests: XCTestCase {

    func testDecodeCashLoan() throws {
        let json = """
        {
            "id": "l-1",
            "clienteId": "cl-1",
            "montoCapital": "2500.50",
            "moneda": "CUP",
            "tasaInteres": 5,
            "fechaVencimiento": "2026-12-31",
            "estado": "PENDIENTE"
        }
        """.data(using: .utf8)!

        let loan = try JSONDecoder.tcp.decode(CashLoan.self, from: json)
        XCTAssertEqual(loan.identifier, "l-1")
        XCTAssertEqual(loan.montoCapital, 2500.50)
        XCTAssertEqual(loan.tasaInteres, 5)
    }

    func testDecodeCashDebt() throws {
        let json = """
        {"id": "d-1", "proveedorId": "p-1", "montoCapital": 1000, "estado": "PAGADA"}
        """.data(using: .utf8)!

        let debt = try JSONDecoder.tcp.decode(CashDebt.self, from: json)
        XCTAssertEqual(debt.identifier, "d-1")
        XCTAssertEqual(debt.estado, "PAGADA")
    }

    func testDecodeCashFinancingStats() throws {
        let json = """
        {"total": 4, "pendiente": "7000", "pagado": 2000, "vencido": 0}
        """.data(using: .utf8)!

        let stats = try JSONDecoder.tcp.decode(CashFinancingStats.self, from: json)
        XCTAssertEqual(stats.pendiente, 7000)
    }

    func testEncodeCashPaymentRequest() throws {
        let request = CashPaymentRequest(
            monto: 500, cuentaId: "c-1", tipoPagoId: "t-1",
            moneda: "CUP", tasaCambio: nil, observaciones: nil
        )
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["monto"] as? Double, 500)
        XCTAssertEqual(json?["tipoPagoId"] as? String, "t-1")
    }

    func testDecodePaymentType() throws {
        let json = """
        {"tipoId": "t-1", "nombre": "Efectivo", "requiereCuenta": false, "isActive": true}
        """.data(using: .utf8)!

        let type = try JSONDecoder.tcp.decode(PaymentType.self, from: json)
        XCTAssertEqual(type.id, "t-1")
        XCTAssertEqual(type.nombre, "Efectivo")
    }
}

@MainActor
final class CashFinancingServiceTests: XCTestCase {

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

    func testListLoansAndStats() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            if request.url?.absoluteString.contains("/stats") == true {
                return Self.ok(#"{"total": 2, "pendiente": 3000}"#)
            }
            return Self.ok(#"{"items": [{"id": "l-1"}]}"#)
        }
        let service = AccountingCashFinancingService(client: makeClient())

        let stats = try await service.loansStats()
        XCTAssertEqual(stats.pendiente, 3000)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/cash-loans/stats"
        )

        let list = try await service.listLoans()
        XCTAssertEqual(list.items.count, 1)
        XCTAssertTrue(
            (captured?.url?.absoluteString ?? "").hasPrefix(
                "https://api.test.com/api/mobile/v1/accounting/cash-loans?"
            )
        )
    }

    func testRegisterLoanPayment() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"id": "l-1", "estado": "PARCIAL"}"#)
        }

        let loan = try await AccountingCashFinancingService(client: makeClient())
            .registerLoanPayment(
                id: "l-1",
                CashPaymentRequest(
                    monto: 500, cuentaId: "c-1", tipoPagoId: "t-1",
                    moneda: nil, tasaCambio: nil, observaciones: nil
                )
            )

        XCTAssertEqual(loan.estado, "PARCIAL")
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/cash-loans/l-1/payments"
        )
        XCTAssertEqual(captured?.httpMethod, "POST")
    }

    func testDownloadLoanComprobante() async throws {
        let pdf = Data([0x25, 0x50, 0x44, 0x46])
        MockURLProtocol.handler = { _ in
            let response = HTTPURLResponse(
                url: URL(string: "https://api.test.com")!,
                statusCode: 200,
                httpVersion: nil,
                headerFields: nil
            )!
            return (response, pdf)
        }

        let data = try await AccountingCashFinancingService(client: makeClient())
            .loanComprobante("l-1")

        XCTAssertEqual(data, pdf)
    }

    func testListDebtsAndRegisterPayment() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": []}"#)
        }
        let service = AccountingCashFinancingService(client: makeClient())

        _ = try await service.listDebts()
        XCTAssertTrue(
            (captured?.url?.absoluteString ?? "").hasPrefix(
                "https://api.test.com/api/mobile/v1/accounting/cash-debts?"
            )
        )

        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"id": "d-1"}"#)
        }
        _ = try await service.registerDebtPayment(
            id: "d-1",
            CashPaymentRequest(
                monto: 100, cuentaId: "c-1", tipoPagoId: "t-1",
                moneda: nil, tasaCambio: nil, observaciones: nil
            )
        )
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/cash-debts/d-1/payments"
        )
    }

    func testListPaymentTypes() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"tipoId": "t-1", "nombre": "Efectivo"}]}"#)
        }

        let types = try await PaymentTypesService(client: makeClient()).list()

        XCTAssertEqual(types.count, 1)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/accounting/payment-types"
        )
    }
}
