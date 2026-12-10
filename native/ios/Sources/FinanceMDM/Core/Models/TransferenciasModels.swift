import Foundation
import SwiftUI

// MARK: - Transferencia

/// Movimiento de producto entre ubicaciones.
struct Transferencia: Codable, Identifiable, Equatable, Hashable {
    let transferenciaId: String
    let numeroTransferencia: String?
    let productoId: String?
    let productoNombre: String?
    let productoCodigo: String?
    let cantidad: Double
    let costoUnitario: Double
    let costoTotal: Double
    let origenNombre: String?
    let destinoNombre: String?
    let estado: String
    let motivo: String?
    let observaciones: String?
    let creadoPorNombre: String?
    let createdAt: Date?
    let updatedAt: Date?

    var id: String { transferenciaId }

    var estadoColor: Color {
        switch estado.lowercased() {
        case "completada", "completed": return .green
        case "pendiente", "pending": return .orange
        case "aprobada", "approved": return .blue
        case "rechazada", "rejected", "cancelada": return .red
        default: return .secondary
        }
    }
}

// MARK: - Respuestas

/// `GET /mobile/v1/transferencias` — el backend devuelve `{ items, pagination }`.
struct TransferenciasResponse: Decodable {
    let items: [Transferencia]
    let pagination: TransferenciasPagination?

    struct TransferenciasPagination: Decodable {
        let page: Int?
        let limit: Int?
        let total: Int?
        let totalPages: Int?
    }
}

/// `GET /mobile/v1/transferencias/[id]` — el backend devuelve `{ transferencia }`.
struct TransferenciaDetailResponse: Decodable {
    let transferencia: Transferencia
}
