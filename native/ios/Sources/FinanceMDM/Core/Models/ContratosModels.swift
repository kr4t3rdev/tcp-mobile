import Foundation
import SwiftUI

// MARK: - Contrato

/// Contrato con cliente o proveedor.
struct Contrato: Codable, Identifiable, Equatable, Hashable {
    let contratoId: String
    let clienteId: String?
    let clienteNombre: String?
    let numeroContrato: String?
    let observaciones: String?
    let monto: Double
    let estado: String
    let fechaInicio: Date?
    let fechaFin: Date?
    let createdAt: Date?

    var id: String { contratoId }

    var estadoColor: Color {
        switch estado.lowercased() {
        case "activo", "vigente": return .green
        case "pendiente", "borrador": return .orange
        case "finalizado", "completado": return .blue
        case "cancelado", "anulado": return .secondary
        default: return .blue
        }
    }
}

// MARK: - Respuestas

/// `GET /mobile/v1/contratos` — el backend devuelve `{ items }`.
struct ContratosResponse: Decodable {
    let items: [Contrato]
}

/// `GET /mobile/v1/contratos/[id]` — el backend devuelve `{ contrato }`.
struct ContratoDetailResponse: Decodable {
    let contrato: Contrato
}
