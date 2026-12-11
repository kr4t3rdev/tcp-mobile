import SwiftUI

/// Submenú de Cuentas por cobrar y pagar.
struct ReceivablesPayablesView: View {
    private let items: [ModuleMenuItem] = [
        ModuleMenuItem(
            key: "cxc",
            title: "Cuentas por cobrar",
            description: "Métricas y cuentas pendientes de cobro",
            systemImage: "arrow.down.circle.fill"
        ),
        ModuleMenuItem(
            key: "cxp",
            title: "Cuentas por pagar",
            description: "Cuentas pendientes de pago",
            systemImage: "arrow.up.circle.fill"
        ),
    ]

    var body: some View {
        ModuleMenuView(title: "Cuentas por cobrar y pagar", items: items) { item in
            switch item.key {
            case "cxc":
                AnyView(ReceivablesView())
            case "cxp":
                AnyView(PayablesView())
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

// MARK: - Cuentas por cobrar

@MainActor
final class ReceivablesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(ReceivableMetrics, [AccountReceivable])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let service = AccountingReceivablesPayablesService(client: client)
            async let metrics = service.receivableMetrics()
            async let list = service.listReceivables()
            let (m, l) = try await (metrics, list)
            state = .loaded(m, l.items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las cuentas por cobrar."
            )
        }
    }
}

/// Cuentas por cobrar: métricas y listado.
struct ReceivablesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ReceivablesViewModel()

    var body: some View {
        content
            .navigationTitle("Cuentas por cobrar")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando cuentas por cobrar…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let metrics, let items):
            List {
                Section("Métricas") {
                    LabeledContent("Total", value: money(metrics.total, currencyCode: nil))
                    LabeledContent("Pendiente", value: money(metrics.pendiente, currencyCode: nil))
                    LabeledContent("Pagado", value: money(metrics.pagado, currencyCode: nil))
                    LabeledContent("Vencido", value: money(metrics.vencido, currencyCode: nil))
                }

                Section("Cuentas (\(items.count))") {
                    if items.isEmpty {
                        Text("Sin cuentas por cobrar.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(items, id: \.identifier) { item in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(item.estado ?? "—")
                                        .font(.headline)
                                    Spacer()
                                    Text(money(item.montoDeuda, currencyCode: nil))
                                        .font(.headline)
                                        .monospacedDigit()
                                }
                                HStack {
                                    if let vencimiento = item.fechaVencimiento, !vencimiento.isEmpty {
                                        Text("Vence: \(vencimiento)")
                                    }
                                    Spacer()
                                    if let pagado = item.montoPagado, pagado > 0 {
                                        Text("Pagado: \(money(pagado, currencyCode: nil))")
                                    }
                                }
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }
            }
        }
    }
}

// MARK: - Cuentas por pagar

@MainActor
final class PayablesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(ReportStatistics?, [AccountPayable])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let response = try await AccountingReceivablesPayablesService(client: client).listPayables()
            state = .loaded(response.metricas, response.items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las cuentas por pagar."
            )
        }
    }
}

/// Cuentas por pagar: métricas y listado.
struct PayablesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = PayablesViewModel()

    var body: some View {
        content
            .navigationTitle("Cuentas por pagar")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando cuentas por pagar…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let metricas, let items):
            List {
                if let metricas {
                    Section("Métricas") {
                        if let registros = metricas.totalRegistros {
                            LabeledContent("Registros", value: "\(Int(registros))")
                        }
                        LabeledContent("Monto total", value: money(metricas.montoTotal, currencyCode: nil))
                    }
                }

                Section("Cuentas (\(items.count))") {
                    if items.isEmpty {
                        Text("Sin cuentas por pagar.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(items) { item in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(item.numeroFactura ?? item.estado ?? "—")
                                        .font(.headline)
                                        .lineLimit(1)
                                    Spacer()
                                    Text(money(item.saldoPendiente ?? item.montoDeuda, currencyCode: item.moneda))
                                        .font(.headline)
                                        .monospacedDigit()
                                }
                                HStack {
                                    if let vencimiento = item.fechaVencimiento, !vencimiento.isEmpty {
                                        Text("Vence: \(vencimiento)")
                                    }
                                    Spacer()
                                    if let estado = item.estado, !estado.isEmpty {
                                        Text(estado)
                                    }
                                }
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }
            }
        }
    }
}
