import Foundation

// MARK: - PuntoVenta

struct PuntoVenta: Codable, Identifiable, Equatable, Hashable {
    let pvId: String
    let nombre: String
    let ubicacion: String?
    let tipoCaja: String?
    let listaPrecioNombre: String?
    let createdAt: Date?

    var id: String { pvId }
}

// MARK: - Respuestas

/// `GET /mobile/v1/puntos-venta` — el backend devuelve `{ items }`.
struct PuntosVentaResponse: Decodable {
    let items: [PuntoVenta]
}

/// `GET /mobile/v1/puntos-venta/[id]` — el backend devuelve `{ puntoVenta }`.
struct PuntoVentaDetailResponse: Decodable {
    let puntoVenta: PuntoVenta
}
