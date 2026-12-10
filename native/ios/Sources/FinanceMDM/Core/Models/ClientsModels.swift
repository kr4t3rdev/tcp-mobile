import Foundation

// Modelos de clientes del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

struct Cliente: Codable, Identifiable, Equatable, Hashable {
    let clienteId: String
    let nombre: String
    let direccion: String?
    let telefono: String?
    let logoUrl: String?
    let numeroCuentaCUP: String?
    let numeroCuentaUSD: String?
    let numeroContrato: String?
    let createdAt: Date?
    let updatedAt: Date?

    var id: String { clienteId }
}

struct ClienteCreateRequest: Codable {
    let nombre: String
    let direccion: String?
    let telefono: String?
    let logoUrl: String?
    let numeroCuentaCUP: String?
    let numeroCuentaUSD: String?
    let numeroContrato: String?
}

struct ClienteUpdateRequest: Codable {
    let nombre: String?
    let direccion: String?
    let telefono: String?
    let logoUrl: String?
    let numeroCuentaCUP: String?
    let numeroCuentaUSD: String?
    let numeroContrato: String?
}

struct ClienteListResponse: Decodable {
    let items: [Cliente]
}

struct ClienteDeleteResponse: Decodable {
    let id: String
    let eliminado: Bool
}
