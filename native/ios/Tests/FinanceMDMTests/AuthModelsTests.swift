import XCTest
@testable import FinanceMDM

final class AuthModelsTests: XCTestCase {

    func testDecodeAuthSession() throws {
        let json = """
        {
            "accessToken": {"token": "access-123", "expiresInSeconds": 900},
            "refreshToken": {"token": "refresh-456", "expiresInSeconds": 2592000},
            "user": {
                "userId": "u-1",
                "name": "Ana",
                "email": "ana@empresa.com",
                "role": "manager",
                "tenantId": "t-1",
                "tenantRole": "manager"
            }
        }
        """.data(using: .utf8)!

        let session = try JSONDecoder.tcp.decode(AuthSession.self, from: json)
        XCTAssertEqual(session.accessToken.token, "access-123")
        XCTAssertEqual(session.accessToken.expiresInSeconds, 900)
        XCTAssertEqual(session.refreshToken.token, "refresh-456")
        XCTAssertEqual(session.user.userId, "u-1")
        XCTAssertEqual(session.user.email, "ana@empresa.com")
        XCTAssertEqual(session.user.tenantId, "t-1")
    }

    func testDecodeAuthenticatedUserSinTenant() throws {
        // Admin global: role admin sin tenantId.
        let json = """
        {"userId": "u-9", "email": "admin@tcp.com", "role": "admin"}
        """.data(using: .utf8)!

        let user = try JSONDecoder.tcp.decode(AuthenticatedUser.self, from: json)
        XCTAssertEqual(user.role, "admin")
        XCTAssertNil(user.tenantId)
        XCTAssertNil(user.name)
    }

    func testDecodeTokenPair() throws {
        let json = """
        {
            "accessToken": {"token": "a", "expiresInSeconds": 900},
            "refreshToken": {"token": "b", "expiresInSeconds": 2592000}
        }
        """.data(using: .utf8)!

        let pair = try JSONDecoder.tcp.decode(TokenPair.self, from: json)
        XCTAssertEqual(pair.accessToken.token, "a")
        XCTAssertEqual(pair.refreshToken.token, "b")
    }

    func testDecodeTenantList() throws {
        let json = """
        {"items": [
            {"tenantId": "t-1", "nombre": "Mi Empresa", "tenantRole": "manager"},
            {"tenantId": "t-2"}
        ]}
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(TenantListResponse.self, from: json)
        XCTAssertEqual(response.items.count, 2)
        XCTAssertEqual(response.items[0].displayName, "Mi Empresa")
        XCTAssertEqual(response.items[1].displayName, "t-2")
        XCTAssertEqual(response.items[0].id, "t-1")
    }

    func testDecodeSwitchTenantResponse() throws {
        let json = """
        {
            "accessToken": {"token": "a2", "expiresInSeconds": 900},
            "refreshToken": {"token": "b2", "expiresInSeconds": 2592000},
            "tenantId": "t-2",
            "tenantRole": "manager"
        }
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(SwitchTenantResponse.self, from: json)
        XCTAssertEqual(response.tenantId, "t-2")
        XCTAssertEqual(response.accessToken.token, "a2")
    }

    func testDecodeRegisterResponse() throws {
        let json = """
        {"message": "Revisa tu correo para verificar la cuenta.", "success": true}
        """.data(using: .utf8)!

        let response = try JSONDecoder.tcp.decode(RegisterResponse.self, from: json)
        XCTAssertTrue(response.success)
        XCTAssertFalse(response.message.isEmpty)
    }

    func testEncodeLoginRequest() throws {
        let data = try JSONEncoder.tcp.encode(LoginRequest(email: "a@b.com", password: "secret"))
        let json = try JSONSerialization.jsonObject(with: data) as? [String: String]
        XCTAssertEqual(json?["email"], "a@b.com")
        XCTAssertEqual(json?["password"], "secret")
    }
}
