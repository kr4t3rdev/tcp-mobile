import SwiftUI

// MARK: - ViewModel

@MainActor
final class WarehouseDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Almacen)
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var isShowingCachedData = false
    @Published private(set) var lastUpdatedAt: Date?
    private var scope: OfflineCacheScope?
    /// Descarta respuestas obsoletas si la pantalla se recarga mientras la
    /// petición anterior sigue en curso.
    private var loadGeneration = 0

    func load(
        using client: APIClient,
        almacenId: String,
        userId: String = "",
        tenantId: String? = nil
    ) async {
        loadGeneration += 1
        let generation = loadGeneration
        if let resolved = OfflineCacheScope.current(userId: userId, tenantId: tenantId) {
            scope = resolved
        }
        state = .loading
        do {
            let result = try await WarehousesService(client: client).getCached(almacenId, scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el almacén."
            )
        }
    }
}

// MARK: - View

/// Detalle de almacén con edición y eliminación.
struct WarehouseDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = WarehouseDetailViewModel()
    @Environment(\.dismiss) private var dismiss

    let almacenId: String

    @State private var showEdit = false
    @State private var showDeleteConfirm = false
    @State private var isDeleting = false
    @State private var deleteError: String?

    var body: some View {
        content
            .safeAreaInset(edge: .top, spacing: 0) {
                if viewModel.isShowingCachedData {
                    OfflineDataNotice(lastUpdatedAt: viewModel.lastUpdatedAt)
                }
            }
            .navigationTitle("Detalle")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if case .loaded = viewModel.state {
                    ToolbarItem(placement: .primaryAction) {
                        Button("Editar") { showEdit = true }
                    }
                }
            }
            .sheet(isPresented: $showEdit) {
                if case .loaded(let almacen) = viewModel.state {
                    NavigationStack {
                        WarehouseFormView(mode: .edit(almacen)) {
                            Task { await viewModel.load(using: session.client, almacenId: almacenId) }
                        }
                    }
                }
            }
            .confirmationDialog(
                "¿Eliminar almacén?",
                isPresented: $showDeleteConfirm,
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) { deleteAlmacen() }
                Button("Cancelar", role: .cancel) {}
            } message: {
                Text("Esta acción no se puede deshacer.")
            }
            .alert("Error", isPresented: Binding(
                get: { deleteError != nil },
                set: { if !$0 { deleteError = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(deleteError ?? "")
            }
            .task {
                await viewModel.load(
                    using: session.client,
                    almacenId: almacenId,
                    userId: session.user?.userId ?? "",
                    tenantId: session.user?.tenantId
                )
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando almacén…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, almacenId: almacenId) }
            }
        case .loaded(let almacen):
            List {
                Section("Almacén") {
                    Text(almacen.nombre)
                        .font(.title3)
                        .fontWeight(.bold)
                }

                if almacen.createdAt != nil || almacen.updatedAt != nil {
                    Section("Registro") {
                        if let created = almacen.createdAt {
                            LabeledContent("Creado", value: Formatters.shortDateTime.string(from: created))
                        }
                        if let updated = almacen.updatedAt {
                            LabeledContent("Actualizado", value: Formatters.shortDateTime.string(from: updated))
                        }
                    }
                }

                Section {
                    Button(role: .destructive) {
                        showDeleteConfirm = true
                    } label: {
                        HStack {
                            if isDeleting { ProgressView() }
                            Text("Eliminar almacén")
                        }
                        .frame(maxWidth: .infinity, minHeight: 44)
                    }
                    .disabled(isDeleting)
                }
            }
        }
    }

    private func deleteAlmacen() {
        isDeleting = true
        Task { @MainActor in
            do {
                _ = try await WarehousesService(client: session.client).delete(id: almacenId)
                dismiss()
            } catch {
                deleteError = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo eliminar el almacén."
            }
            isDeleting = false
        }
    }
}

// MARK: - Formulario

/// Alta y edición de almacén (solo nombre, como el contrato).
struct WarehouseFormView: View {
    enum Mode {
        case create
        case edit(Almacen)
    }

    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let mode: Mode
    var onSaved: () -> Void = {}

    @State private var nombre = ""
    @State private var isSaving = false
    @State private var errorMessage: String?

    private var title: String {
        if case .edit = mode { return "Editar almacén" }
        return "Nuevo almacén"
    }

    var body: some View {
        Form {
            Section {
                TextField("Nombre *", text: $nombre)
                    .textInputAutocapitalization(.words)
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }
        }
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancelar") { dismiss() }
                    .disabled(isSaving)
            }
            ToolbarItem(placement: .confirmationAction) {
                Button("Guardar") { save() }
                    .disabled(!canSave || isSaving)
            }
        }
        .onAppear {
            if case .edit(let almacen) = mode {
                nombre = almacen.nombre
            }
        }
        .interactiveDismissDisabled(isSaving)
    }

    private var canSave: Bool {
        !nombre.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private func save() {
        guard canSave, !isSaving else { return }
        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                let service = WarehousesService(client: session.client)
                let trimmed = nombre.trimmingCharacters(in: .whitespacesAndNewlines)
                switch mode {
                case .create:
                    _ = try await service.create(AlmacenCreateRequest(nombre: trimmed))
                case .edit(let almacen):
                    _ = try await service.update(id: almacen.almacenId, AlmacenUpdateRequest(nombre: trimmed))
                }
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo guardar el almacén."
            }
            isSaving = false
        }
    }
}
