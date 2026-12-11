import Foundation
import SwiftUI

// MARK: - Orden de reparación

struct OrdenReparacion: Codable, Identifiable, Equatable, Hashable {
    let ordenId: String
    let numeroOrden: Int
    let clienteNombre: String?
    let clienteTelefono: String?
    let equipoTipo: String?
    let marca: String
    let modelo: String?
    let numeroSerie: String?
    let accesorios: String?
    let problemaReportado: String
    let diagnosticoTecnico: String?
    let estado: String
    let prioridad: String
    let esGarantia: Bool
    let tecnicoNombre: String?
    let fechaRecepcion: Date?
    let fechaEstimada: Date?
    let fechaEntrega: Date?
    let subtotal: Double?
    let createdAt: Date?

    var id: String { ordenId }

    var estadoColor: Color {
        switch estado.uppercased() {
        case "ENTREGADO", "COMPLETADO": return .green
        case "EN_REPARACION", "DIAGNOSTICO": return .blue
        case "RECIBIDO", "PENDIENTE": return .orange
        case "CANCELADO": return .secondary
        default: return .blue
        }
    }
}

// MARK: - Respuestas

/// `GET /mobile/v1/reparaciones` — el backend devuelve `{ items, pagination }`.
struct ReparacionesResponse: Decodable {
    let items: [OrdenReparacion]
    let pagination: ReparacionesPagination?

    struct ReparacionesPagination: Decodable {
        let page: Int?
        let limit: Int?
        let total: Int?
        let totalPages: Int?
    }
}

/// `GET /mobile/v1/reparaciones/[id]` — el backend devuelve `{ orden }`.
struct ReparacionDetailResponse: Decodable {
    let orden: OrdenReparacion
}
