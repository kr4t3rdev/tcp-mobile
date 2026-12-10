import Foundation

// Modelos de proveedores del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

struct Proveedor: Codable, Identifiable, Equatable, Hashable {
    let vendorId: String
    let nombre: String
    let contacto: String?
    let direccion: String?
    let telefono: String?
    let cuentaCUP: String?
    let cuentaUSD: String?
    let logo: String?
    let contrato: String?
    let vendorCode: String?
    let createdAt: Date?
    let updatedAt: Date?

    var id: String { vendorId }
}

struct ProveedorCreateRequest: Codable {
    let nombre: String
    let contacto: String?
    let direccion: String?
    let telefono: String?
    let cuentaCUP: String?
    let cuentaUSD: String?
    let logo: String?
    let contrato: String?
}

struct ProveedorUpdateRequest: Codable {
    let nombre: String?
    let contacto: String?
    let direccion: String?
    let telefono: String?
    let cuentaCUP: String?
    let cuentaUSD: String?
    let logo: String?
    let contrato: String?
}

struct ProveedorListResponse: Decodable {
    let items: [Proveedor]
}

struct ProveedorDeleteResponse: Decodable {
    let id: String
    let eliminado: Bool
}
