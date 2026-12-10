import Foundation

// MARK: - Endpoint

/// Describe una llamada al API mobile. `path` es relativo a la base elegida.
struct Endpoint {
    enum Method: String {
        case get = "GET"
        case post = "POST"
        case put = "PUT"
        case patch = "PATCH"
        case delete = "DELETE"
    }

    /// Base de la petición: el contrato v1 o el origen (rutas legacy como
    /// `/api/mobile/*`, `/api/empleados/*`, `/api/produccion/*`,
    /// `/api/reparaciones/*` o `/api/mi-empresa`).
    enum Base {
        case apiV1
        case origin
    }

    var path: String
    var method: Method = .get
    var base: Base = .apiV1
    var queryItems: [URLQueryItem] = []
    var body: (any Encodable)? = nil
    var requiresAuth: Bool = true
    var extraHeaders: [String: String] = [:]
    /// Reintentos ante fallos de red o 5xx (con backoff exponencial).
    ///
    /// `nil` aplica el valor por defecto según el método: 2 para los
    /// idempotentes (GET, PUT, DELETE) y **0** para POST/PATCH, donde un
    /// reintento puede duplicar la escritura si el servidor ya la aplicó y se
    /// perdió la respuesta.
    var maxRetries: Int? = nil

    /// Reintentos efectivos del endpoint.
    var effectiveMaxRetries: Int {
        if let maxRetries { return max(0, maxRetries) }
        switch method {
        case .get, .put, .delete:
            return 2
        case .post, .patch:
            return 0
        }
    }
}

/// Respuesta vacía para endpoints que devuelven 200/204 sin cuerpo.
struct EmptyResponse: Decodable {}

private struct RefreshFailure: Error {
    let underlying: Error
}

// MARK: - APIClient

/// Cliente HTTP del API mobile v1.
///
/// Vive en el `MainActor` para serializar la rotación de tokens sin locks:
/// ante un 401 se intenta **un** refresh (single-flight entre llamadas
/// concurrentes) y se reintenta la petición una vez. Un refresh rechazado como
/// no autorizado limpia la sesión; los fallos temporales de red/servidor
/// conservan las credenciales para permitir un reintento posterior. Un 403 no
/// expira la sesión: solo indica que falta un permiso o plan.
@MainActor
final class APIClient {
    private var accessToken: String?
    private var refreshTask: Task<TokenPair, Error>?
    private var sessionGeneration: UInt64 = 0
    private let urlSession: URLSession
    private let tokenStore: any RefreshTokenStoring

    #if DEBUG
    /// Observación de pruebas para sincronizar consumidores del refresh compartido.
    var onSharedRefreshWait: (() -> Void)?
    #endif

    /// Se invoca cuando la sesión ya no es recuperable.
    var onSessionExpired: (() -> Void)?

    nonisolated init(
        urlSession: URLSession = .shared,
        tokenStore: any RefreshTokenStoring = KeychainRefreshTokenStore.shared
    ) {
        self.urlSession = urlSession
        self.tokenStore = tokenStore
    }

    // MARK: - Configuración

    /// El access token solo vive en memoria; nunca se persiste.
    func setAccessToken(_ token: String?) {
        sessionGeneration &+= 1
        refreshTask = nil
        accessToken = token
    }

    func clearCredentials() {
        sessionGeneration &+= 1
        accessToken = nil
        refreshTask = nil
        tokenStore.deleteRefreshToken()
    }

    // MARK: - Requests

    func request<T: Decodable>(_ endpoint: Endpoint) async throws -> T {
        let data = try await data(for: endpoint)
        return try decode(data, as: T.self)
    }

    /// Descarga el cuerpo sin decodificar. La caché offline lo usa para guardar
    /// exactamente el JSON recibido.
    func data(for endpoint: Endpoint) async throws -> Data {
        try await withRetry(endpoint) { endpoint in
            try await self.authenticatedData(endpoint, retriedAfterRefresh: false)
        }
    }

    /// Descarga binaria (p. ej. comprobantes PDF). No decodifica JSON.
    func download(_ endpoint: Endpoint) async throws -> Data {
        try await withRetry(endpoint) { endpoint in
            try await self.authenticatedData(endpoint, retriedAfterRefresh: false)
        }
    }

