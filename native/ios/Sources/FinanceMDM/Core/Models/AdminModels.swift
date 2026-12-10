import Foundation

// Modelos del panel admin del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

// MARK: - Salud de la plataforma

struct AdminRoleCount: Decodable, Equatable {
    let role: String?
    let count: Double?

    private enum CodingKeys: String, CodingKey {
        case role, count
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        role = try container.decodeIfPresent(String.self, forKey: .role)
        count = container.decodeLenientDouble(forKey: .count)
    }
}

struct AdminHealth: Decodable, Equatable {
    let totalUsers: Double
    let byRole: [AdminRoleCount]
    let totalTenants: Double
    let activeSessions: Double
    let totalLicenses: Double
    let activeLicenses: Double
    let expiringSoonLicenses: Double

    private enum CodingKeys: String, CodingKey {
        case users, tenants, sessions, licenses
    }
    private enum UsersKeys: String, CodingKey { case total, byRole }
    private enum TenantsKeys: String, CodingKey { case total }
    private enum SessionsKeys: String, CodingKey { case active }
    private enum LicensesKeys: String, CodingKey { case total, active, expiringSoon }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        let users = try container.nestedContainer(keyedBy: UsersKeys.self, forKey: .users)
        totalUsers = users.decodeLenientDouble(forKey: .total) ?? 0
        byRole = try users.decodeIfPresent([AdminRoleCount].self, forKey: .byRole) ?? []
        let tenants = try container.nestedContainer(keyedBy: TenantsKeys.self, forKey: .tenants)
        totalTenants = tenants.decodeLenientDouble(forKey: .total) ?? 0
        let sessions = try container.nestedContainer(keyedBy: SessionsKeys.self, forKey: .sessions)
        activeSessions = sessions.decodeLenientDouble(forKey: .active) ?? 0
        let licenses = try container.nestedContainer(keyedBy: LicensesKeys.self, forKey: .licenses)
        totalLicenses = licenses.decodeLenientDouble(forKey: .total) ?? 0
        activeLicenses = licenses.decodeLenientDouble(forKey: .active) ?? 0
        expiringSoonLicenses = licenses.decodeLenientDouble(forKey: .expiringSoon) ?? 0
    }
}

// MARK: - Usuarios

struct AdminUserItem: Codable, Identifiable, Equatable, Hashable {
    let userId: String
    let name: String
    let email: String
    let role: String
    let isActive: Bool
    let lockedUntil: Date?
    let tenantId: String?
    let tenantName: String?
    let tenantRole: String?
    let createdAt: Date?

    var id: String { userId }

    var isLocked: Bool {
        guard let lockedUntil else { return false }
        return lockedUntil > Date()
    }
}

struct AdminUsersResponse: Decodable {
    let users: [AdminUserItem]
    let total: Double?
}

struct LockAdminUserRequest: Codable {
    let userId: String
}

struct UnlockAdminUserRequest: Codable {
    let userId: String
}

/// Request genérico `{userId}` para las acciones sobre usuarios.
struct AdminUserIdRequest: Codable {
    let userId: String
}

/// Roles de plataforma editables desde el panel admin.
enum AdminPlatformRole: String, Codable, CaseIterable, Identifiable {
    case admin
    case regularUser
    case salesAgent

    var id: String { rawValue }

    var title: String {
        switch self {
        case .admin: return "Admin"
        case .regularUser: return "Usuario"
        case .salesAgent: return "Vendedor"
        }
    }
}

/// `PATCH /admin/users/update` — solo se envían los campos a cambiar.
struct UpdateAdminUserRequest: Codable {
    let userId: String
    let name: String?
    let email: String?
    let role: AdminPlatformRole?

    init(userId: String, name: String? = nil, email: String? = nil, role: AdminPlatformRole? = nil) {
        self.userId = userId
        self.name = name
        self.email = email
        self.role = role
    }
}

/// `POST /admin/users/assign-tenant`.
struct AssignTenantRequest: Codable {
    let userId: String
    let tenantId: String
    let tenantRole: AdminTenantRole
    let deactivateOthers: Bool

    init(userId: String, tenantId: String, tenantRole: AdminTenantRole, deactivateOthers: Bool = false) {
        self.userId = userId
        self.tenantId = tenantId
        self.tenantRole = tenantRole
        self.deactivateOthers = deactivateOthers
    }
}

/// `PATCH /admin/users/change-tenant-role`.
struct ChangeTenantRoleRequest: Codable {
    let userId: String
    let tenantId: String
    let tenantRole: AdminTenantRole
}

// MARK: - Detalle de usuario

struct AdminUserMembership: Decodable, Identifiable, Equatable {
    let membershipId: String
    let tenantId: String
    let tenantRole: String?
    let isActive: Bool?
    let createdAt: Date?
    let tenantName: String?
    let tenantSlug: String?

