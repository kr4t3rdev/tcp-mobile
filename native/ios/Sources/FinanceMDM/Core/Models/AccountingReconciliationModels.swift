import Foundation

// Modelos de conciliaciones (contabilidad) del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

struct Reconciliation: Codable, Identifiable, Equatable, Hashable {
    let reconciliacionId: String?
    let cuentaId: String?
    let tipoPagoId: String?
    let monto: Double?
    let moneda: String?
    let tasaCambio: Double?
    let montoConvertido: Double?
    let fechaReconciliacion: Date?
    let observaciones: String?

    private enum CodingKeys: String, CodingKey {
        case reconciliacionId, cuentaId, tipoPagoId, monto, moneda
        case tasaCambio, montoConvertido, fechaReconciliacion, observaciones
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        reconciliacionId = try container.decodeIfPresent(String.self, forKey: .reconciliacionId)
        cuentaId = try container.decodeIfPresent(String.self, forKey: .cuentaId)
        tipoPagoId = try container.decodeIfPresent(String.self, forKey: .tipoPagoId)
        monto = container.decodeLenientDouble(forKey: .monto)
        moneda = try container.decodeIfPresent(String.self, forKey: .moneda)
        tasaCambio = container.decodeLenientDouble(forKey: .tasaCambio)
        montoConvertido = container.decodeLenientDouble(forKey: .montoConvertido)
        fechaReconciliacion = try container.decodeIfPresent(Date.self, forKey: .fechaReconciliacion)
        observaciones = try container.decodeIfPresent(String.self, forKey: .observaciones)
    }

    var id: String { reconciliacionId ?? "" }
}

enum ReconciliationActivityType: String, Codable, CaseIterable {
    case venta
    case servicio
    case gasto

    var title: String {
        switch self {
        case .venta: return "Venta"
        case .servicio: return "Servicio"
        case .gasto: return "Gasto"
        }
    }
}

struct ReconciliationActivity: Codable, Identifiable, Equatable {
    let id: String
    let type: ReconciliationActivityType
    let description: String
    let accountName: String
    let amount: Double
    let date: Date
    let reference: String

    private enum CodingKeys: String, CodingKey {
        case id, type, description, accountName, amount, date, reference
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        type = try container.decode(ReconciliationActivityType.self, forKey: .type)
        description = try container.decode(String.self, forKey: .description)
        accountName = try container.decode(String.self, forKey: .accountName)
        amount = container.decodeLenientDouble(forKey: .amount) ?? 0
        date = try container.decode(Date.self, forKey: .date)
        reference = try container.decode(String.self, forKey: .reference)
    }
}

struct ReconciliationModuleStats: Codable, Equatable {
    let pending: Double
    let completedToday: Double
    let totalToday: Double

    private enum CodingKeys: String, CodingKey {
        case pending, completedToday, totalToday
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        pending = container.decodeLenientDouble(forKey: .pending) ?? 0
        completedToday = container.decodeLenientDouble(forKey: .completedToday) ?? 0
        totalToday = container.decodeLenientDouble(forKey: .totalToday) ?? 0
    }
}

struct ReconciliationModules: Codable, Equatable {
    let ventas: ReconciliationModuleStats
    let servicios: ReconciliationModuleStats
    let gastos: ReconciliationModuleStats
}

struct ReconciliationOverviewStats: Codable, Equatable {
    let totalPending: Double
    let completedToday: Double
    let reconciledAmount: Double
    let efficiency: Double

    private enum CodingKeys: String, CodingKey {
        case totalPending, completedToday, reconciledAmount, efficiency
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        totalPending = container.decodeLenientDouble(forKey: .totalPending) ?? 0
        completedToday = container.decodeLenientDouble(forKey: .completedToday) ?? 0
        reconciledAmount = container.decodeLenientDouble(forKey: .reconciledAmount) ?? 0
        efficiency = container.decodeLenientDouble(forKey: .efficiency) ?? 0
    }
}

struct ReconciliationStats: Decodable, Equatable {
    let modules: ReconciliationModules
    let stats: ReconciliationOverviewStats
    let recentActivity: [ReconciliationActivity]
}

struct ReconciliationListResponse: Decodable {
    let items: [Reconciliation]
    let pagination: Pagination?
}

// MARK: - Requests de conciliación (contrato; el cliente de referencia es solo lectura)

struct SaleReconciliationRequest: Codable {
    let ventaId: String
    let cuentaId: String
    let tipoPagoId: String
    let monto: Double
    let moneda: String?
    let fechaReconciliacion: Date?
    let observaciones: String?
}

struct ServiceDistributionRequest: Codable {
    let cuentaId: String
    let tipoPagoId: String
    let monto: Double
    let moneda: String?
    let observaciones: String?
}

struct ServiceReconciliationRequest: Codable {
    let ventaServicioId: String
    let distribuciones: [ServiceDistributionRequest]
    let fechaReconciliacion: Date?
}

enum TipoGastoReconciliacion: String, Codable, CaseIterable {
    case salario
    case gastoDE = "gastoDE"
    case compra
}

enum EstadoGastoReconciliacion: String, Codable, CaseIterable {
    case pendiente = "PENDIENTE"
    case pagada = "PAGADA"
    case parcial = "PARCIAL"
}

struct ExpenseDistributionRequest: Codable {
    let cuentaId: String
    let tipoPagoId: String
    let monto: Double
    let moneda: String?
    let observaciones: String?
}

struct ExpenseReconciliationRequest: Codable {
    let tipoGasto: TipoGastoReconciliacion
    let pgId: String?
    let gastosDEId: String?
    let gastoCompraId: String?
    let referenciaId: String?
    let cuentaId: String?
    let tipoPagoId: String?
    let monto: Double
    let moneda: String?
    let tasaCambio: Double?
    let descripcion: String
    let periodo: String?
    let observaciones: String?
    let estado: EstadoGastoReconciliacion?
    let cuentaPorPagarId: String?
    let numeroTransaccion: String?
    let distribucion: [ExpenseDistributionRequest]?
}
