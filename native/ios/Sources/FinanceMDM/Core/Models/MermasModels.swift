import Foundation

// MARK: - Merma

/// Registro de merma de inventario.
struct Merma: Codable, Identifiable, Equatable, Hashable {
    let mermaId: String
    let productoId: String?
    let productoNombre: String?
    let productoCodigo: String?
    let cantidad: Double
    let motivo: String
    let createdAt: Date?
    let updatedAt: Date?

    var id: String { mermaId }
}

// MARK: - Respuestas

/// `GET /mobile/v1/mermas` — el backend devuelve `{ items }`.
struct MermasResponse: Decodable {
    let items: [Merma]
}

/// `GET /mobile/v1/mermas/[id]` — el backend devuelve `{ merma }`.
struct MermaDetailResponse: Decodable {
    let merma: Merma
}