    /// Ejecuta el trabajo con reintentos (backoff) solo ante fallos de red o
    /// 5xx. Los 4xx (404, 409, 429…) no se reintentan: no son transitorios.
    private func withRetry(
        _ endpoint: Endpoint,
        _ work: (Endpoint) async throws -> Data
    ) async throws -> Data {
        let maxRetries = endpoint.effectiveMaxRetries
        var lastError: Error = APIError.unknown
        for attempt in 0...maxRetries {
            do {
                return try await work(endpoint)
            } catch let failure as RefreshFailure {
                throw failure.underlying
            } catch let apiError as APIError {
                switch apiError {
                case .network:
                    lastError = apiError
                    if attempt < maxRetries {
                        try await Task.sleep(nanoseconds: backoffNanoseconds(for: attempt))
                        continue
                    }
                    throw apiError
                case .server(let statusCode, _):
                    // Solo 5xx es transitorio; un 404/409/429 no se reintenta.
                    guard statusCode >= 500 else { throw apiError }
                    lastError = apiError
                    if attempt < maxRetries {
                        try await Task.sleep(nanoseconds: backoffNanoseconds(for: attempt))
                        continue
                    }
                    throw apiError
                default:
                    throw apiError
                }
            }
        }
        throw lastError
    }

    /// Envía la petición con recuperación de sesión: ante un 401 se intenta
    /// un refresh (single-flight) y se reintenta una vez.
    private func authenticatedData(
        _ endpoint: Endpoint,
        retriedAfterRefresh: Bool
    ) async throws -> Data {
        let generation = sessionGeneration
        let urlRequest = try buildRequest(for: endpoint)
        let (data, response) = try await send(urlRequest)
        guard !endpoint.requiresAuth || generation == sessionGeneration else {
            throw CancellationError()
        }
        guard let http = response as? HTTPURLResponse else {
            throw APIError.unknown
        }

        switch http.statusCode {
        case 200..<300:
            return data
        case 401:
            // Sin auth (login/registro): son credenciales inválidas, no expira sesión.
            // Se extrae el mensaje del backend ("Credenciales inválidas…").
            guard endpoint.requiresAuth else {
                throw APIError.validation(
                    extractMessage(from: data) ?? "Credenciales inválidas."
                )
            }
            guard !retriedAfterRefresh else {
                expireSession()
                throw APIError.unauthorized
            }
            do {
                _ = try await refreshTokens()
            } catch let apiError as APIError {
                switch apiError {
                case .unauthorized, .forbidden, .refreshRejected:
                    // El servidor rechazó la renovación: se propaga tal cual.
                    throw RefreshFailure(underlying: apiError)
                case let .server(statusCode, message):
                    // Fallo temporal al renovar. Se conservan las credenciales,
                    // pero el origen de esta petición fue un 401, así que el
                    // error NO habilita el respaldo offline.
                    throw RefreshFailure(
                        underlying: APIError.refreshUnavailable(
                            reason: message ?? "el servidor devolvió un error",
                            statusCode: statusCode
                        )
                    )
                default:
                    throw RefreshFailure(
                        underlying: APIError.refreshUnavailable(
                            reason: apiError.errorDescription ?? "el servidor no respondió",
                            statusCode: nil
                        )
                    )
                }
            } catch is CancellationError {
                // La sesión cambió (logout, cambio de empresa) mientras se
                // renovaba: no es un fallo del servidor.
                throw RefreshFailure(underlying: CancellationError())
            } catch {
                throw RefreshFailure(
                    underlying: APIError.refreshUnavailable(
                        reason: (error as? LocalizedError)?.errorDescription ?? "error desconocido",
                        statusCode: nil
                    )
                )
            }
            guard generation == sessionGeneration else { throw CancellationError() }
            return try await authenticatedData(endpoint, retriedAfterRefresh: true)
        case 403:
            // Un permiso/plan insuficiente no invalida la sesión ni la caché
            // offline: se propaga el mensaje para que la UI lo muestre.
            throw APIError.forbidden(message: extractMessage(from: data))
        case 400, 422:
            let message = extractMessage(from: data) ?? "Revisa los datos ingresados."
            if let code = extractCode(from: data) {
                throw APIError.validationCode(message: message, code: code)
            }
            throw APIError.validation(message)
        default:
            throw APIError.server(
                statusCode: http.statusCode,
                message: extractMessage(from: data)
            )
        }
    }

    /// Rotación de tokens con single-flight: las llamadas concurrentes
    /// comparten el mismo refresh en curso.
    private func refreshTokens() async throws -> TokenPair {
        if let task = refreshTask {
            #if DEBUG
            onSharedRefreshWait?()
            #endif
            return try await task.value
        }
        let generation = sessionGeneration
        let task = Task<TokenPair, Error> {
            do {
                let pair = try await self.performRefresh()
                guard generation == self.sessionGeneration else { throw CancellationError() }
                self.tokenStore.saveRefreshToken(pair.refreshToken.token)
                self.accessToken = pair.accessToken.token
                return pair
            } catch {
                guard generation == self.sessionGeneration else { throw CancellationError() }
                switch error {
                case APIError.unauthorized, APIError.refreshRejected:
                    // Rechazo definitivo: la sesión ya no es recuperable.
                    self.expireSession()
                default:
                    break
                }
                throw error
            }
        }
        refreshTask = task
        do {
            let pair = try await task.value
            if generation == sessionGeneration { refreshTask = nil }
            return pair
        } catch {
            if generation == sessionGeneration { refreshTask = nil }
            throw error
        }
    }

