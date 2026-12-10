import SwiftUI

/// Submenú de Conciliaciones: resumen, ventas, servicios y gastos.
struct ReconciliationView: View {
    private let items: [ModuleMenuItem] = [
        ModuleMenuItem(
            key: "resumen",
            title: "Resumen",
            description: "Estadísticas y actividad reciente",
            systemImage: "chart.pie.fill"
        ),
        ModuleMenuItem(
            key: "ventas",
            title: "Ventas",
            description: "Ventas pendientes e historial",
            systemImage: "cart.fill"
        ),
        ModuleMenuItem(
            key: "servicios",
            title: "Servicios",
            description: "Servicios pendientes e historial",
            systemImage: "wrench.and.screwdriver.fill"
        ),
        ModuleMenuItem(
            key: "gastos",
            title: "Gastos",
            description: "Gastos pendientes e historial",
            systemImage: "receipt.fill"
        ),
    ]

    var body: some View {
        ModuleMenuView(title: "Conciliaciones", items: items) { item in
            switch item.key {
            case "resumen":
                AnyView(ReconciliationSummaryView())
            case "ventas":
                AnyView(ReconciliationModuleView(module: .ventas))
            case "servicios":
                AnyView(ReconciliationModuleView(module: .servicios))
            case "gastos":
                AnyView(ReconciliationModuleView(module: .gastos))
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

// MARK: - Resumen

@MainActor
final class ReconciliationSummaryViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(ReconciliationStats)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let stats = try await AccountingReconciliationService(client: client).getStats()
            state = .loaded(stats)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las estadísticas."
            )
        }
    }
}

/// Resumen de conciliaciones: métricas globales, por módulo y actividad reciente.
struct ReconciliationSummaryView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ReconciliationSummaryViewModel()

    var body: some View {
        content
            .navigationTitle("Resumen")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando resumen…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let stats):
            List {
                Section("General") {
                    LabeledContent("Pendientes", value: "\(Int(stats.stats.totalPending))")
                    LabeledContent("Completadas hoy", value: "\(Int(stats.stats.completedToday))")
                    LabeledContent(
                        "Monto reconciliado",
                        value: money(stats.stats.reconciledAmount, currencyCode: nil)
                    )
                    LabeledContent(
                        "Eficiencia",
                        value: "\(Formatters.decimal.string(from: NSNumber(value: stats.stats.efficiency)) ?? "0") %"
                    )
                }

                Section("Por módulo") {
                    moduleRow(title: "Ventas", stats: stats.modules.ventas)
                    moduleRow(title: "Servicios", stats: stats.modules.servicios)
                    moduleRow(title: "Gastos", stats: stats.modules.gastos)
                }

                Section("Actividad reciente") {
                    if stats.recentActivity.isEmpty {
                        Text("Sin actividad reciente.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(stats.recentActivity) { activity in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(activity.description)
                                        .font(.subheadline)
                                        .lineLimit(2)
                                    Spacer()
                                    Text(money(activity.amount, currencyCode: nil))
                                        .font(.subheadline)
                                        .monospacedDigit()
                                }
                                HStack {
                                    Text(activity.type.title)
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                    Spacer()
                                    Text(Formatters.shortDateTime.string(from: activity.date))
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                }
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }
            }
        }
    }

    private func moduleRow(title: String, stats: ReconciliationModuleStats) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.headline)
            HStack {
                Text("Pendientes: \(Int(stats.pending))")
                Spacer()
                Text("Hoy: \(Int(stats.completedToday))/\(Int(stats.totalToday))")
            }
            .font(.footnote)
            .foregroundStyle(.secondary)
        }
        .frame(minHeight: 44)
    }
}

// MARK: - Módulo (pendientes + historial)

/// Módulo de conciliación: ventas, servicios o gastos.
enum ReconciliationModule: String, CaseIterable {
    case ventas
    case servicios
    case gastos

    var title: String {
        switch self {
        case .ventas: return "Ventas"
        case .servicios: return "Servicios"
        case .gastos: return "Gastos"
        }
    }
}

@MainActor
final class ReconciliationModuleViewModel: ObservableObject {
    enum Tab {
        case pending
        case history
    }

    enum State: Equatable {
        case idle
        case loading
        case loaded([Reconciliation])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var tab: Tab = .pending

    let module: ReconciliationModule

    init(module: ReconciliationModule) {
        self.module = module
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let service = AccountingReconciliationService(client: client)
            let response: ReconciliationListResponse
            switch (module, tab) {
            case (.ventas, .pending): response = try await service.listSales()
            case (.ventas, .history): response = try await service.salesHistory()
            case (.servicios, .pending): response = try await service.listServices()
            case (.servicios, .history): response = try await service.servicesHistory()
            case (.gastos, .pending): response = try await service.listExpenses()
            case (.gastos, .history): response = try await service.expensesHistory()
            }
            state = .loaded(response.items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las conciliaciones."
            )
        }
    }
}

/// Pendientes por conciliar e historial del módulo.
struct ReconciliationModuleView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel: ReconciliationModuleViewModel

    init(module: ReconciliationModule) {
        _viewModel = StateObject(wrappedValue: ReconciliationModuleViewModel(module: module))
    }

    var body: some View {
        content
            .navigationTitle(viewModel.module.title)
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
            .onChange(of: viewModel.tab) {
                Task { await viewModel.load(using: session.client) }
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let items):
            VStack(spacing: 0) {
                Picker("Vista", selection: $viewModel.tab) {
                    Text("Pendientes").tag(ReconciliationModuleViewModel.Tab.pending)
                    Text("Historial").tag(ReconciliationModuleViewModel.Tab.history)
                }
                .pickerStyle(.segmented)
                .padding()

                if items.isEmpty {
                    EmptyStateView(
                        title: viewModel.tab == .pending ? "Sin pendientes" : "Sin historial",
                        message: viewModel.tab == .pending
                            ? "No hay elementos pendientes por conciliar."
                            : "Aún no hay conciliaciones registradas.",
                        systemImage: "checkmark.seal"
                    )
                } else {
                    List(items) { item in
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(item.observaciones ?? item.moneda ?? "Conciliación")
                                    .font(.headline)
                                    .lineLimit(1)
                                Spacer()
                                Text(money(item.monto, currencyCode: item.moneda))
                                    .font(.headline)
                                    .monospacedDigit()
                            }
                            HStack {
                                if let fecha = item.fechaReconciliacion {
                                    Text(Formatters.shortDateTime.string(from: fecha))
                                }
                                Spacer()
                                if let convertida = item.montoConvertido {
                                    Text("≈ \(money(convertida, currencyCode: nil))")
                                }
                            }
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                        }
                        .frame(minHeight: 44)
                    }
                    .listStyle(.plain)
                }
            }
        }
    }
}
