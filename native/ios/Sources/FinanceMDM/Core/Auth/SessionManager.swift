import Foundation

/// Dueño del estado de la sesión. Lo observa `RootView` para decidir
/// qué mostrar: Bienvenida, pestañas principales o panel de admin.
@MainActor
final class SessionManager: ObservableObject {
    @Published private(set) var isAuthenticated = false
    @Published private(set) var isRestoring = true
    @Published private(set) var user: AuthenticatedUser?
    @Published private(set) var tenants: [TenantSummary] = []
    /// Aviso de que no se pudo borrar la caché local al cerrar o cambiar de
    /// sesión. La sesión y las credenciales se limpian igual.
    @Published private(set) var cacheCleanupWarning: String?

    let client: APIClient
    private let cache: any ProductCatalogCaching
    private let responseCache: any OfflineResponseCaching
    private let tokenStore: any RefreshTokenStoring

    init(
        client: APIClient = APIClient(),
        cache: any ProductCatalogCaching = FileProductCatalogCache.shared,
        responseCache: any OfflineResponseCaching = FileOfflineResponseCache.shared,
        tokenStore: any RefreshTokenStoring = KeychainRefreshTokenStore.shared
    ) {
        self.client = client
        self.cache = cache
        self.responseCache = responseCache
        self.tokenStore = tokenStore
        client.onSessionExpired = { [weak self] in
            self?.handleSessionExpired()
        }
    }

    /// El admin global (`role == "admin"` sin `tenantId`) usa el panel
    /// de administración en vez de las pestañas de negocio.
    var isGlobalAdmin: Bool {
        user?.role == "admin" && user?.tenantId == nil
    }

    // MARK: - Ciclo de vida

    /// Marca la restauración como terminada sin llegar a restaurar.
    ///
    /// Solo la usa el argumento de pruebas de UI `-UITestCleanSession`: en ese
    /// camino la app no debe mostrar "Restaurando sesión…" para siempre.
    /// No cambia el comportamiento de producción.
    func markSessionRestoreFinishedForUITests() {
        isRestoring = false
    }

    /// Intenta restaurar la sesión al arrancar con el refresh token del Keychain.
    /// `APIClient` dispara el refresh automáticamente ante el primer 401.
    func restoreSession() async {
        defer { isRestoring = false }
        guard tokenStore.loadRefreshToken() != nil, APIConfiguration.isConfigured else {
            return
        }
        do {
            let me: AuthenticatedUser = try await client.request(Endpoint(path: "/auth/me"))
            user = me
            isAuthenticated = true
        } catch let error as APIError {
            // Solo una sesión rechazada invalida el estado local. Un fallo de
            // red o del servidor al arrancar no debe borrar el catálogo offline.
            if case .unauthorized = error {
                clearLocalState()
            }
        } catch {
            // Igual que arriba: el error no acredita que la sesión haya expirado.
        }
    }

    func login(email: String, password: String, tenantId: String? = nil) async throws {
        var headers: [String: String] = [:]
        if let tenantId {
            headers["X-Tenant-Id"] = tenantId
        }
        let session: AuthSession = try await client.request(
            Endpoint(
                path: "/auth/login",
                method: .post,
                body: LoginRequest(email: email, password: password),
                requiresAuth: false,
                extraHeaders: headers
            )
        )
        // Igual que el cliente de referencia: primero se persiste el refresh…
        tokenStore.saveRefreshToken(session.refreshToken.token)
        // …y luego se reemplaza el access token en memoria.
        client.setAccessToken(session.accessToken.token)
        user = session.user
        isAuthenticated = true
    }

    /// El registro NO crea sesión: solo devuelve el mensaje del servidor
    /// (usuario inactivo, pendiente de verificación por correo).
    func register(name: String, email: String, password: String) async throws -> String {
        let response: RegisterResponse = try await client.request(
            Endpoint(
                path: "/auth/register",
                method: .post,
                body: RegisterRequest(name: name, email: email, password: password),
                requiresAuth: false,
                maxRetries: 0
            )
        )
        return response.message
    }

    func fetchTenants() async throws -> [TenantSummary] {
        let response: TenantListResponse = try await client.request(
            Endpoint(path: "/auth/tenants")
        )
        tenants = response.items
        return response.items
    }

    func switchTenant(to tenantId: String) async throws {
        let response: SwitchTenantResponse = try await client.request(
            Endpoint(
                path: "/auth/tenants",
                method: .post,
                body: SwitchTenantRequest(tenantId: tenantId)
            )
        )
        tokenStore.saveRefreshToken(response.refreshToken.token)
        client.setAccessToken(response.accessToken.token)
        user = AuthenticatedUser(
            userId: user?.userId ?? "",
            name: user?.name,
            email: user?.email ?? "",
            role: user?.role,
            tenantId: response.tenantId,
            tenantRole: response.tenantRole
        )
        clearCaches()
    }

    /// Avisa al usuario de que no se pudo borrar la caché local y permite
    /// descartar el aviso.
    func dismissCacheCleanupWarning() {
        cacheCleanupWarning = nil
    }

    /// Cierra sesión. Best effort: aunque falle la revocación remota,
    /// siempre se limpia el estado local.
    func logout() async {
        do {
            let _: EmptyResponse = try await client.request(
                Endpoint(path: "/auth/logout", method: .post, maxRetries: 0)
            )
        } catch {
            // Intencionalmente ignorado: el estado local se limpia igual.
        }
        clearLocalState()
    }

    // MARK: - Privado

    private func handleSessionExpired() {
        clearLocalState()
    }

    private func clearLocalState() {
        clearCaches()
        client.clearCredentials()
        user = nil
        tenants = []
        isAuthenticated = false
    }

    /// Purga las cachés locales al cerrar sesión, cambiar de empresa o expirar
    /// la sesión. Si el borrado falla, se avisa en vez de ocultarlo: la sesión
    /// y las credenciales se limpian igualmente.
    private func clearCaches() {
        var failures: [String] = []
        do {
            try cache.clearAll()
        } catch {
            failures.append("catálogo")
        }
        do {
            try responseCache.clearAll()
        } catch {
            failures.append("respuestas")
        }
        cacheCleanupWarning = failures.isEmpty
            ? nil
            : "No se pudo eliminar la caché local de \(failures.joined(separator: " y "))."
    }
}
