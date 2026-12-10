import Foundation

// Modelos de cuentas por cobrar y pagar del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

struct AccountReceivable: Codable, Identifiable, Equatable, Hashable {
    let id: String?
    let montoDeuda: Double?
    let montoPagado: Double?
    let estado: String?
    /// El contrato la tipa como cadena o nulo.
    let fechaVencimiento: String?

    private enum CodingKeys: String, CodingKey {
        case id, montoDeuda, montoPagado, estado, fechaVencimiento
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decodeIfPresent(String.self, forKey: .id)
        montoDeuda = container.decodeLenientDouble(forKey: .montoDeuda)
        montoPagado = container.decodeLenientDouble(forKey: .montoPagado)
        estado = try container.decodeIfPresent(String.self, forKey: .estado)
        fechaVencimiento = try container.decodeIfPresent(String.self, forKey: .fechaVencimiento)
    }

    var identifier: String { id ?? "" }
}

struct AccountPayable: Codable, Identifiable, Equatable, Hashable {
    let cuentaPorPagarId: String?
    let numeroFactura: String?
    let montoDeuda: Double?
    let montoPagado: Double?
    let saldoPendiente: Double?
    let moneda: String?
    let estado: String?
    /// El contrato la tipa como cadena o nulo.
    let fechaVencimiento: String?

    private enum CodingKeys: String, CodingKey {
        case cuentaPorPagarId, numeroFactura, montoDeuda, montoPagado
        case saldoPendiente, moneda, estado, fechaVencimiento
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        cuentaPorPagarId = try container.decodeIfPresent(String.self, forKey: .cuentaPorPagarId)
        numeroFactura = try container.decodeIfPresent(String.self, forKey: .numeroFactura)
        montoDeuda = container.decodeLenientDouble(forKey: .montoDeuda)
        montoPagado = container.decodeLenientDouble(forKey: .montoPagado)
        saldoPendiente = container.decodeLenientDouble(forKey: .saldoPendiente)
        moneda = try container.decodeIfPresent(String.self, forKey: .moneda)
        estado = try container.decodeIfPresent(String.self, forKey: .estado)
        fechaVencimiento = try container.decodeIfPresent(String.self, forKey: .fechaVencimiento)
    }

    var id: String { cuentaPorPagarId ?? "" }
}

/// Métricas de CxC (`{total, pendiente, pagado, vencido}`).
struct ReceivableMetrics: Decodable, Equatable {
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

struct ReceivablesResponse: Decodable {
    let items: [AccountReceivable]
    let pagination: Pagination?
}

/// Estadísticas genéricas del backend (bolsa de métricas opcionales).
struct ReportStatistics: Decodable, Equatable {
    let totalRegistros: Double?
    let montoTotal: Double?

    private enum CodingKeys: String, CodingKey {
        case totalRegistros, montoTotal
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        totalRegistros = container.decodeLenientDouble(forKey: .totalRegistros)
        montoTotal = container.decodeLenientDouble(forKey: .montoTotal)
    }
}

struct PayablesResponse: Decodable {
    let items: [AccountPayable]
    let pagination: Pagination?
    let metricas: ReportStatistics?
}