    private func performRefresh() async throws -> TokenPair {
        guard let refreshToken = tokenStore.loadRefreshToken(), !refreshToken.isEmpty else {
            throw APIError.unauthorized
        }
        let request = try buildRequest(
            for: Endpoint(
                path: "/auth/refresh",
                method: .post,
                body: RefreshRequest(refreshToken: refreshToken),
                requiresAuth: false,
                maxRetries: 0
            )
        )
        do {
            let (data, response) = try await send(request)
            guard let http = response as? HTTPURLResponse else { throw APIError.unknown }
            guard (200..<300).contains(http.statusCode) else {
                if http.statusCode == 401 { throw APIError.unauthorized }
                // El backend responde 403 cuando el usuario está inactivo y 400
                // cuando el token no cumple el contrato: ambos son rechazos
                // definitivos, no fallos temporales. Solo 429 y 5xx son
                // temporales.
                if http.statusCode == 429 || http.statusCode >= 500 {
                    throw APIError.server(statusCode: http.statusCode, message: extractMessage(from: data))
                }
                throw APIError.refreshRejected(
                    statusCode: http.statusCode,
                    message: extractMessage(from: data)
                )
            }
            return try decode(data, as: TokenPair.self)
        } catch let apiError as APIError where apiError.allowsOfflineFallback {
            // Fallo temporal de red o servidor 5xx al renovar: no expira la sesión
            // ni toca el refresh token; se propaga tal cual para que el llamante
            // decida (p. ej. mostrar aviso y reintentar manualmente).
            throw apiError
        }
    }

    private func expireSession() {
        clearCredentials()
        onSessionExpired?()
    }

    // MARK: - Construcción

    private func buildRequest(for endpoint: Endpoint) throws -> URLRequest {
        let root: URL
        switch endpoint.base {
        case .apiV1:
            guard let apiBase = APIConfiguration.apiBaseURL else {
                throw APIError.notConfigured
            }
            root = apiBase
        case .origin:
            guard let origin = APIConfiguration.baseURL else {
                throw APIError.notConfigured
            }
            root = origin
        }
        var url = root
        for part in endpoint.path.split(separator: "/") {
            url.appendPathComponent(String(part))
        }
        var components = URLComponents(url: url, resolvingAgainstBaseURL: true)
        components?.queryItems = endpoint.queryItems.isEmpty ? nil : endpoint.queryItems
        guard let finalURL = components?.url else {
            throw APIError.unknown
        }

        var request = URLRequest(url: finalURL)
        request.httpMethod = endpoint.method.rawValue
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if endpoint.body != nil {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONEncoder.tcp.encode(endpoint.body!)
        }
        if endpoint.requiresAuth, let token = accessToken {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        for (field, value) in endpoint.extraHeaders {
            request.setValue(value, forHTTPHeaderField: field)
        }
        return request
    }

    private func send(_ request: URLRequest) async throws -> (Data, URLResponse) {
        do {
            return try await urlSession.data(for: request)
        } catch is CancellationError {
            // La cancelación no es un fallo de red: se propaga para que no se
            // reintente ni se interprete como un fallo elegible para caché.
            throw CancellationError()
        } catch let urlError as URLError where urlError.code == .cancelled {
            throw CancellationError()
        } catch let urlError as URLError {
            throw APIError.network(urlError.localizedDescription)
        } catch {
            throw APIError.network(error.localizedDescription)
        }
    }

    private func decode<T: Decodable>(_ data: Data, as type: T.Type) throws -> T {
        if data.isEmpty, T.self == EmptyResponse.self {
            // swiftlint:disable:next force_cast
            return EmptyResponse() as! T
        }
        do {
            return try JSONDecoder.tcp.decode(T.self, from: data)
        } catch {
            throw APIError.decoding
        }
    }

    private func extractMessage(from data: Data) -> String? {
        guard !data.isEmpty,
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        else {
            return nil
        }
        return (json["message"] as? String) ?? (json["error"] as? String)
    }

    private func extractCode(from data: Data) -> String? {
        guard !data.isEmpty,
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        else {
            return nil
        }
        return json["code"] as? String
    }

    private func backoffNanoseconds(for attempt: Int) -> UInt64 {
        let seconds = [0.5, 1.0, 2.0][min(attempt, 2)]
        return UInt64(seconds * 1_000_000_000)
    }
}
