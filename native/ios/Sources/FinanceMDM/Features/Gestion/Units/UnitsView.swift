import SwiftUI

// MARK: - ViewModel

@MainActor
final class UnitsViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Unidad])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var isShowingCachedData = false
    @Published private(set) var lastUpdatedAt: Date?
    @Published var searchText = ""
    @Published var deleteError: String?
    private var scope: OfflineCacheScope?
    /// Descarta respuestas obsoletas: si dos cargas se solapan, solo la
    /// más reciente puede modificar el estado visible.
    private var loadGeneration = 0

    var filteredUnits: [Unidad] {
        guard case .loaded(let units) = state else { return [] }

        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return units }

        return units.filter { unit in
            unit.nombre.lowercased().contains(term)
                || (unit.simbolo?.lowercased().contains(term) ?? false)
        }
    }

    func load(
        using client: APIClient,
        userId: String = "",
        tenantId: String? = nil
    ) async {
        loadGeneration += 1
        let generation = loadGeneration
        if let resolved = OfflineCacheScope.current(userId: userId, tenantId: tenantId) {
            scope = resolved
        }
        if case .loaded = state {} else {
            state = .loading
        }

        do {
            let result = try await UnitsService(client: client).listCached(scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las unidades."
            )
        }
    }

    func delete(_ unit: Unidad, using client: APIClient) async {
        do {
            _ = try await UnitsService(client: client).delete(id: unit.unidadId)
            await load(using: client)
        } catch {
            deleteError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo eliminar la unidad."
        }
    }
}

// MARK: - View

/// Listado de unidades de medida con búsqueda, alta, edición y eliminación.
struct UnitsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = UnitsViewModel()
    @State private var showCreate = false
    @State private var unitToEdit: Unidad?
    @State private var unitToDelete: Unidad?

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Unidades")
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre o símbolo")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showCreate = true
                    } label: {
                        Label("Agregar unidad", systemImage: "plus")
                    }
                }
            }
            .sheet(isPresented: $showCreate) {
                NavigationStack {
                    UnitFormView(mode: .create) {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .sheet(item: $unitToEdit) { unit in
                NavigationStack {
                    UnitFormView(mode: .edit(unit)) {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .confirmationDialog(
                "¿Eliminar unidad?",
                isPresented: Binding(
                    get: { unitToDelete != nil },
                    set: { if !$0 { unitToDelete = nil } }
                ),
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) {
                    if let unit = unitToDelete {
                        Task {
                            await viewModel.delete(unit, using: session.client)
                            unitToDelete = nil
                        }
                    }
                }
                Button("Cancelar", role: .cancel) {}
            } message: {
                Text("Esta acción no se puede deshacer.")
            }
            .alert(
                "Error",
                isPresented: Binding(
                    get: { viewModel.deleteError != nil },
                    set: { if !$0 { viewModel.deleteError = nil } }
                )
            ) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(viewModel.deleteError ?? "")
            }
            .task {
                await viewModel.load(
                    using: session.client,
                    userId: session.user?.userId ?? "",
                    tenantId: session.user?.tenantId
                )
            }
            .refreshable {
                await viewModel.load(
                    using: session.client,
                    userId: session.user?.userId ?? "",
                    tenantId: session.user?.tenantId
                )
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando unidades…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let units = viewModel.filteredUnits

            if units.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin unidades" : "Sin resultados",
                    message: viewModel.searchText.isEmpty
                        ? "Agrega tu primera unidad con el botón +."
                        : "Ninguna unidad coincide con la búsqueda.",
                    systemImage: "ruler"
                )
            } else {
                List(units) { unit in
                    UnitRow(unit: unit)
                        .contentShape(Rectangle())
                        .onTapGesture {
                            unitToEdit = unit
                        }
                        .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                            Button {
                                unitToEdit = unit
                            } label: {
                                Label("Editar", systemImage: "pencil")
                            }
                            .tint(.blue)

                            Button(role: .destructive) {
                                unitToDelete = unit
                            } label: {
                                Label("Eliminar", systemImage: "trash")
                            }
                        }
                }
                .listStyle(.plain)
            }
        }
    }
}

struct UnitRow: View {
    let unit: Unidad

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "ruler.fill")
                .foregroundStyle(.tint)
                .frame(width: 28)
                .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 4) {
                Text(unit.nombre)
                    .font(.headline)
                    .lineLimit(1)

                HStack(spacing: 8) {
                    if let simbolo = unit.simbolo, !simbolo.isEmpty {
                        Text(simbolo)
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(.tint)
                    }
                }
            }

            Spacer()

            Image(systemName: "chevron.right")
                .font(.caption.weight(.semibold))
                .foregroundStyle(.tertiary)
                .accessibilityHidden(true)
        }
        .frame(minHeight: 52)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(unit.nombre), \(unit.simbolo ?? "sin símbolo")")
    }
}

// MARK: - Formulario

struct UnitFormView: View {
    enum Mode {
        case create
        case edit(Unidad)

        var title: String {
            switch self {
            case .create: return "Nueva unidad"
            case .edit: return "Editar unidad"
            }
        }

        var unit: Unidad? {
            switch self {
            case .create: return nil
            case .edit(let unit): return unit
            }
        }
    }

    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let mode: Mode
    let onSaved: () -> Void

    @State private var name: String
    @State private var simbolo: String
    @State private var isSaving = false
    @State private var errorMessage: String?

    init(mode: Mode, onSaved: @escaping () -> Void) {
        self.mode = mode
        self.onSaved = onSaved
        _name = State(initialValue: mode.unit?.nombre ?? "")
        _simbolo = State(initialValue: mode.unit?.simbolo ?? "")
    }

    private var isValid: Bool {
        !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    var body: some View {
        Form {
            Section("Datos de la unidad") {
                TextField("Nombre", text: $name)
                    .textInputAutocapitalization(.words)

                TextField("Símbolo", text: $simbolo)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }
        }
        .navigationTitle(mode.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancelar") {
                    dismiss()
                }
            }

            ToolbarItem(placement: .confirmationAction) {
                Button("Guardar") {
                    save()
                }
                .disabled(!isValid || isSaving)
            }
        }
        .overlay {
            if isSaving {
                ProgressView("Guardando…")
                    .padding()
                    .background(.regularMaterial)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
    }

    private func save() {
        let trimmedName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedSimbolo = simbolo.trimmingCharacters(in: .whitespacesAndNewlines)

        let requestSimbolo = trimmedSimbolo.isEmpty ? nil : trimmedSimbolo

        Task {
            isSaving = true
            defer { isSaving = false }

            do {
                let service = UnitsService(client: session.client)

                switch mode {
                case .create:
                    _ = try await service.create(
                        UnidadCreateRequest(
                            nombre: trimmedName,
                            simbolo: requestSimbolo
                        )
                    )
                case .edit(let unit):
                    _ = try await service.update(
                        id: unit.unidadId,
                        UnidadUpdateRequest(
                            nombre: trimmedName,
                            simbolo: requestSimbolo
                        )
                    )
                }

                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo guardar la unidad."
            }
        }
    }
}