    private enum CodingKeys: String, CodingKey {
        case membershipId, tenantId, tenantRole, isActive, createdAt, tenant
    }
    private enum TenantKeys: String, CodingKey { case tenantId, nombre, slug }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        membershipId = try container.decode(String.self, forKey: .membershipId)
        tenantId = try container.decode(String.self, forKey: .tenantId)
        tenantRole = try container.decodeIfPresent(String.self, forKey: .tenantRole)
        isActive = try container.decodeIfPresent(Bool.self, forKey: .isActive)
        createdAt = try container.decodeIfPresent(Date.self, forKey: .createdAt)
        if let tenant = try? container.nestedContainer(keyedBy: TenantKeys.self, forKey: .tenant) {
            tenantName = try tenant.decodeIfPresent(String.self, forKey: .nombre)
            tenantSlug = try tenant.decodeIfPresent(String.self, forKey: .slug)
        } else {
            tenantName = nil
            tenantSlug = nil
        }
    }

    var id: String { membershipId }
}

/// `GET /admin/users/detail` — ficha completa con membresías y sesiones.
struct AdminUserDetail: Decodable, Equatable {
    let userId: String
    let name: String
    let email: String
    let role: String
    let isActive: Bool
    let onboardingStatus: String?
    let emailVerifiedAt: Date?
    let createdAt: Date?
    let activatedAt: Date?
    let lockedUntil: Date?
    let loginAttempts: Double?
    let lastFailedLogin: Date?
    let tenantMemberships: [AdminUserMembership]
    let activeSessions: Double?

    private enum CodingKeys: String, CodingKey {
        case userId, name, email, role, isActive, onboardingStatus
        case emailVerifiedAt, createdAt, activatedAt, lockedUntil
        case loginAttempts, lastFailedLogin, tenantMemberships, activeSessions
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        userId = try container.decode(String.self, forKey: .userId)
        name = try container.decode(String.self, forKey: .name)
        email = try container.decode(String.self, forKey: .email)
        role = try container.decode(String.self, forKey: .role)
        isActive = try container.decodeIfPresent(Bool.self, forKey: .isActive) ?? false
        onboardingStatus = try container.decodeIfPresent(String.self, forKey: .onboardingStatus)
        emailVerifiedAt = try container.decodeIfPresent(Date.self, forKey: .emailVerifiedAt)
        createdAt = try container.decodeIfPresent(Date.self, forKey: .createdAt)
        activatedAt = try container.decodeIfPresent(Date.self, forKey: .activatedAt)
        lockedUntil = try container.decodeIfPresent(Date.self, forKey: .lockedUntil)
        loginAttempts = container.decodeLenientDouble(forKey: .loginAttempts)
        lastFailedLogin = try container.decodeIfPresent(Date.self, forKey: .lastFailedLogin)
        tenantMemberships = try container.decodeIfPresent([AdminUserMembership].self, forKey: .tenantMemberships) ?? []
        activeSessions = container.decodeLenientDouble(forKey: .activeSessions)
    }

    var isLocked: Bool {
        guard let lockedUntil else { return false }
        return lockedUntil > Date()
    }

    var isEmailVerified: Bool { emailVerifiedAt != nil }
}

struct AdminUserDetailResponse: Decodable {
    let user: AdminUserDetail
}

// MARK: - Empresas (tenants)

struct AdminTenantCount: Decodable, Equatable {
    let memberships: Double?
    let productos: Double?
    let almacenes: Double?

    private enum CodingKeys: String, CodingKey {
        case memberships, productos, almacenes
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        memberships = container.decodeLenientDouble(forKey: .memberships)
        productos = container.decodeLenientDouble(forKey: .productos)
        almacenes = container.decodeLenientDouble(forKey: .almacenes)
    }
}

struct AdminTenantItem: Decodable, Identifiable, Equatable {
    let tenantId: String
    let nombre: String
    let totalUsers: Double?
    let plan: String?
    let licenseActive: Bool?
    let count: AdminTenantCount?
    let createdAt: Date?

    private enum CodingKeys: String, CodingKey {
        case tenantId, nombre, totalUsers, plan, licenseActive, count, createdAt
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        tenantId = try container.decode(String.self, forKey: .tenantId)
        nombre = try container.decode(String.self, forKey: .nombre)
        totalUsers = container.decodeLenientDouble(forKey: .totalUsers)
        plan = try container.decodeIfPresent(String.self, forKey: .plan)
        licenseActive = try container.decodeIfPresent(Bool.self, forKey: .licenseActive)
        count = try container.decodeIfPresent(AdminTenantCount.self, forKey: .count)
        createdAt = try container.decodeIfPresent(Date.self, forKey: .createdAt)
    }

    var id: String { tenantId }
}

struct AdminTenantsResponse: Decodable {
    let items: [AdminTenantItem]?
    let tenants: [AdminTenantItem]?

    private enum CodingKeys: String, CodingKey {
        case items, tenants
    }

    /// El contrato varía el nombre del arreglo según el endpoint.
    var all: [AdminTenantItem] { items ?? tenants ?? [] }
}

// MARK: - Licencias

/// Request para `POST /admin/licenses/renew`.
struct RenewAdminLicenseRequest: Encodable {
    let tenantLicenseId: String
    let planId: String?
    let durationDays: Int?
}

