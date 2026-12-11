import Foundation

// Modelos de reportes contables del API mobile v1.
// Los reportes son heterogéneos: los ítems se decodifican de forma genérica.

// MARK: - Totales

struct ReportTotals: Decodable, Equatable {
    let total: Double?
    let montoTotal: Double?
    let totalIngresos: Double?
    let totalEgresos: Double?
    let flujoNeto: Double?
    let montoConvertidoTotal: Double?
    let saldoPendiente: Double?
    let cantidad: Double?

    private enum CodingKeys: String, CodingKey {
        case total, montoTotal, totalIngresos, totalEgresos
        case flujoNeto, montoConvertidoTotal, saldoPendiente, cantidad
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        total = container.decodeLenientDouble(forKey: .total)
        montoTotal = container.decodeLenientDouble(forKey: .montoTotal)
        totalIngresos = container.decodeLenientDouble(forKey: .totalIngresos)
        totalEgresos = container.decodeLenientDouble(forKey: .totalEgresos)
        flujoNeto = container.decodeLenientDouble(forKey: .flujoNeto)
        montoConvertidoTotal = container.decodeLenientDouble(forKey: .montoConvertidoTotal)
        saldoPendiente = container.decodeLenientDouble(forKey: .saldoPendiente)
        cantidad = container.decodeLenientDouble(forKey: .cantidad)
    }

    /// Pares (etiqueta, valor) no nulos para mostrar en la UI.
    var entries: [(String, Double)] {
        [
            ("Total", total),
            ("Monto total", montoTotal),
            ("Ingresos", totalIngresos),
            ("Egresos", totalEgresos),
            ("Flujo neto", flujoNeto),
            ("Convertido total", montoConvertidoTotal),
            ("Saldo pendiente", saldoPendiente),
            ("Cantidad", cantidad),
        ].compactMap { label, value in
            guard let value else { return nil }
            return (label, value)
        }
    }
}

// MARK: - Valor genérico de reporte

/// Valor heterogéneo de un ítem de reporte.
enum ReportValue: Decodable, Equatable {
    case string(String)
    case number(Double)
    case bool(Bool)
    case null

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if container.decodeNil() {
            self = .null
        } else if let value = try? container.decode(Bool.self) {
            self = .bool(value)
        } else if let value = try? container.decode(Double.self) {
            self = .number(value)
        } else if let value = try? container.decode(String.self) {
            self = .string(value)
        } else {
            self = .null
        }
    }

    var display: String? {
        switch self {
        case .string(let value): return value
        case .number(let value):
            return Formatters.decimal.string(from: NSNumber(value: value)) ?? "\(value)"
        case .bool(let value): return value ? "Sí" : "No"
        case .null: return nil
        }
    }
}

/// Fila genérica de reporte: diccionario de campo → valor.
struct ReportRow: Decodable, Equatable, Identifiable {
    let fields: [(String, ReportValue)]

    private struct AnyKey: CodingKey {
        var stringValue: String
        var intValue: Int?
        init?(stringValue: String) { self.stringValue = stringValue }
        init?(intValue: Int) { self.intValue = intValue; self.stringValue = "\(intValue)" }
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: AnyKey.self)
        var fields: [(String, ReportValue)] = []
        for key in container.allKeys {
            let value = try container.decode(ReportValue.self, forKey: key)
            fields.append((key.stringValue, value))
        }
        self.fields = fields
    }

    static func == (lhs: ReportRow, rhs: ReportRow) -> Bool {
        lhs.fields.map(\.0) == rhs.fields.map(\.0)
            && lhs.fields.map(\.1) == rhs.fields.map(\.1)
    }

    var id: String {
        fields.map { "\($0.0)=\($0.1.display ?? "")" }.joined(separator: "|")
    }

    /// Entradas con valor visible, en orden de llegada.
    var visibleEntries: [(String, String)] {
        fields.compactMap { key, value in
            guard let display = value.display else { return nil }
            return (key, display)
        }
    }
}

// MARK: - Respuesta genérica

/// Cubre las 10 respuestas de reportes (campos opcionales según el reporte).
struct ReportResponse: Decodable {
    let items: [ReportRow]?
    let totales: ReportTotals?
    let estadisticas: ReportStatistics?
    let pagination: Pagination?
    let exportContent: String?
}

// MARK: - Tipos de reporte

/// Los 10 reportes del contrato.
enum ReportKind: String, CaseIterable, Identifiable {
    case summary
    case movements
    case transfers
    case overdueInvoices
    case clientAccountAnalysis
    case exchange
    case exchangeImpact
    case advancesSummary
    case advancesCustomers
    case advancesProviders

    var id: String { rawValue }

    var title: String {
        switch self {
        case .summary: return "Resumen"
        case .movements: return "Movimientos"
        case .transfers: return "Transferencias"
        case .overdueInvoices: return "Facturas vencidas"
        case .clientAccountAnalysis: return "Análisis por cliente"
        case .exchange: return "Tipo de cambio"
        case .exchangeImpact: return "Impacto cambiario"
        case .advancesSummary: return "Anticipos (resumen)"
        case .advancesCustomers: return "Anticipos por cliente"
        case .advancesProviders: return "Anticipos por proveedor"
        }
    }

    var description: String {
        switch self {
        case .summary: return "Totales, cobranzas y pagos"
        case .movements: return "Movimientos contables con filtros"
        case .transfers: return "Reporte de transferencias"
        case .overdueInvoices: return "Facturas vencidas pendientes"
        case .clientAccountAnalysis: return "Estado de cuenta por cliente"
        case .exchange: return "Movimientos con tipo de cambio"
        case .exchangeImpact: return "Impacto del diferencial cambiario"
        case .advancesSummary: return "Resumen de anticipos"
        case .advancesCustomers: return "Anticipos agrupados por cliente"
        case .advancesProviders: return "Anticipos agrupados por proveedor"
        }
    }

    var systemImage: String {
        switch self {
        case .summary: return "chart.pie.fill"
        case .movements: return "list.bullet"
        case .transfers: return "arrow.left.arrow.right"
        case .overdueInvoices: return "exclamationmark.circle.fill"
        case .clientAccountAnalysis: return "person.crop.circle.fill"
        case .exchange: return "dollarsign.arrow.circlepath"
        case .exchangeImpact: return "chart.line.uptrend.xyaxis"
        case .advancesSummary: return "calendar.badge.clock"
        case .advancesCustomers: return "person.2.fill"
        case .advancesProviders: return "truck.box.fill"
        }
    }

    /// Los reportes de anticipos por cliente/proveedor devuelven `Advance`.
    var usesAdvanceItems: Bool {
        self == .advancesCustomers || self == .advancesProviders
    }
}
