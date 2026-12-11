import SwiftUI

/// Submenú de Reportes contables.
struct AccountingReportsView: View {
    private let items: [ModuleMenuItem] = ReportKind.allCases.map { kind in
        ModuleMenuItem(
            key: kind.rawValue,
            title: kind.title,
            description: kind.description,
            systemImage: kind.systemImage
        )
    }

    var body: some View {
        ModuleMenuView(title: "Reportes", items: items) { item in
            if let kind = ReportKind(rawValue: item.key) {
                AnyView(ReportDetailView(kind: kind))
            } else {
                AnyView(ModulePlaceholderView(
                    title: item.title,
                    description: item.description,
                    systemImage: item.systemImage
                ))
            }
        }
    }
}

// MARK: - Detalle genérico

@MainActor
final class ReportDetailViewModel: ObservableObject {
    enum State {
        case idle
        case loading
        case loaded(ReportResponse, [Advance])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var fechaInicio: Date?
    @Published var fechaFin: Date?
    @Published var usarFechas = false

    let kind: ReportKind

    init(kind: ReportKind) {
        self.kind = kind
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let service = AccountingReportsService(client: client)
            if kind.usesAdvanceItems {
                let advances: [Advance]
                switch kind {
                case .advancesCustomers: advances = try await service.advancesCustomers()
                case .advancesProviders: advances = try await service.advancesProviders()
                default: advances = []
                }
                state = .loaded(ReportResponse(items: nil, totales: nil, estadisticas: nil, pagination: nil, exportContent: nil), advances)
                return
            }
            let response: ReportResponse
            switch kind {
            case .summary: response = try await service.summary()
            case .movements:
                response = try await service.movements(
                    fechaInicio: usarFechas ? fechaInicio : nil,
                    fechaFin: usarFechas ? fechaFin : nil
                )
            case .transfers: response = try await service.transfers()
            case .overdueInvoices: response = try await service.overdueInvoices()
            case .clientAccountAnalysis: response = try await service.clientAccountAnalysis()
            case .exchange: response = try await service.exchange()
            case .exchangeImpact: response = try await service.exchangeImpact()
            case .advancesSummary: response = try await service.advancesSummary()
            default: response = try await service.summary()
            }
            state = .loaded(response, [])
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el reporte."
            )
        }
    }
}

/// Vista genérica de reporte: totales + filas.
struct ReportDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel: ReportDetailViewModel

    init(kind: ReportKind) {
        _viewModel = StateObject(wrappedValue: ReportDetailViewModel(kind: kind))
    }

    var body: some View {
        content
            .navigationTitle(viewModel.kind.title)
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando reporte…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let response, let advances):
            List {
                if viewModel.kind == .movements {
                    Section("Filtros") {
                        Toggle("Rango de fechas", isOn: $viewModel.usarFechas)
                        if viewModel.usarFechas {
                            DatePicker(
                                "Desde",
                                selection: Binding(
                                    get: { viewModel.fechaInicio ?? Date() },
                                    set: { viewModel.fechaInicio = $0 }
                                ),
                                displayedComponents: .date
                            )
                            DatePicker(
                                "Hasta",
                                selection: Binding(
                                    get: { viewModel.fechaFin ?? Date() },
                                    set: { viewModel.fechaFin = $0 }
                                ),
                                displayedComponents: .date
                            )
                            Button("Aplicar filtros") {
                                Task { await viewModel.load(using: session.client) }
                            }
                            .frame(maxWidth: .infinity, minHeight: 44)
                        }
                    }
                }

                if let totales = response.totales, !totales.entries.isEmpty {
                    Section("Totales") {
                        ForEach(totales.entries, id: \.0) { label, value in
                            LabeledContent(label, value: money(value, currencyCode: nil))
                        }
                    }
                }

                if !advances.isEmpty {
                    Section("Anticipos (\(advances.count))") {
                        ForEach(advances) { advance in
                            AdvanceRow(advance: advance)
                        }
                    }
                } else if let items = response.items {
                    Section("Detalle (\(items.count))") {
                        if items.isEmpty {
                            Text("Sin datos para este reporte.")
                                .foregroundStyle(.secondary)
                        } else {
                            ForEach(items) { row in
                                ReportRowView(row: row)
                            }
                        }
                    }
                }
            }
        }
    }
}

// MARK: - Fila de reporte

/// Muestra los campos visibles de una fila genérica de reporte.
struct ReportRowView: View {
    let row: ReportRow

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            ForEach(Array(row.visibleEntries.prefix(6).enumerated()), id: \.offset) { _, entry in
                HStack(alignment: .top) {
                    Text(entry.0)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: 120, alignment: .leading)
                    Text(entry.1)
                        .font(.footnote)
                        .lineLimit(2)
                    Spacer()
                }
            }
        }
        .frame(minHeight: 44)
        .padding(.vertical, 4)
    }
}
