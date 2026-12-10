import Foundation

// MARK: - Categoria

struct Categoria: Codable, Identifiable, Equatable, Hashable {
    let categoryId: String
    let nombre: String
    let descripcion: String?
    let createdAt: Date?
    let updatedAt: Date?

    var id: String { categoryId }
}

// MARK: - Respuestas

/// `GET /mobile/v1/categorias` — el backend devuelve `{ items }`.
struct CategoriasResponse: Decodable {
    let items: [Categoria]
}

/// `GET /mobile/v1/categorias/[id]` — el backend devuelve `{ categoria }`.
struct CategoriaDetailResponse: Decodable {
    let categoria: Categoria
}
