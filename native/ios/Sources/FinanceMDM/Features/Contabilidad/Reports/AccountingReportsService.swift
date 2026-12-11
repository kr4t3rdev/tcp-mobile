import Foundation

/// Reportes contables contra el API mobile v1.
/// Equivale a `accounting-reports-api.ts` del cliente de referencia.
/// Todos son de lectura.
@MainActor
final class AccountingReportsService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    /// `GET /accounting/reports/summary`
    func summary() async throws -> ReportResponse {
        try await client.request(Endpoint(path: "/accounting/reports/summary"))
    }

    /// `GET /accounting/reports/movements` (filtros opcionales).
    func movements(
        busqueda: String? = nil,
        fechaInicio: Date? = nil,
        fechaFin: Date? = nil,
        cuentaId: String? = nil,
        tipoMovimiento: String? = nil,
        moneda: String? = nil,
        page: Int = 1,
        limit: Int = 20
    ) async throws -> ReportResponse {
        var queryItems: [URLQueryItem] = [
            URLQueryItem(name: "page", value: String(page)),
            URLQueryItem(name: "limit", value: String(limit)),
        ]
        if let busqueda, !busqueda.isEmpty {
            queryItems.append(URLQueryItem(name: "busqueda", value: busqueda))
        }
        if let fechaInicio {
            queryItems.append(URLQueryItem(name: "fechaInicio", value: ISO8601DateFormatter().string(from: fechaInicio)))
        }
        if let fechaFin {
            queryItems.append(URLQueryItem(name: "fechaFin", value: ISO8601DateFormatter().string(from: fechaFin)))
        }
        if let cuentaId {
            queryItems.append(URLQueryItem(name: "cuentaId", value: cuentaId))
        }
        if let tipoMovimiento, !tipoMovimiento.isEmpty {
            queryItems.append(URLQueryItem(name: "tipoMovimiento", value: tipoMovimiento))
        }
        if let moneda, !moneda.isEmpty {
            queryItems.append(URLQueryItem(name: "moneda", value: moneda))
        }
        return try await client.request(
            Endpoint(path: "/accounting/reports/movements", queryItems: queryItems)
        )
    }

    /// `GET /accounting/reports/transfers`
    func transfers() async throws -> ReportResponse {
        try await client.request(Endpoint(path: "/accounting/reports/transfers"))
    }

    /// `GET /accounting/reports/overdue-invoices`
    func overdueInvoices() async throws -> ReportResponse {
        try await client.request(Endpoint(path: "/accounting/reports/overdue-invoices"))
    }

    /// `GET /accounting/reports/client-account-analysis`
    func clientAccountAnalysis() async throws -> ReportResponse {
        try await client.request(Endpoint(path: "/accounting/reports/client-account-analysis"))
    }

    /// `GET /accounting/reports/exchange`
    func exchange() async throws -> ReportResponse {
        try await client.request(Endpoint(path: "/accounting/reports/exchange"))
    }

    /// `GET /accounting/reports/exchange-impact`
    func exchangeImpact() async throws -> ReportResponse {
        try await client.request(Endpoint(path: "/accounting/reports/exchange-impact"))
    }

    /// `GET /accounting/advances/reports/summary`
    func advancesSummary() async throws -> ReportResponse {
        try await client.request(Endpoint(path: "/accounting/advances/reports/summary"))
    }

    /// `GET /accounting/advances/reports/customers`
    func advancesCustomers() async throws -> [Advance] {
        struct Response: Decodable { let items: [Advance]? }
        let response: Response = try await client.request(
            Endpoint(path: "/accounting/advances/reports/customers")
        )
        return response.items ?? []
    }

    /// `GET /accounting/advances/reports/providers`
    func advancesProviders() async throws -> [Advance] {
        struct Response: Decodable { let items: [Advance]? }
        let response: Response = try await client.request(
            Endpoint(path: "/accounting/advances/reports/providers")
        )
        return response.items ?? []
    }
}
