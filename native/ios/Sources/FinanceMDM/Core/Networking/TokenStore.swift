import Foundation
import Security

/// Contrato de persistencia del refresh token. Permite inyectar un fake en
/// pruebas sin tocar el Keychain del dispositivo.
protocol RefreshTokenStoring: Sendable {
    func loadRefreshToken() -> String?
    @discardableResult
    func saveRefreshToken(_ token: String) -> Bool
    func deleteRefreshToken()
}

struct KeychainRefreshTokenStore: RefreshTokenStoring {
    static let shared = KeychainRefreshTokenStore()

    func loadRefreshToken() -> String? {
        TokenStore.loadRefreshToken()
    }

    @discardableResult
    func saveRefreshToken(_ token: String) -> Bool {
        TokenStore.saveRefreshToken(token)
    }

    func deleteRefreshToken() {
        TokenStore.deleteRefreshToken()
    }
}

/// Almacenamiento seguro de la sesión.
///
/// Reglas (iguales que el cliente de referencia con `expo-secure-store`):
/// - Solo el **refresh token** se persiste, en el Keychain.
/// - El **access token** vive únicamente en memoria (lo guarda `APIClient`).
/// - Los tests nunca tocan el Keychain del dispositivo: usan un fake en memoria.
enum TokenStore {
    private static let service = "dev.kr4t3r.financemdm"
    private static let account = "refreshToken"

    @discardableResult
    static func saveRefreshToken(_ token: String) -> Bool {
        let data = Data(token.utf8)
        let query = baseQuery()
        var attributes = query
        attributes[kSecValueData as String] = data
        attributes[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock

        let status = SecItemAdd(attributes as CFDictionary, nil)
        if status == errSecDuplicateItem {
            let update: [String: Any] = [
                kSecValueData as String: data,
                kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock,
            ]
            return SecItemUpdate(query as CFDictionary, update as CFDictionary) == errSecSuccess
        }
        return status == errSecSuccess
    }

    static func loadRefreshToken() -> String? {
        var query = baseQuery()
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else {
            return nil
        }
        return String(data: data, encoding: .utf8)
    }

    static func deleteRefreshToken() {
        SecItemDelete(baseQuery() as CFDictionary)
    }

    private static func baseQuery() -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
    }
}
