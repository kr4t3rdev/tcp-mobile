import Foundation

/// Operaciones de empleados contra el API mobile v1.
@MainActor
final class EmpleadosService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /mobile/v1/empleados` — listado.
    func list() async throws -> [Empleado] {
        let response: EmpleadosResponse = try await client.request(
            Endpoint(path: "/empleados")
        )
        return response.items
    }

    /// `GET /mobile/v1/empleados/[id]` — detalle.
    func getById(_ id: String) async throws -> Empleado {
        let response: EmpleadoDetailResponse = try await client.request(
            Endpoint(path: "/empleados/\(id)")
        )
        return response.empleado
    }
}
