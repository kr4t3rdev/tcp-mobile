import Foundation

// Modelos de almacenes del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

struct Almacen: Codable, Identifiable, Equatable, Hashable {
    let almacenId: String
    let nombre: String
    let createdAt: Date?
    let updatedAt: Date?

    var id: String { almacenId }
}

struct AlmacenCreateRequest: Codable {
    let nombre: String
}

struct AlmacenUpdateRequest: Codable {
    let nombre: String?
}

struct AlmacenListResponse: Decodable {
    let items: [Almacen]
}

struct AlmacenDeleteResponse: Decodable {
    let id: String
    let eliminado: Bool
}
