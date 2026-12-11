import Foundation

/// Paginación del contrato: los listados devuelven `{items, pagination?}`.
struct Pagination: Codable, Equatable {
    let page: Int
    let limit: Int
    let total: Int
    let totalPages: Int
}

struct PaginatedResponse<Item: Decodable>: Decodable {
    let items: [Item]
    let pagination: Pagination?
}
