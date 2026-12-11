import CryptoKit
import Foundation

/// Contexto de negocio al que pertenece una respuesta cacheada. Sin estos
/// tres valores no se escribe ni se lee caché, para no mezclar usuarios,
/// empresas ni servidores.
struct OfflineCacheScope: Equatable {
    let apiBaseURL: URL
    let userId: String
    let tenantId: String

    @MainActor
    static func current(userId: String?, tenantId: String?) -> OfflineCacheScope? {
        guard let userId, !userId.isEmpty,
              let tenantId, !tenantId.isEmpty,
              let apiBaseURL = APIConfiguration.baseURL
        else {
            return nil
        }
        return OfflineCacheScope(
            apiBaseURL: apiBaseURL,
            userId: userId,
            tenantId: tenantId
        )
    }
}

/// Respuesta GET guardada: cuerpo crudo y fecha de descarga.
struct CachedResponse {
    let payload: Data
    let fetchedAt: Date
}

/// Error propio de la caché de respuestas.
enum OfflineCacheError: Error {
    case couldNotCreateTemporaryFile
}

/// Contrato de persistencia de respuestas GET para el modo offline.
protocol OfflineResponseCaching {
    func load(for endpoint: Endpoint, scope: OfflineCacheScope) throws -> CachedResponse?
    func save(_ payload: Data, for endpoint: Endpoint, scope: OfflineCacheScope) throws
    /// Descarta una entrada (por ejemplo, porque su JSON interno no se pudo
    /// decodificar) para que no se degrade la caché en silencio.
    func remove(for endpoint: Endpoint, scope: OfflineCacheScope) throws
    func clearAll() throws
}

/// Clave estable por método, ruta, query ordenada y scope. El SHA-256 evita
/// exponer rutas o identificadores de cuenta en el nombre del archivo.
enum OfflineResponseKey {
    static func value(for endpoint: Endpoint, scope: OfflineCacheScope) -> String {
        let query = endpoint.queryItems
            .map { "\(encode($0.name))=\(encode($0.value ?? ""))" }
            .sorted()
            .joined(separator: "&")
        let base = switch endpoint.base {
        case .apiV1: "v1"
        case .origin: "origin"
        }
        let normalizedOrigin = scope.apiBaseURL.absoluteString
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let raw = [
            base,
            normalizedOrigin,
            scope.userId,
            scope.tenantId,
            endpoint.method.rawValue,
            endpoint.path,
            query
        ].joined(separator: "\u{0}")
        return SHA256.hash(data: Data(raw.utf8))
            .map { String(format: "%02x", $0) }
            .joined()
    }

    /// Codificación estricta de cada componente de la query: un valor que
    /// contenga `&` o `=` no puede colisionar con dos parámetros distintos.
    private static func encode(_ component: String) -> String {
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-._~")
        return component.addingPercentEncoding(withAllowedCharacters: allowed) ?? component
    }
}

/// Guarda una respuesta por endpoint y scope usando protección de archivos iOS
/// y exclusión de backup, igual que la caché del catálogo de productos.
final class FileOfflineResponseCache: OfflineResponseCaching {
    static let shared = FileOfflineResponseCache()

    private struct StoredResponse: Codable {
        let payload: Data
        let fetchedAt: Date
    }

    private let directoryURL: URL
    private let fileManager: FileManager
    private let encoder = JSONEncoder()
    private let decoder = JSONDecoder()

    init(
        directoryURL: URL? = nil,
        fileManager: FileManager = .default
    ) {
        self.fileManager = fileManager
        let applicationSupportURL = fileManager.urls(
            for: .applicationSupportDirectory,
            in: .userDomainMask
        ).first ?? fileManager.temporaryDirectory
        self.directoryURL = directoryURL
            ?? applicationSupportURL.appendingPathComponent(
                "OfflineResponses",
                isDirectory: true
            )
    }

    func load(for endpoint: Endpoint, scope: OfflineCacheScope) throws -> CachedResponse? {
        let url = fileURL(for: endpoint, scope: scope)
        guard fileManager.fileExists(atPath: url.path) else { return nil }
        let data = try Data(contentsOf: url)
        do {
            let stored = try decoder.decode(StoredResponse.self, from: data)
            return CachedResponse(payload: stored.payload, fetchedAt: stored.fetchedAt)
        } catch {
            try? fileManager.removeItem(at: url)
            return nil
        }
    }

    func save(_ payload: Data, for endpoint: Endpoint, scope: OfflineCacheScope) throws {
        try fileManager.createDirectory(
            at: directoryURL,
            withIntermediateDirectories: true,
            attributes: [.protectionKey: FileProtectionType.complete]
        )
        // El directorio completo queda fuera de backup **antes** de escribir:
        // ni siquiera un temporal huérfano puede acabar en una copia.
        var directoryValues = URLResourceValues()
        directoryValues.isExcludedFromBackup = true
        var directory = directoryURL
        try directory.setResourceValues(directoryValues)
        let stored = StoredResponse(payload: payload, fetchedAt: Date())
        let data = try encoder.encode(stored)
        let url = fileURL(for: endpoint, scope: scope)
        let temporaryURL = directoryURL
            .appendingPathComponent(".\(UUID().uuidString).tmp")
        defer { try? fileManager.removeItem(at: temporaryURL) }
        // El temporal nace vacío y protegido; el contenido se escribe después.
        guard fileManager.createFile(
            atPath: temporaryURL.path,
            contents: nil,
            attributes: [.protectionKey: FileProtectionType.complete]
        ) else {
            throw OfflineCacheError.couldNotCreateTemporaryFile
        }
        try data.write(to: temporaryURL)
        try fileManager.setAttributes(
            [.protectionKey: FileProtectionType.complete],
            ofItemAtPath: temporaryURL.path
        )
        var resourceValues = URLResourceValues()
        resourceValues.isExcludedFromBackup = true
        var temporaryFileURL = temporaryURL
        try temporaryFileURL.setResourceValues(resourceValues)
        // Publicación en el mismo volumen: el reemplazo es atómico y el
        // archivo final conserva la protección y la exclusión de backup.
        if fileManager.fileExists(atPath: url.path) {
            _ = try fileManager.replaceItemAt(url, withItemAt: temporaryURL)
        } else {
            try fileManager.moveItem(at: temporaryURL, to: url)
        }
    }

    func remove(for endpoint: Endpoint, scope: OfflineCacheScope) throws {
        let url = fileURL(for: endpoint, scope: scope)
        guard fileManager.fileExists(atPath: url.path) else { return }
        try fileManager.removeItem(at: url)
    }

    func clearAll() throws {
        guard fileManager.fileExists(atPath: directoryURL.path) else { return }
        do {
            try fileManager.removeItem(at: directoryURL)
        } catch {
            // Si no se puede borrar el directorio, se vacía contenido a
            // contenido para no dejar datos de la sesión anterior.
            let contents = try fileManager.contentsOfDirectory(
                at: directoryURL,
                includingPropertiesForKeys: nil
            )
            for item in contents {
                try? fileManager.removeItem(at: item)
            }
            try fileManager.removeItem(at: directoryURL)
        }
    }

    private func fileURL(for endpoint: Endpoint, scope: OfflineCacheScope) -> URL {
        let key = OfflineResponseKey.value(for: endpoint, scope: scope)
        return directoryURL.appendingPathComponent("\(key).json")
    }
}
