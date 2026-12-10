import XCTest
@testable import FinanceMDM

final class BankingModelsTests: XCTestCase {

    func testDecodeBankAccountLenientSaldo() throws {
        // El backend puede devolver el saldo como número o cadena.
        let json = """
        {
            "cuentaId": "c-1",
            "nombreBanco": "Banco Sur",
            "numeroCuenta": "1234",
            "tipoCuenta": "corriente",
            "moneda": "CUP",
            "saldo": "1500.50",
            "isActive": true
        }
        """.data(using: .utf8)!

        let account = try JSONDecoder.tcp.decode(BankAccount.self, from: json)
        XCTAssertEqual(account.id, "c-1")
        XCTAssertEqual(account.saldo, 1500.50)
        XCTAssertEqual(account.displayName, "Banco Sur")
    }

    func testDecodeBankTransfer() throws {
        let json = """
        {
            "transferenciaId": "t-1",
            "cuentaOrigenId": "c-1",
            "cuentaDestinoId": "c-2",
            "montoOrigen": 500,
            "tasaCambio": 1,
            "motivo": "Movimiento interno"
        }
        """.data(using: .utf8)!

        let transfer = try JSONDecoder.tcp.decode(BankTransfer.self, from: json)
        XCTAssertEqual(transfer.id, "t-1")
        XCTAssertEqual(transfer.montoOrigen, 500)
        XCTAssertNil(transfer.montoDestino)
    }

    func testDecodeBankAdjustment() throws {
        let json = """
        {"ajusteId": "a-1", "cuentaId": "c-1", "tipo": "egreso", "monto": 100, "moneda": "CUP"}
        """.data(using: .utf8)!

        let adjustment = try JSONDecoder.tcp.decode(BankAdjustment.self, from: json)
        XCTAssertEqual(adjustment.tipo, .egreso)
    }

    func testDecodeBankAccountTransaction() throws {
        let json = """
        {
            "transaccionId": "tx-1",
            "fecha": "2026-09-01T10:00:00.000Z",
            "tipoMovimiento": "transferencia",
            "descripcion": "Movimiento",
            "montoOriginal": 200,
            "monedaOriginal": "CUP",
            "tasaCambio": null,
            "montoConvertido": 200
        }
        """.data(using: .utf8)!

        let tx = try JSONDecoder.tcp.decode(BankAccountTransaction.self, from: json)
        XCTAssertEqual(tx.id, "tx-1")
        XCTAssertNil(tx.tasaCambio)
    }

    func testDecodeTransferValidationTolerant() throws {
        // Acepta tanto "valid" como "success".
        let json = #"{"success": true, "message": "ok"}"#.data(using: .utf8)!
        let validation = try JSONDecoder.tcp.decode(BankTransferValidation.self, from: json)
        XCTAssertTrue(validation.valid)
        XCTAssertEqual(validation.message, "ok")
    }
}

@MainActor
final class BankingServiceTests: XCTestCase {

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

    func testListAccounts() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": [{"cuentaId": "c-1", "nombreBanco": "Sur", "saldo": 100}]}"#)
        }

        let accounts = try await AccountingBankingService(client: makeClient()).listAccounts()

        XCTAssertEqual(accounts.count, 1)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/accounting/bank-accounts")
        XCTAssertEqual(captured?.httpMethod, "GET")
    }

    func testListTransfersSendsPagination() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": []}"#)
        }

        _ = try await AccountingBankingService(client: makeClient()).listTransfers()

        let url = captured?.url?.absoluteString ?? ""
        XCTAssertTrue(url.hasPrefix("https://api.test.com/api/mobile/v1/accounting/bank-transfers?"))
        XCTAssertTrue(url.contains("page=1"))
        XCTAssertTrue(url.contains("limit=20"))
    }

    func testCreateTransfer() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"transferenciaId": "t-9"}"#)
        }

        let transfer = try await AccountingBankingService(client: makeClient()).createTransfer(
            BankTransferCreateRequest(
                cuentaOrigenId: "c-1", cuentaDestinoId: "c-2", montoOrigen: 500,
                montoDestino: nil, motivo: "Interno", descripcion: nil,
                tasaCambio: nil, monedaPrincipal: nil
            )
        )

        XCTAssertEqual(transfer.id, "t-9")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/accounting/bank-transfers")
        XCTAssertEqual(captured?.httpMethod, "POST")
    }

    func testValidateTransfer() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"valid": true}"#)
        }

        let validation = try await AccountingBankingService(client: makeClient()).validateTransfer(
            BankTransferValidationRequest(
                cuentaOrigenId: "c-1", cuentaDestinoId: "c-2", monto: 500,
                motivo: "Interno", descripcion: nil
            )
        )

        XCTAssertTrue(validation.valid)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/accounting/bank-transfers/validate")
        XCTAssertEqual(captured?.httpMethod, "POST")
    }

    func testDownloadComprobanteReturnsRawData() async throws {
        let pdf = Data([0x25, 0x50, 0x44, 0x46]) // "%PDF"
        MockURLProtocol.handler = { _ in
            let response = HTTPURLResponse(
                url: URL(string: "https://api.test.com")!,
                statusCode: 200,
                httpVersion: nil,
                headerFields: ["Content-Type": "application/pdf"]
            )!
            return (response, pdf)
        }

        let data = try await AccountingBankingService(client: makeClient())
            .transferComprobante("t-1")

        XCTAssertEqual(data, pdf)
    }

    func testListAdjustmentsWithTipoFilter() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"items": []}"#)
        }

        _ = try await AccountingBankingService(client: makeClient())
            .listAdjustments(tipo: .egreso)

        let url = captured?.url?.absoluteString ?? ""
        XCTAssertTrue(url.contains("/api/mobile/v1/accounting/bank-adjustments?"))
        XCTAssertTrue(url.contains("tipo=egreso"))
    }

    func testCreateAdjustment() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"ajusteId": "a-9", "tipo": "ingreso"}"#)
        }

        let ajuste = try await AccountingBankingService(client: makeClient()).createAdjustment(
            BankAdjustmentRequest(
                cuentaId: "c-1", tipo: .ingreso, monto: 100,
                moneda: "CUP", descripcion: "D", motivo: "M"
            )
        )

        XCTAssertEqual(ajuste.id, "a-9")
        XCTAssertEqual(captured?.httpMethod, "POST")
        let body = try JSONSerialization.jsonObject(with: requestBodyData(captured) ?? Data()) as? [String: Any]
        XCTAssertEqual(body?["tipo"] as? String, "ingreso")
    }
}
