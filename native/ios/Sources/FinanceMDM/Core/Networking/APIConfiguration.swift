import Foundation

/// Configuración del endpoint del backend.
///
/// Equivale a `EXPO_PUBLIC_API_BASE_URL` del cliente de referencia:
/// es obligatoria en tiempo de ejecución y puede ser un origen
/// (`https://api.tudominio.com`) o cambiarse desde la pestaña Config.
enum APIConfiguration {
    private static let baseURLDefaultsKey = "financemdm.apiBaseURL"

    /// Base del backend sin el path del API, p. ej. `https://api.tudominio.com`.
    static var baseURL: URL? {
        get {
            if let saved = UserDefaults.standard.string(forKey: baseURLDefaultsKey)?
                .trimmingCharacters(in: .whitespacesAndNewlines),
               !saved.isEmpty,
               let url = URL(string: saved),
               url.scheme != nil, url.host != nil {
                return url
            }
            if let bundled = Bundle.main.object(forInfoDictionaryKey: "API_BASE_URL") as? String,
               let url = URL(string: bundled),
               url.scheme != nil, url.host != nil {
                return url
            }
            return nil
        }
        set {
            UserDefaults.standard.set(newValue?.absoluteString, forKey: baseURLDefaultsKey)
        }
    }

    /// Base completa del API mobile v1: `{BASE_URL}/api/mobile/v1`.
    static var apiBaseURL: URL? {
        guard let base = baseURL else { return nil }
        var url = base
        for part in ["api", "mobile", "v1"] {
            url.appendPathComponent(part)
        }
        return url
    }

    static var isConfigured: Bool { apiBaseURL != nil }
}
