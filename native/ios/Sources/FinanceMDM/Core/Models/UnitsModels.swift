import Foundation

// MARK: - Unidad

/// Unidad de medida del tenant. Equivale al modelo `unidad` del backend.
struct Unidad: Codable, Identifiable, Equatable, Hashable {
    let unidadId: String
    let nombre: String
    let simbolo: String?

    var id: String { unidadId }
}

// MARK: - Respuestas

/// `GET /mobile/v1/units` — el backend devuelve `{ items }`.
struct UnidadListResponse: Decodable {
    let items: [Unidad]
}

/// `POST /mobile/v1/units/create`, `PUT /mobile/v1/units/[id]` —
/// el backend devuelve `{ unit }`.
struct UnidadResponse: Decodable {
    let unit: Unidad
}

/// `DELETE /mobile/v1/units/[id]` — el backend devuelve `{ deleted }`.
struct UnidadDeleteResponse: Decodable {
    let deleted: Bool
}

// MARK: - Requests

struct UnidadCreateRequest: Encodable {
    let nombre: String
    let simbolo: String?
}

struct UnidadUpdateRequest: Encodable {
    let nombre: String?
    let simbolo: String?
}
