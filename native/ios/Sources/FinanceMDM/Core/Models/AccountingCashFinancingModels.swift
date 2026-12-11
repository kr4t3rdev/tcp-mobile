import Foundation

// Modelos de préstamos y deudas cash del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

struct CashLoan: Codable, Identifiable, Equatable, Hashable {
    let id: String?
    let clienteId: String?
    let montoCapital: Double?
    let moneda: String?
    let tasaInteres: Double?
    let fechaVencimiento: String?
    let estado: String?
    let cuentaBancariaId: String?

    private enum CodingKeys: String, CodingKey {
        case id, clienteId, montoCapital, moneda, tasaInteres
        case fechaVencimiento, estado, cuentaBancariaId
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decodeIfPresent(String.self, forKey: .id)
        clienteId = try container.decodeIfPresent(String.self, forKey: .clienteId)
        montoCapital = container.decodeLenientDouble(forKey: .montoCapital)
        moneda = try container.decodeIfPresent(String.self, forKey: .moneda)
        tasaInteres = container.decodeLenientDouble(forKey: .tasaInteres)
        fechaVencimiento = try container.decodeIfPresent(String.self, forKey: .fechaVencimiento)
        estado = try container.decodeIfPresent(String.self, forKey: .estado)
        cuentaBancariaId = try container.decodeIfPresent(String.self, forKey: .cuentaBancariaId)
    }

    var identifier: String { id ?? "" }
}

struct CashDebt: Codable, Identifiable, Equatable, Hashable {
    let id: String?
    let proveedorId: String?
    let montoCapital: Double?
    let moneda: String?
    let tasaInteres: Double?
    let fechaVencimiento: String?
    let estado: String?
    let cuentaBancariaId: String?

    private enum CodingKeys: String, CodingKey {
        case id, proveedorId, montoCapital, moneda, tasaInteres
        case fechaVencimiento, estado, cuentaBancariaId
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decodeIfPresent(String.self, forKey: .id)
        proveedorId = try container.decodeIfPresent(String.self, forKey: .proveedorId)
        montoCapital = container.decodeLenientDouble(forKey: .montoCapital)
        moneda = try container.decodeIfPresent(String.self, forKey: .moneda)
        tasaInteres = container.decodeLenientDouble(forKey: .tasaInteres)
        fechaVencimiento = try container.decodeIfPresent(String.self, forKey: .fechaVencimiento)
        estado = try container.decodeIfPresent(String.self, forKey: .estado)
        cuentaBancariaId = try container.decodeIfPresent(String.self, forKey: .cuentaBancariaId)
    }

    var identifier: String { id ?? "" }
}

struct CashLoanCreateRequest: Codable {
    let clienteId: String
    let montoCapital: Double
    let moneda: String?
    let tasaInteres: Double?
    let tasaCambioAlCrear: Double?
    let fechaVencimiento: Date?
    let observaciones: String?
    let cuentaBancariaId: String
}

struct CashDebtCreateRequest: Codable {
    let proveedorId: String
    let montoCapital: Double
    let moneda: String?
    let tasaInteres: Double?
    let fechaVencimiento: Date?
    let observaciones: String?
    let comprobanteUrl: String?
    let cuentaBancariaId: String
}

struct CashOperationUpdateRequest: Codable {
    let fechaVencimiento: Date?
    let tasaInteres: Double?
    let observaciones: String?
}

struct CashPaymentRequest: Codable {
    let monto: Double
    let cuentaId: String
    let tipoPagoId: String
    let moneda: String?
    let tasaCambio: Double?
    let observaciones: String?
}

/// Stats de préstamos/deudas (`{total, pendiente, pagado, vencido}`).
struct CashFinancingStats: Decodable, Equatable {
    let total: Double?
    let pendiente: Double?
    let pagado: Double?
    let vencido: Double?

    private enum CodingKeys: String, CodingKey {
        case total, pendiente, pagado, vencido
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        total = container.decodeLenientDouble(forKey: .total)
        pendiente = container.decodeLenientDouble(forKey: .pendiente)
        pagado = container.decodeLenientDouble(forKey: .pagado)
        vencido = container.decodeLenientDouble(forKey: .vencido)
    }
}

struct CashLoansResponse: Decodable {
    let items: [CashLoan]
    let pagination: Pagination?
}

struct CashDebtsResponse: Decodable {
    let items: [CashDebt]
    let pagination: Pagination?
}

// MARK: - Tipos de pago (compartido; la sección Configuración lo amplía)

struct PaymentType: Codable, Identifiable, Equatable, Hashable {
    let tipoId: String?
    let nombre: String?
    let descripcion: String?
    let requiereCuenta: Bool?
    let cuentaDefecto: String?
    let isActive: Bool?

    var id: String { tipoId ?? "" }
}

struct PaymentTypesResponse: Decodable {
    let items: [PaymentType]
}
