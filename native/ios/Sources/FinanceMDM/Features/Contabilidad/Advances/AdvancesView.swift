import SwiftUI

// MARK: - ViewModel

@MainActor
final class AdvancesViewModel: ObservableObject {
    enum Scope {
        case all
        case available
    }

    enum State: Equatable {
        case idle
        case loading
        case loaded([Advance])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""
    @Published var scope: Scope = .all

    /// Búsqueda en cliente por tipo o estado (igual que el referencia).
    var filteredAdvances: [Advance] {
        guard case .loaded(let advances) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return advances }
        return advances.filter { advance in
            (advance.tipo?.rawValue.lowercased().contains(term) ?? false)
                || (advance.estado?.rawValue.lowercased().contains(term) ?? false)
        }
    }

    var totalDisponible: Double {
        filteredAdvances.reduce(0) { $0 + ($1.saldoDisponible ?? 0) }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let service = AccountingAdvancesService(client: client)
            let advances: [Advance]
            switch scope {
            case .all: advances = try await service.list()
            case .available: advances = try await service.listAvailable()
            }
            state = .loaded(advances)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los anticipos."
            )
        }
    }
}

// MARK: - View

/// Listado de anticipos con búsqueda, métricas y alta.
struct AdvancesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = AdvancesViewModel()
    @State private var showCreate = false

    var body: some View {
        content
            .navigationTitle("Anticipos")
            .searchable(text: $viewModel.searchText, prompt: "Buscar por tipo o estado")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showCreate = true
                    } label: {
                        Label("Nuevo anticipo", systemImage: "plus")
                    }
                }
            }
            .navigationDestination(for: Advance.self) { advance in
                if !advance.id.isEmpty {
                    AdvanceDetailView(anticipoId: advance.id)
                }
            }
            .sheet(isPresented: $showCreate) {
                NavigationStack {
                    AdvanceFormView(mode: .create) {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
            .onChange(of: viewModel.scope) {
                Task { await viewModel.load(using: session.client) }
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando anticipos…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let advances = viewModel.filteredAdvances
            VStack(spacing: 0) {
                Picker("Alcance", selection: $viewModel.scope) {
                    Text("Todos").tag(AdvancesViewModel.Scope.all)
                    Text("Disponibles").tag(AdvancesViewModel.Scope.available)
                }
                .pickerStyle(.segmented)
                .padding()

                HStack(spacing: 16) {
                    metricCard(label: "Total", value: "\(advances.count)")
                    metricCard(
                        label: "Disponible",
                        value: money(viewModel.totalDisponible, currencyCode: nil)
                    )
                }
                .padding(.horizontal)
                .padding(.bottom, 8)

                if advances.isEmpty {
                    EmptyStateView(
                        title: "Sin anticipos",
                        message: "Crea el primero con el botón +.",
                        systemImage: "calendar.badge.clock"
                    )
                } else {
                    List(advances) { advance in
                        NavigationLink(value: advance) {
                            AdvanceRow(advance: advance)
                        }
                    }
                    .listStyle(.plain)
                }
            }
        }
    }

    private func metricCard(label: String, value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label)
                .font(.footnote)
                .foregroundStyle(.secondary)
            Text(value)
                .font(.title2)
                .fontWeight(.bold)
                .monospacedDigit()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding()
        .background(Color(.secondarySystemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}

// MARK: - Row

struct AdvanceRow: View {
    let advance: Advance

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(advance.tipo?.title ?? "Anticipo")
                    .font(.headline)
                Spacer()
                if let estado = advance.estado {
                    Text(estado.title)
                        .font(.caption)
                        .fontWeight(.semibold)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(estadoColor.opacity(0.15))
                        .foregroundStyle(estadoColor)
                        .clipShape(Capsule())
                }
            }
            HStack {
                Text("Monto: \(money(advance.montoOriginal, currencyCode: advance.moneda))")
                Spacer()
                Text("Disponible: \(money(advance.saldoDisponible, currencyCode: advance.moneda))")
            }
            .font(.footnote)
            .foregroundStyle(.secondary)
            .monospacedDigit()
        }
        .frame(minHeight: 44)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Anticipo \(advance.tipo?.title ?? "") \(advance.estado?.title ?? "")")
    }

    private var estadoColor: Color {
        switch advance.estado {
        case .ejecutado: return .green
        case .reservado: return .orange
        case .anulado: return .red
        case nil: return .gray
        }
    }
}

// MARK: - Pickers de cliente/proveedor

/// Selector de cliente en hoja modal.
struct ClientPickerSheet: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.dismiss) private var dismiss

    var onSelect: (Cliente) -> Void

    @State private var clients: [Cliente] = []
    @State private var searchText = ""
    @State private var isLoading = true
    @State private var errorMessage: String?

    private var filtered: [Cliente] {
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return clients }
        return clients.filter { $0.nombre.lowercased().contains(term) }
    }

    var body: some View {
        NavigationStack {
            Group {
                if isLoading {
                    LoadingView(message: "Cargando clientes…")
                } else if let errorMessage {
                    ErrorStateView(message: errorMessage) { Task { await load() } }
                } else if clients.isEmpty {
                    EmptyStateView(title: "Sin clientes", message: "No hay clientes registrados.", systemImage: "person")
                } else {
                    List(filtered) { client in
                        Button {
                            onSelect(client)
                            dismiss()
                        } label: {
                            Text(client.nombre)
                                .font(.headline)
                                .lineLimit(1)
                        }
                        .frame(minHeight: 44)
                    }
                    .listStyle(.plain)
                    .searchable(text: $searchText, prompt: "Buscar cliente")
                }
            }
            .navigationTitle("Seleccionar cliente")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
            }
            .task { await load() }
        }
    }

    private func load() async {
        isLoading = true
        errorMessage = nil
        do {
            clients = try await ClientsService(client: session.client).list()
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription
                ?? "No se pudieron cargar los clientes."
        }
        isLoading = false
    }
}

/// Selector de proveedor en hoja modal.
struct ProviderPickerSheet: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.dismiss) private var dismiss

    var onSelect: (Proveedor) -> Void

    @State private var providers: [Proveedor] = []
    @State private var searchText = ""
    @State private var isLoading = true
    @State private var errorMessage: String?

    private var filtered: [Proveedor] {
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return providers }
        return providers.filter { $0.nombre.lowercased().contains(term) }
    }

    var body: some View {
        NavigationStack {
            Group {
                if isLoading {
                    LoadingView(message: "Cargando proveedores…")
                } else if let errorMessage {
                    ErrorStateView(message: errorMessage) { Task { await load() } }
                } else if providers.isEmpty {
                    EmptyStateView(title: "Sin proveedores", message: "No hay proveedores registrados.", systemImage: "truck.box")
                } else {
                    List(filtered) { provider in
                        Button {
                            onSelect(provider)
                            dismiss()
                        } label: {
                            Text(provider.nombre)
                                .font(.headline)
                                .lineLimit(1)
                        }
                        .frame(minHeight: 44)
                    }
                    .listStyle(.plain)
                    .searchable(text: $searchText, prompt: "Buscar proveedor")
                }
            }
            .navigationTitle("Seleccionar proveedor")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
            }
            .task { await load() }
        }
    }

    private func load() async {
        isLoading = true
        errorMessage = nil
        do {
            providers = try await ProvidersService(client: session.client).list()
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription
                ?? "No se pudieron cargar los proveedores."
        }
        isLoading = false
    }
}