/// Request para `POST /admin/licenses/{activate,deactivate,delete}`.
struct AdminLicenseIdRequest: Encodable {
    let tenantLicenseId: String
}

struct AdminLicenseItem: Decodable, Identifiable, Equatable {
    let tenantLicenseId: String
    let tenantId: String?
    let tenantName: String?
    let planName: String?
    let activa: Bool?
    let inicio: Date?
    let expiracion: Date?
    let maxUsuarios: Double?
    let isDemo: Bool?
    let createdAt: Date?

    private enum CodingKeys: String, CodingKey {
        case tenantLicenseId, tenantId, activa, inicio, expiracion
        case maxUsuarios, isDemo, createdAt, plan, tenant
    }
    private enum PlanKeys: String, CodingKey { case nombre }
    private enum TenantKeys: String, CodingKey { case nombre }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        tenantLicenseId = try container.decode(String.self, forKey: .tenantLicenseId)
        tenantId = try container.decodeIfPresent(String.self, forKey: .tenantId)
        activa = try container.decodeIfPresent(Bool.self, forKey: .activa)
        inicio = try container.decodeIfPresent(Date.self, forKey: .inicio)
        expiracion = try container.decodeIfPresent(Date.self, forKey: .expiracion)
        maxUsuarios = container.decodeLenientDouble(forKey: .maxUsuarios)
        isDemo = try container.decodeIfPresent(Bool.self, forKey: .isDemo)
        createdAt = try container.decodeIfPresent(Date.self, forKey: .createdAt)
        if let plan = try? container.nestedContainer(keyedBy: PlanKeys.self, forKey: .plan) {
            planName = try plan.decodeIfPresent(String.self, forKey: .nombre)
        } else {
            planName = nil
        }
        if let tenant = try? container.nestedContainer(keyedBy: TenantKeys.self, forKey: .tenant) {
            tenantName = try tenant.decodeIfPresent(String.self, forKey: .nombre)
        } else {
            tenantName = nil
        }
    }

    var id: String { tenantLicenseId }
}

struct AdminLicensesResponse: Decodable {
    let licencias: [AdminLicenseItem]
    let total: Double?
}

struct AdminLicenseStats: Decodable, Equatable {
    let total: Double?
    let activas: Double?
    let expiradas: Double?
    let demos: Double?
    let porVencer: Double?

    private enum CodingKeys: String, CodingKey {
        case total, activas, expiradas, demos, porVencer
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        total = container.decodeLenientDouble(forKey: .total)
        activas = container.decodeLenientDouble(forKey: .activas)
        expiradas = container.decodeLenientDouble(forKey: .expiradas)
        demos = container.decodeLenientDouble(forKey: .demos)
        porVencer = container.decodeLenientDouble(forKey: .porVencer)
    }
}

// MARK: - Membresías pendientes

enum AdminTenantRole: String, Codable, CaseIterable, Identifiable {
    case manager
    case economico
    case dependiente
    case admin

    var id: String { rawValue }

    var title: String {
        switch self {
        case .manager: return "Gerente"
        case .economico: return "Económico"
        case .dependiente: return "Dependiente"
        case .admin: return "Admin"
        }
    }
}

struct AdminPendingMembership: Decodable, Identifiable, Equatable, Hashable {
    let membershipId: String
    let tenantId: String
    let userId: String
    let tenantRole: String?
    let createdAt: Date?
    let userName: String?
    let userEmail: String?
    let tenantName: String?

    private enum CodingKeys: String, CodingKey {
        case membershipId, tenantId, userId, tenantRole, createdAt, user, tenant
    }
    private enum UserKeys: String, CodingKey { case name, email }
    private enum TenantKeys: String, CodingKey { case nombre }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        membershipId = try container.decode(String.self, forKey: .membershipId)
        tenantId = try container.decode(String.self, forKey: .tenantId)
        userId = try container.decode(String.self, forKey: .userId)
        tenantRole = try container.decodeIfPresent(String.self, forKey: .tenantRole)
        createdAt = try container.decodeIfPresent(Date.self, forKey: .createdAt)
        if let user = try? container.nestedContainer(keyedBy: UserKeys.self, forKey: .user) {
            userName = try user.decodeIfPresent(String.self, forKey: .name)
            userEmail = try user.decodeIfPresent(String.self, forKey: .email)
        } else {
            userName = nil
            userEmail = nil
        }
        if let tenant = try? container.nestedContainer(keyedBy: TenantKeys.self, forKey: .tenant) {
            tenantName = try tenant.decodeIfPresent(String.self, forKey: .nombre)
        } else {
            tenantName = nil
        }
    }

    var id: String { membershipId }
}

struct AdminPendingMembershipsResponse: Decodable {
    let items: [AdminPendingMembership]?
    let memberships: [AdminPendingMembership]?

    private enum CodingKeys: String, CodingKey {
        case items, memberships
    }

    var all: [AdminPendingMembership] { items ?? memberships ?? [] }
}

struct ApproveAdminMembershipRequest: Codable {
    let membershipId: String
    let tenantRole: AdminTenantRole
}

struct RejectAdminMembershipRequest: Codable {
    let membershipId: String
}
