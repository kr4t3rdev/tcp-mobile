import CryptoKit
import Foundation

// Modelos de productos del API mobile v1.
// Formas copiadas del SDK generado (`sdks/mobile-v1/typescript/src/models`).

/// Producto del catálogo. Todos los campos son opcionales en el contrato.
struct Product: Codable, Equatable {
    let id: String?
    let nombre: String?
    let codigo: String?
    let codigoInterno: String?
    let codigoNegocio: String?
    let sku: String?
    let precio: Double?
    let costo: Double?
    let stock: Double?
    let isActive: Bool?

    private enum CodingKeys: String, CodingKey {
        case id, nombre, codigo, codigoInterno, codigoNegocio, sku
        case precio, precioVenta, costo, precioCosto, stock, isActive
    }

    init(
        id: String?,
        nombre: String?,
        codigo: String? = nil,
        codigoInterno: String? = nil,
        codigoNegocio: String? = nil,
        sku: String? = nil,
        precio: Double? = nil,
        costo: Double? = nil,
        stock: Double? = nil,
        isActive: Bool? = nil
    ) {
        self.id = id
        self.nombre = nombre
        self.codigoInterno = codigoInterno
        self.codigoNegocio = codigoNegocio
        self.sku = sku
        self.codigo = codigo ?? codigoNegocio ?? codigoInterno ?? sku
        self.precio = precio
        self.costo = costo
        self.stock = stock
        self.isActive = isActive
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decodeIfPresent(String.self, forKey: .id)
        nombre = try container.decodeIfPresent(String.self, forKey: .nombre)
        codigoInterno = try container.decodeIfPresent(String.self, forKey: .codigoInterno)
        codigoNegocio = try container.decodeIfPresent(String.self, forKey: .codigoNegocio)
        sku = try container.decodeIfPresent(String.self, forKey: .sku)
        codigo = try container.decodeIfPresent(String.self, forKey: .codigo)
            ?? codigoNegocio ?? codigoInterno ?? sku
        precio = container.decodeLenientDouble(forKey: .precio)
            ?? container.decodeLenientDouble(forKey: .precioVenta)
        costo = container.decodeLenientDouble(forKey: .costo)
            ?? container.decodeLenientDouble(forKey: .precioCosto)
        stock = container.decodeLenientDouble(forKey: .stock)
        isActive = try container.decodeIfPresent(Bool.self, forKey: .isActive)
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encodeIfPresent(id, forKey: .id)
        try container.encodeIfPresent(nombre, forKey: .nombre)
        try container.encodeIfPresent(codigo, forKey: .codigo)
        try container.encodeIfPresent(codigoInterno, forKey: .codigoInterno)
        try container.encodeIfPresent(codigoNegocio, forKey: .codigoNegocio)
        try container.encodeIfPresent(sku, forKey: .sku)
        try container.encodeIfPresent(precio, forKey: .precio)
        try container.encodeIfPresent(costo, forKey: .costo)
        try container.encodeIfPresent(stock, forKey: .stock)
        try container.encodeIfPresent(isActive, forKey: .isActive)
    }

    var searchableCodes: [String] {
        [codigo, codigoInterno, codigoNegocio, sku].compactMap { $0 }
    }

    var displayName: String { nombre ?? codigo ?? "Producto" }

    /// Estado del stock (igual que el cliente de referencia).
    var stockStatus: StockStatus {
        let value = stock ?? 0
        if value <= 0 { return .sinStock }
        if value <= 10 { return .bajo }
        return .normal
    }
}

enum StockStatus {
    case sinStock
    case bajo
    case normal

    var title: String {
        switch self {
        case .sinStock: return "Sin stock"
        case .bajo: return "Stock bajo"
        case .normal: return "Stock normal"
        }
    }
}

/// `GET /products` → `{items}`.
struct ProductsResponse: Decodable {
    let items: [Product]
}

/// `GET /products/{id}` → el producto.
typealias ProductDetailResponse = Product

/// `GET /products/stock` → `{items}`.
struct ProductStockResponse: Decodable {
    let items: [Product]
}

/// Proyección sin costo que entrega el feed offline mobile v1.
struct MobileSyncProduct: Decodable, Equatable {
    let id: String
    let nombre: String
    let precioVenta: Int
    let stock: Int
    let codigoInterno: String?
    let codigoNegocio: String?
    let sku: String?

    var product: Product {
        Product(
            id: id,
            nombre: nombre,
            codigo: codigoNegocio ?? codigoInterno ?? sku,
            codigoInterno: codigoInterno,
            codigoNegocio: codigoNegocio,
            sku: sku,
            precio: Double(precioVenta),
            stock: Double(stock),
            isActive: nil
        )
    }
}

struct ProductSyncSnapshotResponse: Decodable {
    let items: [MobileSyncProduct]
    let nextPageToken: String?
    let changesCursor: String
}

