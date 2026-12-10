import Foundation

// MARK: - Servicio

/// Servicio del catálogo del tenant.
struct Servicio: Codable, Identifiable, Equatable, Hashable {
    let servicioId: String
    let nombre: String
    let descripcion: String
    let precio: Double
    let moneda: String
    let createdAt: Date?
    let updatedAt: Date?

    var id: String { servicioId }
}

// MARK: - Respuestas

/// `GET /mobile/v1/servicios` — el backend devuelve `{ items }`.
struct ServiciosResponse: Decodable {
    let items: [Servicio]
}

/// `GET /mobile/v1/servicios/[id]` — el backend devuelve `{ servicio }`.
struct ServicioDetailResponse: Decodable {
    let servicio: Servicio
}
