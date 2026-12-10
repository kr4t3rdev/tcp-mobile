import Foundation

/// Panel de administración global contra el API mobile v1.
/// Equivale a `AdminApi` del cliente de referencia.
/// Solo disponible para admin global (`role == "admin"` sin `tenantId`).
@MainActor
final class AdminService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /admin/health` — indicadores de la plataforma.
    func health() async throws -> AdminHealth {
        try await client.request(Endpoint(path: "/admin/health"))
    }

    /// `GET /admin/users` — listado global de usuarios.
    func listUsers(limit: Int = 50) async throws -> AdminUsersResponse {
        try await client.request(
            Endpoint(path: "/admin/users", queryItems: [
                URLQueryItem(name: "limit", value: String(limit)),
            ])
        )
    }

    /// `POST /admin/users/lock` — bloquear usuario.
    func lockUser(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/lock", method: .post, body: LockAdminUserRequest(userId: userId))
        )
    }

    /// `POST /admin/users/unlock` — desbloquear usuario.
    func unlockUser(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/unlock", method: .post, body: UnlockAdminUserRequest(userId: userId))
        )
    }

    /// `GET /admin/users/detail` — ficha con membresías y sesiones activas.
    func userDetail(_ userId: String) async throws -> AdminUserDetail {
        let response: AdminUserDetailResponse = try await client.request(
            Endpoint(path: "/admin/users/detail", queryItems: [
                URLQueryItem(name: "userId", value: userId),
            ])
        )
        return response.user
    }

    /// `PATCH /admin/users/update` — editar nombre, email o rol.
    func updateUser(_ request: UpdateAdminUserRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/update", method: .patch, body: request)
        )
    }

    /// `POST /admin/users/activate` — activar usuario.
    func activateUser(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/activate", method: .post, body: AdminUserIdRequest(userId: userId))
        )
    }

    /// `POST /admin/users/deactivate` — desactivar usuario.
    func deactivateUser(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/deactivate", method: .post, body: AdminUserIdRequest(userId: userId))
        )
    }

    /// `POST /admin/users/delete` — eliminar usuario.
    func deleteUser(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/delete", method: .post, body: AdminUserIdRequest(userId: userId))
        )
    }

    /// `POST /admin/users/reset-password` — enviar enlace de restablecimiento.
    func resetUserPassword(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/reset-password", method: .post, body: AdminUserIdRequest(userId: userId))
        )
    }

    /// `POST /admin/users/resend-verification` — reenviar verificación de email.
    func resendUserVerification(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/resend-verification", method: .post, body: AdminUserIdRequest(userId: userId))
        )
    }

    /// `POST /admin/users/verify-email` — marcar email como verificado.
    func verifyUserEmail(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/verify-email", method: .post, body: AdminUserIdRequest(userId: userId))
        )
    }

    /// `POST /admin/users/revoke-sessions` — cerrar sesiones activas.
    func revokeUserSessions(_ userId: String) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/revoke-sessions", method: .post, body: AdminUserIdRequest(userId: userId))
        )
    }

    /// `POST /admin/users/assign-tenant` — asignar usuario a empresa.
    func assignUserTenant(_ request: AssignTenantRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/assign-tenant", method: .post, body: request)
        )
    }

    /// `PATCH /admin/users/change-tenant-role` — cambiar rol en empresa.
    func changeUserTenantRole(_ request: ChangeTenantRoleRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/users/change-tenant-role", method: .patch, body: request)
        )
    }

    /// `GET /admin/tenants` — empresas de la plataforma.
    func listTenants() async throws -> [AdminTenantItem] {
        try await client.request(
            Endpoint(path: "/admin/tenants")
        )
    }

    /// `GET /admin/licenses` — licencias.
    func listLicenses() async throws -> AdminLicensesResponse {
        try await client.request(Endpoint(path: "/admin/licenses"))
    }

    /// `GET /admin/licenses/stats` — estadísticas de licencias.
    func licenseStats() async throws -> AdminLicenseStats {
        try await client.request(Endpoint(path: "/admin/licenses/stats"))
    }

    /// `POST /admin/licenses/renew` — renovar licencia.
    func renewLicense(_ request: RenewAdminLicenseRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/licenses/renew", method: .post, body: request)
        )
    }

    /// `POST /admin/licenses/activate` — activar licencia.
    func activateLicense(_ request: AdminLicenseIdRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/licenses/activate", method: .post, body: request)
        )
    }

    /// `POST /admin/licenses/deactivate` — desactivar licencia.
    func deactivateLicense(_ request: AdminLicenseIdRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/licenses/deactivate", method: .post, body: request)
        )
    }

    /// `POST /admin/licenses/delete` — eliminar licencia.
    func deleteLicense(_ request: AdminLicenseIdRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/licenses/delete", method: .post, body: request)
        )
    }

    /// `GET /admin/memberships/pending` — solicitudes pendientes.
    /// El backend devuelve un array puro, no un objeto envoltorio.
    func pendingMemberships() async throws -> [AdminPendingMembership] {
        try await client.request(
            Endpoint(path: "/admin/memberships/pending")
        )
    }

    /// `POST /admin/memberships/approve` — aprobar solicitud con un rol.
    func approveMembership(_ request: ApproveAdminMembershipRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/memberships/approve", method: .post, body: request)
        )
    }

    /// `POST /admin/memberships/reject` — rechazar solicitud.
    func rejectMembership(_ request: RejectAdminMembershipRequest) async throws {
        let _: EmptyResponse = try await client.request(
            Endpoint(path: "/admin/memberships/reject", method: .post, body: request)
        )
    }
}
