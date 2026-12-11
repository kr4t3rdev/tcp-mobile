import XCTest
@testable import FinanceMDM

final class AdminModelsTests: XCTestCase {

    func testDecodeAdminHealth() throws {
        let json = """
        {
            "users": {"total": 42, "byRole": [{"role": "admin", "count": 2}, {"role": "manager", "count": 10}]},
            "tenants": {"total": 5},
            "sessions": {"active": 12},
            "licenses": {"total": 5, "active": 4, "expiringSoon": 1},
            "usersTrend": [],
            "usersComparison": {}
        }
        """.data(using: .utf8)!

        let health = try JSONDecoder.tcp.decode(AdminHealth.self, from: json)
        XCTAssertEqual(health.totalUsers, 42)
        XCTAssertEqual(health.totalTenants, 5)
        XCTAssertEqual(health.activeSessions, 12)
        XCTAssertEqual(health.activeLicenses, 4)
        XCTAssertEqual(health.byRole.count, 2)
        XCTAssertEqual(health.byRole.first?.role, "admin")
    }

    func testDecodeAdminUserItem() throws {
        let json = """
        {
            "userId": "u-1",
            "name": "Ana",
            "email": "ana@example.com",
            "role": "manager",
            "isActive": true,
            "lockedUntil": null,
            "tenantName": "Empresa X"
        }
        """.data(using: .utf8)!

        let user = try JSONDecoder.tcp.decode(AdminUserItem.self, from: json)
        XCTAssertEqual(user.id, "u-1")
        XCTAssertFalse(user.isLocked)
        XCTAssertTrue(user.isActive)
    }

    func testAdminUserIsLocked() throws {
        let json = """
        {
            "userId": "u-2",
            "name": "Luis",
            "email": "luis@example.com",
            "role": "dependiente",
            "isActive": true,
            "lockedUntil": "2099-01-01T00:00:00.000Z"
        }
        """.data(using: .utf8)!

        let user = try JSONDecoder.tcp.decode(AdminUserItem.self, from: json)
        XCTAssertTrue(user.isLocked)
    }

    func testDecodeAdminTenantItem() throws {
        let json = """
        {
            "tenantId": "t-1",
            "nombre": "Empresa X",
            "plan": "pro",
            "licenseActive": true,
            "count": {"memberships": 8, "productos": 120, "almacenes": 2}
        }
        """.data(using: .utf8)!

        let tenant = try JSONDecoder.tcp.decode(AdminTenantItem.self, from: json)
        XCTAssertEqual(tenant.id, "t-1")
        XCTAssertEqual(tenant.count?.productos, 120)
    }

