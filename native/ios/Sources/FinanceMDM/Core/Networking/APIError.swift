import Foundation

/// Errores del API con mensajes en español neutro, listos para mostrar al usuario.
enum APIError: LocalizedError, Equatable {
    case notConfigured
    case network(String)
    case unauthorized
    case forbidden(message: String?)
    case validation(String)
    /// Error 400/422 con un código estable del contrato (por ejemplo
    /// `INVALID_SYNC_CURSOR`).
    case validationCode(message: String, code: String)
    case server(statusCode: Int, message: String?)
    /// El servidor rechazó la petición con 401 y la renovación de sesión falló
    /// de forma temporal. Se conservan las credenciales, pero el origen fue un
    /// 401: no se permite servir la caché offline.
    ///
    /// - `reason`: descripción del fallo de la renovación.
    /// - `statusCode`: código del servidor cuando lo hubo (nil si fue red).
    case refreshUnavailable(reason: String, statusCode: Int?)
    /// El endpoint de renovación rechazó la petición de forma definitiva
    /// (por ejemplo, usuario inactivo o token inválido). La sesión ya no es
    /// recuperable: se cierra y hay que iniciar sesión de nuevo.
    case refreshRejected(statusCode: Int, message: String?)
    case decoding
    case unknown

    var errorDescription: String? {
        switch self {
        case .notConfigured:
            return "Configura la dirección del servidor para continuar."
        case .network(let detail):
            return "Error de red: \(detail). Revisa tu conexión e inténtalo de nuevo."
        case .unauthorized:
            return "Tu sesión expiró. Inicia sesión de nuevo."
        case .forbidden(let message):
            return message ?? "No tienes permiso para realizar esta acción."
        case .validation(let message):
            return message
        case .validationCode(let message, _):
            return message
        case .server(_, let message):
            return message ?? "El servidor devolvió un error. Inténtalo más tarde."
        case .refreshUnavailable(let reason, _):
            return "No se pudo renovar la sesión: \(reason). Revisa tu conexión e inténtalo de nuevo."
        case .refreshRejected(_, let message):
            return message ?? "Tu sesión ya no es válida. Inicia sesión de nuevo."
        case .decoding:
            return "Respuesta inesperada del servidor."
        case .unknown:
            return "Ocurrió un error inesperado."
        }
    }
}

extension APIError {
    /// Un fallo de red o del servidor no acredita que la sesión haya expirado
    /// ni que los datos cacheados sean inválidos.
    ///
    /// `.refreshUnavailable` queda fuera a propósito: el servidor ya había
    /// respondido 401, así que la caché no debe mostrarse aunque la renovación
    /// haya fallado por red o 5xx.
    var allowsOfflineFallback: Bool {
        switch self {
        case .network:
            return true
        case .server(let statusCode, _):
            return statusCode >= 500
        default:
            return false
        }
    }
}
