import Foundation

// Modelos de ventas del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

struct Sale: Codable, Identifiable, Equatable, Hashable {
    let ventaId: String?
    let puntoDeVentaId: String?
    let clienteId: String?
    let empleadoId: String?
    let subtotal: Double?
    let descuento: Double?
    let total: Double?
    let observaciones: String?
    let items: [SaleItem]?
    let createdAt: Date?

    private enum CodingKeys: String, CodingKey {
        case ventaId, puntoDeVentaId, clienteId, empleadoId
        case subtotal, descuento, total, observaciones, items, createdAt
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        ventaId = try container.decodeIfPresent(String.self, forKey: .ventaId)
        puntoDeVentaId = try container.decodeIfPresent(String.self, forKey: .puntoDeVentaId)
        clienteId = try container.decodeIfPresent(String.self, forKey: .clienteId)
        empleadoId = try container.decodeIfPresent(String.self, forKey: .empleadoId)
        subtotal = container.decodeLenientDouble(forKey: .subtotal)
        descuento = container.decodeLenientDouble(forKey: .descuento)
        total = container.decodeLenientDouble(forKey: .total)
        observaciones = try container.decodeIfPresent(String.self, forKey: .observaciones)
        items = try container.decodeIfPresent([SaleItem].self, forKey: .items)
        createdAt = try container.decodeIfPresent(Date.self, forKey: .createdAt)
    }

    /// Identidad estable: el backend siempre envía `ventaId`.
    var id: String { ventaId ?? "" }

    var displayTitle: String {
        if let ventaId, ventaId.count > 8 {
            return "Venta …\(ventaId.suffix(6))"
        }
        return ventaId ?? "Venta"
    }
}

struct SaleItem: Codable, Equatable, Hashable {
    let id: String?
    let productoId: String?
    let cantidad: Double?
    let precioUnitario: Double?
    let total: Double?

    private enum CodingKeys: String, CodingKey {
        case id, productoId, cantidad, precioUnitario, total
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decodeIfPresent(String.self, forKey: .id)
        productoId = try container.decodeIfPresent(String.self, forKey: .productoId)
        cantidad = container.decodeLenientDouble(forKey: .cantidad)
        precioUnitario = container.decodeLenientDouble(forKey: .precioUnitario)
        total = container.decodeLenientDouble(forKey: .total)
    }

    /// Total calculado cuando el backend no lo envía.
    var computedTotal: Double? {
        if let total { return total }
        if let cantidad, let precioUnitario { return cantidad * precioUnitario }
        return nil
    }
}

/// `GET /sales` → `{items}`.
struct SalesResponse: Decodable {
    let items: [Sale]
}

/// Tipo de vencimiento para ventas a crédito.
enum TipoVencimiento: String, Codable, CaseIterable, Identifiable {
    case contraPago = "contra_pago"
    case fecha
    case plazo

    var id: String { rawValue }

    var title: String {
        switch self {
        case .contraPago: return "Contra pago"
        case .fecha: return "Fecha"
        case .plazo: return "Plazo"
        }
    }
}

struct SaleItemRequest: Codable {
    let productoId: String
    let cantidad: Double
    let precioUnitario: Double
}

struct SaleCreateRequest: Codable {
    let puntoDeVentaId: String
    let clienteId: String?
    let empleadoId: String?
    let descuento: Double?
    let observaciones: String?
    let items: [SaleItemRequest]
    let turnoId: String?
    let metodoPago: String?
    let montoEfectivo: Double?
    let montoTarjeta: Double?
    let montoTransferencia: Double?
    let montoCredito: Double?
    let tipoVencimiento: TipoVencimiento?
    let fechaVencimiento: String?
    let cuentaBancariaId: String?
}

struct SaleUpdateRequest: Codable {
    let observaciones: String?
    let descuento: Double?
}

struct SaleCancelRequest: Codable {
    let motivo: String?
}
