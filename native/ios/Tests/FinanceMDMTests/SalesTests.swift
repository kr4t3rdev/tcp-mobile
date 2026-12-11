import XCTest
@testable import FinanceMDM

final class SalesModelsTests: XCTestCase {

    func testDecodeSale() throws {
        let json = """
        {
            "ventaId": "v-1",
            "puntoDeVentaId": "pv-1",
            "clienteId": "c-1",
            "subtotal": 1000,
            "descuento": 50,
            "total": 950,
            "observaciones": "Venta de prueba",
            "items": [
                {"id": "i-1", "productoId": "p-1", "cantidad": 2, "precioUnitario": 500, "total": 1000}
            ],
            "createdAt": "2026-10-01T12:00:00.000Z"
        }
        """.data(using: .utf8)!

        let sale = try JSONDecoder.tcp.decode(Sale.self, from: json)
        XCTAssertEqual(sale.ventaId, "v-1")
        XCTAssertEqual(sale.total, 950)
        XCTAssertEqual(sale.items?.count, 1)
        XCTAssertEqual(sale.items?.first?.computedTotal, 1000)
        XCTAssertNotNil(sale.createdAt)
        XCTAssertEqual(sale.displayTitle, "v-1")
    }

    func testComputedTotalCuandoFalta() throws {
        let json = #"{"productoId": "p-1", "cantidad": 3, "precioUnitario": 100}"#.data(using: .utf8)!
        let item = try JSONDecoder.tcp.decode(SaleItem.self, from: json)
        XCTAssertEqual(item.computedTotal ?? 0, 300, accuracy: 0.001)
    }

    func testDecodeSalesResponse() throws {
        let json = """
        {"items": [
            {"ventaId": "v-1", "total": 100},
            {"ventaId": "v-2", "total": 200}
        ]}
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(SalesResponse.self, from: json)
        XCTAssertEqual(response.items.count, 2)
    }

    func testTipoVencimientoRawValues() {
        XCTAssertEqual(TipoVencimiento.contraPago.rawValue, "contra_pago")
        XCTAssertEqual(TipoVencimiento.fecha.rawValue, "fecha")
        XCTAssertEqual(TipoVencimiento.plazo.rawValue, "plazo")
    }

    func testEncodeCreateRequest() throws {
        let request = SaleCreateRequest(
            puntoDeVentaId: "pv-1",
            clienteId: nil,
            empleadoId: nil,
            descuento: 10,
            observaciones: "obs",
            items: [SaleItemRequest(productoId: "p-1", cantidad: 2, precioUnitario: 50)],
            turnoId: nil,
            metodoPago: nil,
            montoEfectivo: nil,
            montoTarjeta: nil,
            montoTransferencia: nil,
            montoCredito: nil,
            tipoVencimiento: .contraPago,
            fechaVencimiento: nil,
            cuentaBancariaId: nil
        )
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["puntoDeVentaId"] as? String, "pv-1")
        XCTAssertEqual(json?["tipoVencimiento"] as? String, "contra_pago")
        let items = json?["items"] as? [[String: Any]]
        XCTAssertEqual(items?.count, 1)
        XCTAssertEqual(items?.first?["productoId"] as? String, "p-1")
    }
}

@MainActor
final class SalesServiceTests: XCTestCase {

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
            return Self.ok(#"{"items": [{"ventaId": "v-1", "total": 100}]}"#)
        }

        let sales = try await SalesService(client: makeClient()).list()

        XCTAssertEqual(sales.count, 1)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/sales")
        XCTAssertEqual(captured?.httpMethod, "GET")
    }

    func testGetById() async throws {
        MockURLProtocol.handler = { request in
            XCTAssertTrue(request.url?.absoluteString.hasSuffix("/api/mobile/v1/sales/v-1") ?? false)
            return Self.ok(#"{"ventaId": "v-1", "total": 100}"#)
        }

        let sale = try await SalesService(client: makeClient()).getById("v-1")
        XCTAssertEqual(sale.ventaId, "v-1")
    }

    func testCreate() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"ventaId": "v-9", "total": 100}"#)
        }

        let creada = try await SalesService(client: makeClient()).create(
            SaleCreateRequest(
                puntoDeVentaId: "pv-1", clienteId: nil, empleadoId: nil,
                descuento: nil, observaciones: nil,
                items: [SaleItemRequest(productoId: "p-1", cantidad: 2, precioUnitario: 50)],
                turnoId: nil, metodoPago: nil, montoEfectivo: nil, montoTarjeta: nil,
                montoTransferencia: nil, montoCredito: nil, tipoVencimiento: nil,
                fechaVencimiento: nil, cuentaBancariaId: nil
            )
        )

        XCTAssertEqual(creada.ventaId, "v-9")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/sales/create")
        XCTAssertEqual(captured?.httpMethod, "POST")
        let body = try JSONSerialization.jsonObject(with: requestBodyData(captured) ?? Data()) as? [String: Any]
        XCTAssertEqual(body?["puntoDeVentaId"] as? String, "pv-1")
    }

    func testUpdateUsaPatch() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"ventaId": "v-1", "descuento": 5}"#)
        }

        let actualizada = try await SalesService(client: makeClient()).update(
            id: "v-1",
            SaleUpdateRequest(observaciones: "nueva", descuento: 5)
        )

        XCTAssertEqual(actualizada.descuento, 5)
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/sales/v-1/update")
        XCTAssertEqual(captured?.httpMethod, "PATCH")
    }

    func testCancelEnviaMotivo() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"ventaId": "v-1"}"#)
        }

        _ = try await SalesService(client: makeClient()).cancel(id: "v-1", motivo: "Error de captura")

        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/sales/v-1/cancel")
        XCTAssertEqual(captured?.httpMethod, "POST")
        let body = try JSONSerialization.jsonObject(with: requestBodyData(captured) ?? Data()) as? [String: Any]
        XCTAssertEqual(body?["motivo"] as? String, "Error de captura")
    }
}
