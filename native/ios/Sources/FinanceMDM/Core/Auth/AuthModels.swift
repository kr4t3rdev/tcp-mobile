import Foundation

// Modelos de autenticación del API mobile v1.
// Nombres y formas copiados del SDK generado (`sdks/mobile-v1/typescript`)
// del cliente de referencia.

struct Token: Codable, Equatable {
    let token: String
    let expiresInSeconds: Int
}

struct AuthenticatedUser: Codable, Equatable {
    let userId: String
    let name: String?
    let email: String
    let role: String?
    let tenantId: String?
    let tenantRole: String?
}

struct AuthSession: Codable {
    let accessToken: Token
    let refreshToken: Token
    let user: AuthenticatedUser
}

struct TokenPair: Codable {
    let accessToken: Token
    let refreshToken: Token
}

struct TenantSummary: Codable, Identifiable, Equatable {
    let tenantId: String
    let nombre: String?
    let tenantRole: String?

    var id: String { tenantId }

    var displayName: String { nombre ?? tenantId }
}

struct TenantListResponse: Codable {
    let items: [TenantSummary]
}

struct SwitchTenantResponse: Codable {
    let accessToken: Token
    let refreshToken: Token
    let tenantId: String
    let tenantRole: String?
}

struct RegisterResponse: Codable {
    let message: String
    let success: Bool
}

/// `success` puede venir como `any | null` en el contrato; se tolera.
struct SuccessResponse: Decodable {
    let message: String
    let success: Bool

    enum CodingKeys: String, CodingKey {
        case message, success
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        message = try container.decode(String.self, forKey: .message)
        success = (try? container.decode(Bool.self, forKey: .success)) ?? false
    }
}

// MARK: - Requests

struct LoginRequest: Codable {
    let email: String
    let password: String
}

struct RefreshRequest: Codable {
    let refreshToken: String
}

struct RegisterRequest: Codable {
    let name: String
    let email: String
    let password: String
}

struct SwitchTenantRequest: Codable {
    let tenantId: String
}
