import Foundation
import SwiftUI

// MARK: - Gasto

struct Gasto: Codable, Identifiable, Equatable, Hashable {
    let gastoId: String
    let conceptoId: String
    let conceptoNombre: String?
    let monto: Double
    let descripcion: String?
    let comprobante: String?
    let estado: String
    let periodo: String?
    let fecha: Date?
    let createdAt: Date?

    var id: String { gastoId }

    var estadoColor: Color {
        switch estado.uppercased() {
        case "APROBADO", "PAGADO": return .green
        case "REGISTRADO", "PENDIENTE": return .orange
        case "RECHAZADO": return .red
        default: return .blue
        }
    }
}

// MARK: - Respuestas

/// `GET /mobile/v1/gastos` — el backend devuelve `{ items, pagination }`.
struct GastosResponse: Decodable {
    let items: [Gasto]
    let pagination: GastosPagination?

    struct GastosPagination: Decodable {
        let page: Int?
        let limit: Int?
        let total: Int?
        let totalPages: Int?
    }
}

/// `GET /mobile/v1/gastos/[id]` — el backend devuelve `{ gasto }`.
struct GastoDetailResponse: Decodable {
    let gasto: Gasto
}
