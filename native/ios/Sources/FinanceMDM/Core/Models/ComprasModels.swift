import Foundation
import SwiftUI

// MARK: - Compra

/// Compra de productos a proveedor. Equivale al documento de compra del backend.
struct Compra: Codable, Identifiable, Equatable, Hashable {
    let compraId: String
    let numeroFactura: String?
    let proveedorId: String?
    let proveedorNombre: String?
    let fechaCompra: Date?
    let estado: String
    let tipoOperacion: String?
    let formaPago: String?
    let subtotal: Double
    let impuestos: Double
    let total: Double
    let descuento: Double?
    let observaciones: String?
    let items: [CompraItem]?

    var id: String { compraId }

    var estadoColor: Color {
        switch estado.lowercased() {
        case "completada", "recibida": return .green
        case "pendiente", "parcial": return .orange
        case "anulada", "cancelada": return .secondary
        default: return .blue
        }
    }
}

struct CompraItem: Codable, Equatable, Hashable {
    let itemId: String?
    let productoId: String?
    let productoNombre: String?
    let cantidad: Double
    let precioUnitario: Double
    let subtotal: Double
}

// MARK: - Respuestas

/// `GET /mobile/v1/compras` — el backend devuelve `{ items, pagination }`.
struct ComprasResponse: Decodable {
    let items: [Compra]
    let pagination: ComprasPagination?

    struct ComprasPagination: Decodable {
        let page: Int?
        let limit: Int?
        let total: Int?
        let totalPages: Int?
    }
}

/// `GET /mobile/v1/compras/[id]` — el backend devuelve `{ compra }`.
struct CompraDetailResponse: Decodable {
    let compra: Compra
}