    func testDecodeAdminTenantsResponseSupportsDirectArray() throws {
        let json = #"""
        [
            {"tenantId": "t-1", "nombre": "Empresa X"}
        ]
        """#.data(using: .utf8)!

        let items = try JSONDecoder.tcp.decode([AdminTenantItem].self, from: json)

        XCTAssertEqual(items.map(\.id), ["t-1"])
    }

    func testDecodeAdminLicenseItem() throws {
        let json = """
        {
            "tenantLicenseId": "l-1",
            "activa": true,
            "isDemo": false,
            "maxUsuarios": 10,
            "plan": {"planId": "p-1", "nombre": "Pro"},
            "tenant": {"tenantId": "t-1", "nombre": "Empresa X"}
        }
        """.data(using: .utf8)!

        let license = try JSONDecoder.tcp.decode(AdminLicenseItem.self, from: json)
        XCTAssertEqual(license.planName, "Pro")
        XCTAssertEqual(license.tenantName, "Empresa X")
    }

    func testDecodeAdminPendingMembership() throws {
        let json = """
        {
            "membershipId": "m-1",
            "tenantId": "t-1",
            "userId": "u-3",
            "user": {"name": "Pedro", "email": "pedro@example.com"},
            "tenant": {"nombre": "Empresa Y"}
        }
        """.data(using: .utf8)!

        let item = try JSONDecoder.tcp.decode(AdminPendingMembership.self, from: json)
        XCTAssertEqual(item.id, "m-1")
        XCTAssertEqual(item.userName, "Pedro")
        XCTAssertEqual(item.tenantName, "Empresa Y")
    }

    func testEncodeApproveMembershipRequest() throws {
        let request = ApproveAdminMembershipRequest(membershipId: "m-1", tenantRole: .economico)
        let data = try JSONEncoder.tcp.encode(request)
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        XCTAssertEqual(json?["tenantRole"] as? String, "economico")
    }
}

@MainActor
final class AdminServiceTests: XCTestCase {

    private let baseKey = "financemdm.apiBaseURL"
    private var previousBaseURL: String?

    override func setUp() {
        super.setUp()
        previousBaseURL = UserDefaults.standard.string(forKey: baseKey)
        UserDefaults.standard.set("https://api.test.com", forKey: baseKey)
    }

    override func tearDown() {
        if let previousBaseURL {
            UserDefaults.standard.set(previousBaseURL, forKey: baseKey)
        } else {
            UserDefaults.standard.removeObject(forKey: baseKey)
        }
        MockURLProtocol.handler = nil
        super.tearDown()
    }

    private func makeClient() -> APIClient {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [MockURLProtocol.self]
        let client = APIClient(urlSession: URLSession(configuration: config))
        client.setAccessToken("test-token")
        return client
    }

    private static func ok(_ json: String) -> (HTTPURLResponse, Data) {
        let response = HTTPURLResponse(
            url: URL(string: "https://api.test.com")!,
            statusCode: 200,
            httpVersion: nil,
            headerFields: nil
        )!
        return (response, json.data(using: .utf8)!)
    }

    func testHealth() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"""
            {"users": {"total": 3, "byRole": []}, "tenants": {"total": 1},
             "sessions": {"active": 2}, "licenses": {"total": 1, "active": 1, "expiringSoon": 0},
             "usersTrend": [], "usersComparison": {}}
            """#)
        }

        let health = try await AdminService(client: makeClient()).health()

        XCTAssertEqual(health.totalUsers, 3)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/admin/health"
        )
    }

    func testListUsers() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{"users": [{"userId": "u-1", "name": "Ana", "email": "a@x.com", "role": "admin", "isActive": true}], "total": 1}"#)
        }

        let response = try await AdminService(client: makeClient()).listUsers()

        XCTAssertEqual(response.users.count, 1)
        XCTAssertTrue(
            (captured?.url?.absoluteString ?? "").hasPrefix(
                "https://api.test.com/api/mobile/v1/admin/users?"
            )
        )
    }

    func testLockAndUnlockUser() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{}"#)
        }
        let service = AdminService(client: makeClient())

        try await service.lockUser("u-1")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/admin/users/lock")
        XCTAssertEqual(captured?.httpMethod, "POST")
        let lockBody = try JSONSerialization.jsonObject(with: requestBodyData(captured) ?? Data()) as? [String: Any]
        XCTAssertEqual(lockBody?["userId"] as? String, "u-1")

        try await service.unlockUser("u-1")
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/admin/users/unlock")
    }

    func testPendingMembershipsApproveReject() async throws {
        var captured: URLRequest?
        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"[{"membershipId": "m-1", "tenantId": "t-1", "userId": "u-3"}]"#)
        }
        let service = AdminService(client: makeClient())

        let pending = try await service.pendingMemberships()
        XCTAssertEqual(pending.count, 1)
        XCTAssertEqual(
            captured?.url?.absoluteString,
            "https://api.test.com/api/mobile/v1/admin/memberships/pending"
        )

        MockURLProtocol.handler = { request in
            captured = request
            return Self.ok(#"{}"#)
        }
        try await service.approveMembership(
            ApproveAdminMembershipRequest(membershipId: "m-1", tenantRole: .dependiente)
        )
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/admin/memberships/approve")

        try await service.rejectMembership(RejectAdminMembershipRequest(membershipId: "m-1"))
        XCTAssertEqual(captured?.url?.absoluteString, "https://api.test.com/api/mobile/v1/admin/memberships/reject")
    }

    func testLicenseStats() async throws {
        MockURLProtocol.handler = { _ in
            Self.ok(#"{"total": 5, "activas": 4, "expiradas": 1, "demos": 2, "porVencer": 1, "adminTest": 0}"#)
        }

        let stats = try await AdminService(client: makeClient()).licenseStats()

        XCTAssertEqual(stats.activas, 4)
        XCTAssertEqual(stats.demos, 2)
    }
}
