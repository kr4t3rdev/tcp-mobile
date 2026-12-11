import Foundation

// Modelos de bancos (contabilidad) del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

struct BankAccount: Codable, Identifiable, Equatable, Hashable {
    let cuentaId: String?
    let nombreBanco: String?
    let numeroCuenta: String?
    let tipoCuenta: String?
    let moneda: String?
    let saldo: Double?
    let isActive: Bool?

    private enum CodingKeys: String, CodingKey {
        case cuentaId, nombreBanco, numeroCuenta, tipoCuenta, moneda, saldo, isActive
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        cuentaId = try container.decodeIfPresent(String.self, forKey: .cuentaId)
        nombreBanco = try container.decodeIfPresent(String.self, forKey: .nombreBanco)
        numeroCuenta = try container.decodeIfPresent(String.self, forKey: .numeroCuenta)
        tipoCuenta = try container.decodeIfPresent(String.self, forKey: .tipoCuenta)
        moneda = try container.decodeIfPresent(String.self, forKey: .moneda)
        saldo = container.decodeLenientDouble(forKey: .saldo)
        isActive = try container.decodeIfPresent(Bool.self, forKey: .isActive)
    }

    var id: String { cuentaId ?? "" }
    var displayName: String { nombreBanco ?? numeroCuenta ?? "Cuenta" }
}

struct BankTransfer: Codable, Identifiable, Equatable, Hashable {
    let transferenciaId: String?
    let cuentaOrigenId: String?
    let cuentaDestinoId: String?
    let montoOrigen: Double?
    let montoDestino: Double?
    let tasaCambio: Double?
    let motivo: String?
    let descripcion: String?

    private enum CodingKeys: String, CodingKey {
        case transferenciaId, cuentaOrigenId, cuentaDestinoId
        case montoOrigen, montoDestino, tasaCambio, motivo, descripcion
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        transferenciaId = try container.decodeIfPresent(String.self, forKey: .transferenciaId)
        cuentaOrigenId = try container.decodeIfPresent(String.self, forKey: .cuentaOrigenId)
        cuentaDestinoId = try container.decodeIfPresent(String.self, forKey: .cuentaDestinoId)
        montoOrigen = container.decodeLenientDouble(forKey: .montoOrigen)
        montoDestino = container.decodeLenientDouble(forKey: .montoDestino)
        tasaCambio = container.decodeLenientDouble(forKey: .tasaCambio)
        motivo = try container.decodeIfPresent(String.self, forKey: .motivo)
        descripcion = try container.decodeIfPresent(String.self, forKey: .descripcion)
    }

    var id: String { transferenciaId ?? "" }
}

struct BankTransferCreateRequest: Codable {
    let cuentaOrigenId: String
    let cuentaDestinoId: String
    let montoOrigen: Double
    let montoDestino: Double?
    let motivo: String
    let descripcion: String?
    let tasaCambio: Double?
    let monedaPrincipal: String?
}

struct BankTransferValidationRequest: Codable {
    let cuentaOrigenId: String
    let cuentaDestinoId: String
    let monto: Double
    let motivo: String
    let descripcion: String?
}

/// Resultado de `POST /accounting/bank-transfers/validate`.
/// La forma exacta la define el backend; se decodifica de forma tolerante.
struct BankTransferValidation: Decodable {
    let valid: Bool
    let message: String?

    private enum CodingKeys: String, CodingKey {
        case valid, message, success
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        if let valid = try? container.decode(Bool.self, forKey: .valid) {
            self.valid = valid
        } else if let success = try? container.decode(Bool.self, forKey: .success) {
            self.valid = success
        } else {
            self.valid = false
        }
        self.message = try? container.decode(String.self, forKey: .message)
    }
}

enum TipoAjuste: String, Codable, CaseIterable, Identifiable {
    case ingreso
    case egreso

    var id: String { rawValue }

    var title: String {
        switch self {
        case .ingreso: return "Ingreso"
        case .egreso: return "Egreso"
        }
    }
}

struct BankAdjustment: Codable, Identifiable, Equatable, Hashable {
    let ajusteId: String?
    let cuentaId: String?
    let tipo: TipoAjuste?
    let monto: Double?
    let moneda: String?
    let descripcion: String?
    let motivo: String?

    private enum CodingKeys: String, CodingKey {
        case ajusteId, cuentaId, tipo, monto, moneda, descripcion, motivo
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        ajusteId = try container.decodeIfPresent(String.self, forKey: .ajusteId)
        cuentaId = try container.decodeIfPresent(String.self, forKey: .cuentaId)
        tipo = try container.decodeIfPresent(TipoAjuste.self, forKey: .tipo)
        monto = container.decodeLenientDouble(forKey: .monto)
        moneda = try container.decodeIfPresent(String.self, forKey: .moneda)
        descripcion = try container.decodeIfPresent(String.self, forKey: .descripcion)
        motivo = try container.decodeIfPresent(String.self, forKey: .motivo)
    }

    var id: String { ajusteId ?? "" }
}

struct BankAdjustmentRequest: Codable {
    let cuentaId: String
    let tipo: TipoAjuste
    let monto: Double
    let moneda: String?
    let descripcion: String
    let motivo: String
}

struct BankAccountTransaction: Codable, Identifiable, Equatable {
    let transaccionId: String
    let fecha: Date
    let tipoMovimiento: String
    let descripcion: String
    let montoOriginal: Double
    let monedaOriginal: String
    let tasaCambio: Double?
    let montoConvertido: Double
    let observaciones: String?

    private enum CodingKeys: String, CodingKey {
        case transaccionId, fecha, tipoMovimiento, descripcion
        case montoOriginal, monedaOriginal, tasaCambio, montoConvertido, observaciones
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        transaccionId = try container.decode(String.self, forKey: .transaccionId)
        fecha = try container.decode(Date.self, forKey: .fecha)
        tipoMovimiento = try container.decode(String.self, forKey: .tipoMovimiento)
        descripcion = try container.decode(String.self, forKey: .descripcion)
        montoOriginal = container.decodeLenientDouble(forKey: .montoOriginal) ?? 0
        monedaOriginal = try container.decode(String.self, forKey: .monedaOriginal)
        tasaCambio = container.decodeLenientDouble(forKey: .tasaCambio)
        montoConvertido = container.decodeLenientDouble(forKey: .montoConvertido) ?? 0
        observaciones = try container.decodeIfPresent(String.self, forKey: .observaciones)
    }

    var id: String { transaccionId }
}

// MARK: - Respuestas de listado

struct BankAccountsResponse: Decodable {
    let items: [BankAccount]
}

struct BankTransfersResponse: Decodable {
    let items: [BankTransfer]
    let pagination: Pagination?
}

struct BankAdjustmentsResponse: Decodable {
    let items: [BankAdjustment]
    let cuentaBancaria: BankAccount?
    let pagination: Pagination?
}

struct BankAccountHistoryResponse: Decodable {
    let transacciones: [BankAccountTransaction]
    let pagination: Pagination?
}
