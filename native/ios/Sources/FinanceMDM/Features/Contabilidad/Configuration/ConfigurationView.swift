import SwiftUI

/// Submenú de Configuración contable.
struct AccountingConfigurationView: View {
    private let items: [ModuleMenuItem] = [
        ModuleMenuItem(
            key: "tipos-pago",
            title: "Tipos de pago",
            description: "Editar y eliminar tipos de pago",
            systemImage: "creditcard.fill"
        ),
        ModuleMenuItem(
            key: "monedas",
            title: "Monedas",
            description: "Monedas configuradas",
            systemImage: "dollarsign.circle.fill"
        ),
        ModuleMenuItem(
            key: "tasas",
            title: "Tasas de cambio",
            description: "Tasas FX vigentes",
            systemImage: "arrow.triangle.2.circlepath"
        ),
        ModuleMenuItem(
            key: "auditoria",
            title: "Auditoría",
            description: "Registro de acciones contables",
            systemImage: "list.bullet.clipboard.fill"
        ),
    ]

    var body: some View {
        ModuleMenuView(title: "Configuración", items: items) { item in
            switch item.key {
            case "tipos-pago":
                AnyView(PaymentTypesView())
            case "monedas":
                AnyView(CurrenciesView())
            case "tasas":
                AnyView(ExchangeRatesView())
            case "auditoria":
                AnyView(AuditLogsView())
            default:
                AnyView(ModulePlaceholderView(
                    title: item.title,
                    description: item.description,
                    systemImage: item.systemImage
                ))
            }
        }
    }
}

// MARK: - Monedas

@MainActor
final class CurrenciesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Currency])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await AccountingConfigurationService(client: client).listCurrencies()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las monedas."
            )
        }
    }
}

/// Listado de monedas (lectura).
struct CurrenciesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = CurrenciesViewModel()

    var body: some View {
        content
            .navigationTitle("Monedas")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando monedas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let currencies):
            if currencies.isEmpty {
                EmptyStateView(title: "Sin monedas", message: "No hay monedas configuradas.", systemImage: "dollarsign.circle")
            } else {
                List(currencies) { currency in
                    HStack {
                        Text(currency.simbolo ?? currency.codigo ?? "—")
                            .font(.title2)
                            .frame(width: 44)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(currency.nombre ?? currency.codigo ?? "Moneda")
                                .font(.headline)
                            if let codigo = currency.codigo {
                                Text(codigo)
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                            }
                        }
                        Spacer()
                        if currency.isActive == false {
                            Text("Inactiva")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .frame(minHeight: 44)
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Tasas de cambio

@MainActor
final class ExchangeRatesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([ExchangeRate])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await AccountingConfigurationService(client: client).listExchangeRates()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las tasas."
            )
        }
    }
}

/// Listado de tasas de cambio (lectura).
struct ExchangeRatesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ExchangeRatesViewModel()

    var body: some View {
        content
            .navigationTitle("Tasas de cambio")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando tasas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let rates):
            if rates.isEmpty {
                EmptyStateView(title: "Sin tasas", message: "No hay tasas de cambio registradas.", systemImage: "arrow.triangle.2.circlepath")
            } else {
                List(rates) { rate in
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text("\(rate.monedaOrigen ?? "?") → \(rate.monedaDestino ?? "?")")
                                .font(.headline)
                            Spacer()
                            Text(rate.tasa.map {
                                Formatters.decimal.string(from: NSNumber(value: $0)) ?? "\($0)"
                            } ?? "—")
                                .font(.headline)
                                .monospacedDigit()
                        }
                        if let fecha = rate.fecha {
                            Text(Formatters.shortDateTime.string(from: fecha))
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .frame(minHeight: 44)
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Auditoría

@MainActor
final class AuditLogsViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([AuditLog])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let response = try await AccountingConfigurationService(client: client).listLogs()
            state = .loaded(response.items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la auditoría."
            )
        }
    }
}

/// Registro de auditoría contable (lectura).
struct AuditLogsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = AuditLogsViewModel()

    var body: some View {
        content
            .navigationTitle("Auditoría")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando auditoría…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let logs):
            if logs.isEmpty {
                EmptyStateView(title: "Sin registros", message: "No hay actividad auditada.", systemImage: "list.bullet.clipboard")
            } else {
                List(logs, id: \.identifier) { log in
                    VStack(alignment: .leading, spacing: 4) {
                        Text(log.accion ?? "Acción")
                            .font(.headline)
                            .lineLimit(2)
                        HStack {
                            Text(log.entidad ?? "—")
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                            Spacer()
                            if let fecha = log.createdAt {
                                Text(Formatters.shortDateTime.string(from: fecha))
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                    .frame(minHeight: 44)
                }
                .listStyle(.plain)
            }
        }
    }
}
