import Foundation
import SwiftUI

// MARK: - Factura

/// Factura del tenant. Equivale a `FacturaReadRecord` del backend.
struct Factura: Codable, Identifiable, Equatable, Hashable {
    let idFactura: String
    let numeroFactura: String
    let tipoDocumento: String
    let ventaId: String?
    let clienteId: String
    let clienteNombre: String?
    let subtotal: Double
    let impuestos: Double
    let descuento: Double
    let total: Double
    let cargoTransporte: Double
    let estado: String
    let fechaEmision: Date?
    let fechaVencimiento: Date?
    let observaciones: String?
    let createdAt: Date?

    private enum CodingKeys: String, CodingKey {
        case idFactura, numeroFactura, tipoDocumento, ventaId, clienteId
        case subtotal, impuestos, descuento, total, cargoTransporte
        case estado, fechaEmision, fechaVencimiento, observaciones, createdAt
        case cliente
    }

    private enum ClienteKeys: String, CodingKey {
        case nombre
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        idFactura = try container.decode(String.self, forKey: .idFactura)
        numeroFactura = try container.decode(String.self, forKey: .numeroFactura)
        tipoDocumento = try container.decode(String.self, forKey: .tipoDocumento)
        ventaId = try container.decodeIfPresent(String.self, forKey: .ventaId)
        clienteId = try container.decode(String.self, forKey: .clienteId)
        subtotal = try container.decodeIfPresent(Double.self, forKey: .subtotal) ?? 0
        impuestos = try container.decodeIfPresent(Double.self, forKey: .impuestos) ?? 0
        descuento = try container.decodeIfPresent(Double.self, forKey: .descuento) ?? 0
        total = try container.decodeIfPresent(Double.self, forKey: .total) ?? 0
        cargoTransporte = try container.decodeIfPresent(Double.self, forKey: .cargoTransporte) ?? 0
        estado = try container.decode(String.self, forKey: .estado)
        fechaEmision = try container.decodeIfPresent(Date.self, forKey: .fechaEmision)
        fechaVencimiento = try container.decodeIfPresent(Date.self, forKey: .fechaVencimiento)
        observaciones = try container.decodeIfPresent(String.self, forKey: .observaciones)
        createdAt = try container.decodeIfPresent(Date.self, forKey: .createdAt)
        if let cliente = try? container.nestedContainer(keyedBy: ClienteKeys.self, forKey: .cliente) {
            clienteNombre = try cliente.decodeIfPresent(String.self, forKey: .nombre)
        } else {
            clienteNombre = nil
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(idFactura, forKey: .idFactura)
        try container.encode(numeroFactura, forKey: .numeroFactura)
        try container.encode(tipoDocumento, forKey: .tipoDocumento)
        try container.encodeIfPresent(ventaId, forKey: .ventaId)
        try container.encode(clienteId, forKey: .clienteId)
        try container.encode(subtotal, forKey: .subtotal)
        try container.encode(impuestos, forKey: .impuestos)
        try container.encode(descuento, forKey: .descuento)
        try container.encode(total, forKey: .total)
        try container.encode(cargoTransporte, forKey: .cargoTransporte)
        try container.encode(estado, forKey: .estado)
        try container.encodeIfPresent(fechaEmision, forKey: .fechaEmision)
        try container.encodeIfPresent(fechaVencimiento, forKey: .fechaVencimiento)
        try container.encodeIfPresent(observaciones, forKey: .observaciones)
        try container.encodeIfPresent(createdAt, forKey: .createdAt)
    }

    var id: String { idFactura }

    /// Color del badge según el estado.
    var estadoColor: EstadoFacturaColor {
        switch estado.lowercased() {
        case "pagada", "paid": return .green
        case "pendiente", "pending", "emitida": return .orange
        case "vencida", "overdue": return .red
        case "anulada", "cancelled": return .gray
        default: return .blue
        }
    }
}

enum EstadoFacturaColor {
    case green, orange, red, gray, blue

    var color: Color {
        switch self {
        case .green: return .green
        case .orange: return .orange
        case .red: return .red
        case .gray: return .secondary
        case .blue: return .blue
        }
    }
}

// MARK: - Respuestas

/// `GET /mobile/v1/facturas` — el backend devuelve `{ data, pagination }`.
struct FacturasResponse: Decodable {
    let data: [Factura]
    let pagination: PaginationInfo?

    struct PaginationInfo: Decodable {
        let page: Int?
        let limit: Int?
        let total: Int?
        let totalPages: Int?
    }
}

/// `GET /mobile/v1/facturas/[id]` — el backend devuelve `{ factura }`.
struct FacturaDetailResponse: Decodable {
    let factura: Factura
}
