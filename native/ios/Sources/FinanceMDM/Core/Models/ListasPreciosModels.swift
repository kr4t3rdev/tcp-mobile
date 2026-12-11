import Foundation

// MARK: - ListaPrecio

struct PrecioListaItem: Codable, Equatable, Hashable {
    let productoId: String
    let productoNombre: String?
    let precio: Double
}

struct ListaPrecio: Codable, Identifiable, Equatable, Hashable {
    let listaId: String
    let nombre: String
    let descripcion: String?
    let esDefault: Bool
    let precios: [PrecioListaItem]?
    let createdAt: Date?
    let updatedAt: Date?

    var id: String { listaId }
}

// MARK: - Respuestas

/// `GET /mobile/v1/listas-precios` — el backend devuelve `{ items }`.
struct ListasPreciosResponse: Decodable {
    let items: [ListaPrecio]
}

/// `GET /mobile/v1/listas-precios/[id]` — el backend devuelve `{ listaPrecio }`.
struct ListaPrecioDetailResponse: Decodable {
    let listaPrecio: ListaPrecio
}
