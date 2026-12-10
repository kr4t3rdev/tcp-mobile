import Foundation

/// Operaciones de transferencias contra el API mobile v1.
@MainActor
final class TransferenciasService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/transferencias` — listado con filtros opcionales.
    func list(estado: String? = nil) async throws -> [Transferencia] {
        var queryItems: [URLQueryItem] = []
        if let estado, !estado.isEmpty {
            queryItems.append(URLQueryItem(name: "estado", value: estado))
        }
        let response: TransferenciasResponse = try await client.request(
            Endpoint(path: "/transferencias", queryItems: queryItems)
        )
        return response.items
    }

    /// `GET /mobile/v1/transferencias/[id]` — detalle.
    func getById(_ id: String) async throws -> Transferencia {
        let response: TransferenciaDetailResponse = try await client.request(
            Endpoint(path: "/transferencias/\(id)")
        )
        return response.transferencia
    }
}
