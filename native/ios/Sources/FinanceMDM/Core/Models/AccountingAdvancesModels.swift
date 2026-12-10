import Foundation

// Modelos de anticipos del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

enum TipoAnticipo: String, Codable, CaseIterable, Identifiable {
    case pago = "PAGO"
    case cobro = "COBRO"

    var id: String { rawValue }

    var title: String {
        switch self {
        case .pago: return "Pago"
        case .cobro: return "Cobro"
        }
    }
}

enum EstadoAnticipo: String, Codable, CaseIterable {
    case reservado = "RESERVADO"
    case ejecutado = "EJECUTADO"
    case anulado = "ANULADO"

    var title: String {
        switch self {
        case .reservado: return "Reservado"
        case .ejecutado: return "Ejecutado"
        case .anulado: return "Anulado"
        }
    }
}

struct Advance: Codable, Identifiable, Equatable, Hashable {
    let anticipoId: String?
    let tipo: TipoAnticipo?
    let montoOriginal: Double?
    let saldoDisponible: Double?
    let moneda: String?
    let estado: EstadoAnticipo?
    /// El contrato la tipa como cadena o nulo.
    let vigenciaHasta: String?

    private enum CodingKeys: String, CodingKey {
        case anticipoId, tipo, montoOriginal, saldoDisponible, moneda, estado, vigenciaHasta
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        anticipoId = try container.decodeIfPresent(String.self, forKey: .anticipoId)
        tipo = try container.decodeIfPresent(TipoAnticipo.self, forKey: .tipo)
        montoOriginal = container.decodeLenientDouble(forKey: .montoOriginal)
        saldoDisponible = container.decodeLenientDouble(forKey: .saldoDisponible)
        moneda = try container.decodeIfPresent(String.self, forKey: .moneda)
        estado = try container.decodeIfPresent(EstadoAnticipo.self, forKey: .estado)
        vigenciaHasta = try container.decodeIfPresent(String.self, forKey: .vigenciaHasta)
    }

    var id: String { anticipoId ?? "" }
}

struct AdvanceCreateRequest: Codable {
    let tipo: TipoAnticipo
    let contratoId: String
    let proveedorId: String?
    let clienteId: String?
    let monto: Double
    let moneda: String
    let cuentaOrigenId: String?
    let tipoPagoOrigenId: String?
    let referenciaExterna: String?
    let vigenciaHasta: Date?
}

struct AdvanceUpdateRequest: Codable {
    let estado: Bool?
    let saldoDisponible: Double?
    let vigenciaHasta: Date?
    let referenciaExterna: String?
}

struct AdvanceExecuteRequest: Codable {
    let contexto: String
    let documentoDestinoId: String
    let montoObjetivo: Double
    let monedaObjetivo: String
    let tasaAplicada: Double?
    let idempotencyKey: String
    let observaciones: String?
}

struct AdvanceRevertRequest: Codable {
    let documentoDestinoId: String
    let montoReverso: Double
    let observaciones: String?
}

struct AdvanceWorkflowResult: Decodable {
    let anticipoId: String?
    let movimientoId: String?
    let documentoDestinoId: String?
    let monto: Double?
    let saldoDisponible: Double?
    let estado: String?
}

struct AdvancesResponse: Decodable {
    let anticipos: [Advance]
}
