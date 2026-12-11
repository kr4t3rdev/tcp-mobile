import Foundation
import SwiftUI

// MARK: - Oferta

/// Oferta a cliente. Equivale al contrato móvil de `mapOfertaForMobile`.
struct Oferta: Codable, Identifiable, Equatable, Hashable {
    let ofertaId: String
    let numeroOferta: String
    let clienteId: String
    let clienteNombre: String?
    let fechaEmision: Date?
    let fechaVencimiento: Date?
    let estado: String
    let subtotal: Double
    let impuestos: Double
    let total: Double
    let observaciones: String?

    var id: String { ofertaId }

    var estadoColor: Color {
        switch estado.lowercased() {
        case "aceptada", "accepted": return .green
        case "pendiente", "pending", "enviada": return .orange
        case "rechazada", "rejected", "vencida": return .red
        case "cancelada", "cancelled": return .secondary
        default: return .blue
        }
    }
}

// MARK: - Respuestas

/// `GET /mobile/v1/ofertas` — el backend devuelve `{ items }`.
struct OfertasResponse: Decodable {
    let items: [Oferta]
}

/// `GET /mobile/v1/ofertas/[id]` — el backend devuelve `{ oferta }`.
struct OfertaDetailResponse: Decodable {
    let oferta: Oferta
}
