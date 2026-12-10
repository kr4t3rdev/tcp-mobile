import Foundation

// Modelos de configuración contable del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).
// Nota: `POST /accounting/payment-types` no existe en el contrato; la UI no
// ofrece crear tipos de pago.

struct PaymentTypeUpdateRequest: Codable {
    let nombre: String?
    let descripcion: String?
    let requiereCuenta: Bool?
    let cuentaDefecto: String?
    let isActive: Bool?
}

struct Currency: Codable, Identifiable, Equatable, Hashable {
    let monedaId: String?
    let codigo: String?
    let nombre: String?
    let simbolo: String?
    let isActive: Bool?

    var id: String { monedaId ?? codigo ?? "" }
}

struct ExchangeRate: Codable, Identifiable, Equatable, Hashable {
    let tasaId: String?
    let monedaOrigen: String?
    let monedaDestino: String?
    let tasa: Double?
    let fecha: Date?

    private enum CodingKeys: String, CodingKey {
        case tasaId, monedaOrigen, monedaDestino, tasa, fecha
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        tasaId = try container.decodeIfPresent(String.self, forKey: .tasaId)
        monedaOrigen = try container.decodeIfPresent(String.self, forKey: .monedaOrigen)
        monedaDestino = try container.decodeIfPresent(String.self, forKey: .monedaDestino)
        tasa = container.decodeLenientDouble(forKey: .tasa)
        fecha = try container.decodeIfPresent(Date.self, forKey: .fecha)
    }

    var id: String { tasaId ?? "" }
}

struct AuditLog: Codable, Identifiable, Equatable, Hashable {
    let id: String?
    let accion: String?
    let entidad: String?
    let entidadId: String?
    let usuarioId: String?
    let createdAt: Date?

    var identifier: String { id ?? "" }
}

struct CurrenciesResponse: Decodable {
    let items: [Currency]?
}

struct ExchangeRatesResponse: Decodable {
    let items: [ExchangeRate]?
}

struct AuditLogsResponse: Decodable {
    let items: [AuditLog]
    let pagination: Pagination?
}
