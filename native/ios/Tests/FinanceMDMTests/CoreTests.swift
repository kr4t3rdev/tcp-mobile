import XCTest
@testable import FinanceMDM

final class APIErrorTests: XCTestCase {

    func testMensajesEnEspanol() {
        let cases: [APIError] = [
            .notConfigured,
            .network("timeout"),
            .unauthorized,
            .forbidden(message: nil),
            .forbidden(message: "Sin permiso para este recurso"),
            .validation("El correo es inválido."),
            .server(statusCode: 500, message: nil),
            .server(statusCode: 500, message: "Fallo interno"),
            .decoding,
            .unknown,
        ]
        for error in cases {
            let message = error.errorDescription ?? ""
            XCTAssertFalse(message.isEmpty, "Sin mensaje para \(error)")
        }
    }

    func testValidationRespetaMensajeDelServidor() {
        let message = "El correo es inválido."
        XCTAssertEqual(APIError.validation(message).errorDescription, message)
    }

    func testServerUsaMensajeDelServidorCuandoExiste() {
        XCTAssertEqual(
            APIError.server(statusCode: 500, message: "Fallo interno").errorDescription,
            "Fallo interno"
        )
        XCTAssertFalse(
            APIError.server(statusCode: 500, message: nil).errorDescription?.isEmpty ?? true
        )
    }
}

final class DashboardModelsTests: XCTestCase {

    func testDecodeIncomeExpense() throws {
        let json = """
        {"ingresos": 1500.5, "gastos": 800.25,
         "serie": [{"label": "Sep", "ingresos": 1200, "gastos": 240}]}
        """.data(using: .utf8)!
        let data = try JSONDecoder.tcp.decode(DashboardIncomeExpenseResponse.self, from: json)
        XCTAssertEqual(data.ingresos, 1500.5, accuracy: 0.001)
        XCTAssertEqual(data.gastos, 800.25, accuracy: 0.001)
        XCTAssertEqual(data.serie.count, 1)
        XCTAssertEqual(data.serie[0].label, "Sep")
        XCTAssertEqual(data.serie[0].ingresos, 1200, accuracy: 0.001)
    }

    func testDecodeIncomeExpenseTolerante() throws {
        let json = """
        {"ingresos": "1500.5", "items": [{"fecha": "Oct", "ingresos": 500, "gastos": 100}]}
        """.data(using: .utf8)!
        let data = try JSONDecoder.tcp.decode(DashboardIncomeExpenseResponse.self, from: json)
        XCTAssertEqual(data.ingresos, 1500.5, accuracy: 0.001)
        XCTAssertEqual(data.gastos, 0)
        XCTAssertEqual(data.serie[0].label, "Oct")
    }

    func testDecodeTopProducts() throws {
        let json = """
        {"items": [{"id": "p-1", "nombre": "Café", "cantidad": 10, "total": 500.5}]}
        """.data(using: .utf8)!
        let data = try JSONDecoder.tcp.decode(
            DashboardListResponse<DashboardProductMetric>.self, from: json)
        XCTAssertEqual(data.items.count, 1)
        XCTAssertEqual(data.items[0].id, "p-1")
        XCTAssertEqual(data.items[0].nombre, "Café")
        XCTAssertEqual(data.items[0].cantidad, 10, accuracy: 0.001)
        XCTAssertEqual(data.items[0].total, 500.5, accuracy: 0.001)
    }

    func testDecodeStockDistribution() throws {
        let json = """
        {"items": [{"categoria": "Básicos", "cantidad": 100}]}
        """.data(using: .utf8)!
        let data = try JSONDecoder.tcp.decode(
            DashboardListResponse<DashboardStockSlice>.self, from: json)
        XCTAssertEqual(data.items[0].categoria, "Básicos")
        XCTAssertEqual(data.items[0].cantidad, 100, accuracy: 0.001)
    }

    func testDecodeTransfers() throws {
        let json = """
        {"items": [{"id": "almacen-almacen", "descripcion": "Almacén → Almacén",
                    "monto": 3, "estado": "Completada"}]}
        """.data(using: .utf8)!
        let data = try JSONDecoder.tcp.decode(
            DashboardListResponse<DashboardTransfer>.self, from: json)
        XCTAssertEqual(data.items[0].descripcion, "Almacén → Almacén")
        XCTAssertEqual(data.items[0].monto, 3, accuracy: 0.001)
        XCTAssertEqual(data.items[0].estado, "Completada")
    }

    func testDecodeLowStock() throws {
        let json = """
        {"items": [{"id": "p-2", "nombre": "Azúcar", "stock": 2, "minimo": 5}]}
        """.data(using: .utf8)!
        let data = try JSONDecoder.tcp.decode(
            DashboardListResponse<DashboardLowStockItem>.self, from: json)
        XCTAssertEqual(data.items[0].nombre, "Azúcar")
        XCTAssertEqual(data.items[0].stock, 2, accuracy: 0.001)
        XCTAssertEqual(data.items[0].minimo, 5, accuracy: 0.001)
    }

    func testDecodeValueResponse() throws {
        let json = "{\"value\": 300.75}".data(using: .utf8)!
        let data = try JSONDecoder.tcp.decode(DashboardValueResponse.self, from: json)
        XCTAssertEqual(data.value, 300.75, accuracy: 0.001)
    }

    func testDecodeValueResponseFallback() throws {
        let json = "{\"total\": 200}".data(using: .utf8)!
        let data = try JSONDecoder.tcp.decode(DashboardValueResponse.self, from: json)
        XCTAssertEqual(data.value, 200, accuracy: 0.001)
    }
}

final class APIConfigurationTests: XCTestCase {

    private let key = "financemdm.apiBaseURL"

    override func tearDown() {
        UserDefaults.standard.removeObject(forKey: key)
        super.tearDown()
    }

    func testSinConfiguracion() {
        UserDefaults.standard.removeObject(forKey: key)
        XCTAssertFalse(APIConfiguration.isConfigured)
        XCTAssertNil(APIConfiguration.apiBaseURL)
    }

    func testConstruyeBaseApiV1() {
        UserDefaults.standard.set("https://api.tudominio.com", forKey: key)
        XCTAssertTrue(APIConfiguration.isConfigured)
        XCTAssertEqual(
            APIConfiguration.apiBaseURL?.absoluteString,
            "https://api.tudominio.com/api/mobile/v1"
        )
    }

    func testRechazaURLsInvalidas() {
        UserDefaults.standard.set("no-es-url", forKey: key)
        XCTAssertFalse(APIConfiguration.isConfigured)
    }

    func testToleraSlashFinal() {
        UserDefaults.standard.set("https://api.tudominio.com/", forKey: key)
        XCTAssertEqual(
            APIConfiguration.apiBaseURL?.absoluteString,
            "https://api.tudominio.com/api/mobile/v1"
        )
    }
}