struct ProductSyncChangesResponse: Decodable {
    let changes: [MobileProductSyncChange]
    let cursor: String
}

struct MobileProductSyncChange: Decodable, Equatable {
    let sequence: String
    let productId: String
    let operation: String
    let product: MobileSyncProduct?
}

/// Tipo de ubicación para la consulta de stock.
enum StockLocationType: String, Codable {
    case almacen
    case puntoVenta = "punto_venta"

    var title: String {
        switch self {
        case .almacen: return "Almacén"
        case .puntoVenta: return "Punto de venta"
        }
    }
}

// MARK: - Decodificación tolerante

extension KeyedDecodingContainer {
    /// Decodifica un Double aceptando número, entero o cadena
    /// (el contrato no siempre es consistente).
    func decodeLenientDouble(forKey key: Key) -> Double? {
        if let value = try? decode(Double.self, forKey: key) { return value }
        if let value = try? decode(Int.self, forKey: key) { return Double(value) }
        if let text = try? decode(String.self, forKey: key),
           let value = Double(text) { return value }
        return nil
    }
}

/// Identifica un catálogo local sin exponer datos de cuenta en el nombre del archivo.
struct ProductCatalogCacheScope: Equatable {
    let apiBaseURL: URL
    let userId: String
    let tenantId: String

    var cacheKey: String {
        let value = [
            apiBaseURL.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/")),
            userId,
            tenantId
        ].joined(separator: "\u{0}")
        let digest = SHA256.hash(data: Data(value.utf8))
        return digest.map { String(format: "%02x", $0) }.joined()
    }
}

/// Catálogo descargado y fecha de la última sincronización completa.
struct CachedProductCatalog: Codable, Equatable {
    private let entries: [CachedProduct]
    let fetchedAt: Date
    let changesCursor: String?

    var products: [Product] {
        entries.map(\.product)
    }

    init(products: [Product], fetchedAt: Date, changesCursor: String? = nil) {
        entries = products.map(CachedProduct.init)
        self.fetchedAt = fetchedAt
        self.changesCursor = changesCursor
    }
}

/// Datos mínimos para consulta offline; el costo no se conserva en el dispositivo.
private struct CachedProduct: Codable, Equatable {
    let id: String?
    let nombre: String?
    let codigo: String?
    let codigoInterno: String?
    let codigoNegocio: String?
    let sku: String?
    let precio: Double?
    let stock: Double?
    let isActive: Bool?

    init(_ product: Product) {
        id = product.id
        nombre = product.nombre
        codigo = product.codigo
        codigoInterno = product.codigoInterno
        codigoNegocio = product.codigoNegocio
        sku = product.sku
        precio = product.precio
        stock = product.stock
        isActive = product.isActive
    }

    var product: Product {
        Product(
            id: id,
            nombre: nombre,
            codigo: codigo,
            codigoInterno: codigoInterno,
            codigoNegocio: codigoNegocio,
            sku: sku,
            precio: precio,
            costo: nil,
            stock: stock,
            isActive: isActive
        )
    }
}

/// Contrato de persistencia del catálogo offline.
protocol ProductCatalogCaching {
    func load(for scope: ProductCatalogCacheScope) throws -> CachedProductCatalog?
    func save(_ catalog: CachedProductCatalog, for scope: ProductCatalogCacheScope) throws
    func clear(for scope: ProductCatalogCacheScope) throws
    func clearAll() throws
}

/// Guarda una instantánea por usuario, tenant y servidor usando protección de archivos iOS.
final class FileProductCatalogCache: ProductCatalogCaching {
    static let shared = FileProductCatalogCache()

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
                "OfflineProductCatalog",
                isDirectory: true
            )
    }

    func load(for scope: ProductCatalogCacheScope) throws -> CachedProductCatalog? {
        let url = fileURL(for: scope)
        guard fileManager.fileExists(atPath: url.path) else { return nil }
        let data = try Data(contentsOf: url)
        do {
            return try decoder.decode(CachedProductCatalog.self, from: data)
        } catch {
            try? fileManager.removeItem(at: url)
            return nil
        }
    }

    func save(_ catalog: CachedProductCatalog, for scope: ProductCatalogCacheScope) throws {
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
        let data = try encoder.encode(catalog)
        let url = fileURL(for: scope)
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

    func clear(for scope: ProductCatalogCacheScope) throws {
        let url = fileURL(for: scope)
        guard fileManager.fileExists(atPath: url.path) else { return }
        try fileManager.removeItem(at: url)
    }

    func clearAll() throws {
        guard fileManager.fileExists(atPath: directoryURL.path) else { return }
        try fileManager.removeItem(at: directoryURL)
    }

    private func fileURL(for scope: ProductCatalogCacheScope) -> URL {
        directoryURL.appendingPathComponent("\(scope.cacheKey).json")
    }
}
