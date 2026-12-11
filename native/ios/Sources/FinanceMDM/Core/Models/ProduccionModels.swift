import Foundation
import SwiftUI

// MARK: - Orden de producción

struct OrdenProduccion: Codable, Identifiable, Equatable, Hashable {
    let ordenId: String
    let recetaId: String?
    let recetaNombre: String?
    let productoNombre: String?
    let cantidad: Int
    let estado: String
    let observaciones: String?
    let fechaProduccion: Date?
    let costoMateriales: Double?
    let ingredientes: [IngredienteProduccion]?
    let createdAt: Date?

    var id: String { ordenId }

    var estadoColor: Color {
        switch estado.uppercased() {
        case "COMPLETADA": return .green
        case "EN_PROCESO": return .blue
        case "PENDIENTE": return .orange
        case "CANCELADA": return .secondary
        default: return .blue
        }
    }
}

struct IngredienteProduccion: Codable, Equatable, Hashable {
    let productoNombre: String?
    let cantidad: Double
}

// MARK: - Respuestas

/// `GET /mobile/v1/produccion` — el backend devuelve `{ items, pagination }`.
struct ProduccionResponse: Decodable {
    let items: [OrdenProduccion]
    let pagination: ProduccionPagination?

    struct ProduccionPagination: Decodable {
        let page: Int?
        let limit: Int?
        let total: Int?
        let totalPages: Int?
    }
}

/// `GET /mobile/v1/produccion/[id]` — el backend devuelve `{ orden }`.
struct ProduccionDetailResponse: Decodable {
    let orden: OrdenProduccion
}
