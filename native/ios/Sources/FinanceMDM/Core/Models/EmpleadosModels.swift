import Foundation

// MARK: - Empleado

struct Empleado: Codable, Identifiable, Equatable, Hashable {
    let empleadoId: String
    let nombre: String
    let apellido: String
    let telefono: String?
    let cargo: String
    let salarioBases: Int
    let comisionPct: Int?
    let metaMensual: Int?
    let fechaContratacion: Date?
    let esTiempoCompleto: Bool
    let diasVacacionesAnuales: Int?
    let vacationDaysAccrued: Int?
    let vacationDaysUsed: Int?
    let createdAt: Date?

    var id: String { empleadoId }

    var nombreCompleto: String {
        "\(nombre) \(apellido)".trimmingCharacters(in: .whitespaces)
    }
}

// MARK: - Respuestas

/// `GET /mobile/v1/empleados` — el backend devuelve `{ items, pagination }`.
struct EmpleadosResponse: Decodable {
    let items: [Empleado]
    let pagination: EmpleadosPagination?

    struct EmpleadosPagination: Decodable {
        let page: Int?
        let limit: Int?
        let total: Int?
        let totalPages: Int?
    }
}

/// `GET /mobile/v1/empleados/[id]` — el backend devuelve `{ empleado }`.
struct EmpleadoDetailResponse: Decodable {
    let empleado: Empleado
}
