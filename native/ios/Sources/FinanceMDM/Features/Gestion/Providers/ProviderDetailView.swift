import SwiftUI

// MARK: - ViewModel

@MainActor
final class ProviderDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Proveedor)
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
        vendorId: String,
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
            let result = try await ProvidersService(client: client).getCached(vendorId, scope: scope)
            guard generation == loadGeneration else { return }
            state = .loaded(result.value)
            isShowingCachedData = result.isFromCache
            lastUpdatedAt = result.fetchedAt
        } catch {
            guard generation == loadGeneration else { return }
            if Task.isCancelled { return }
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el proveedor."
            )
        }
    }
}

// MARK: - View

/// Detalle de proveedor con edición y eliminación.
struct ProviderDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ProviderDetailViewModel()
    @Environment(\.dismiss) private var dismiss

    let vendorId: String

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
                if case .loaded(let proveedor) = viewModel.state {
                    NavigationStack {
                        ProviderFormView(mode: .edit(proveedor)) {
                            Task { await viewModel.load(using: session.client, vendorId: vendorId) }
                        }
                    }
                }
            }
            .confirmationDialog(
                "¿Eliminar proveedor?",
                isPresented: $showDeleteConfirm,
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) { deleteProveedor() }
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
                    vendorId: vendorId,
                    userId: session.user?.userId ?? "",
                    tenantId: session.user?.tenantId
                )
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando proveedor…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, vendorId: vendorId) }
            }
        case .loaded(let proveedor):
            List {
                Section("Proveedor") {
                    Text(proveedor.nombre)
                        .font(.title3)
                        .fontWeight(.bold)
                    if let vendorCode = proveedor.vendorCode, !vendorCode.isEmpty {
                        LabeledContent("Código", value: vendorCode)
                    }
                    if let contacto = proveedor.contacto, !contacto.isEmpty {
                        LabeledContent("Contacto", value: contacto)
                    }
                    if let direccion = proveedor.direccion, !direccion.isEmpty {
                        LabeledContent("Dirección", value: direccion)
                    }
                    if let telefono = proveedor.telefono, !telefono.isEmpty {
                        LabeledContent("Teléfono", value: telefono)
                    }
                }

                Section("Cuentas y contrato") {
                    LabeledContent("Cuenta CUP", value: proveedor.cuentaCUP ?? "—")
                    LabeledContent("Cuenta USD", value: proveedor.cuentaUSD ?? "—")
                    LabeledContent("Contrato", value: proveedor.contrato ?? "—")
                }

                if proveedor.createdAt != nil || proveedor.updatedAt != nil {
                    Section("Registro") {
                        if let created = proveedor.createdAt {
                            LabeledContent("Creado", value: Formatters.shortDateTime.string(from: created))
                        }
                        if let updated = proveedor.updatedAt {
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
                            Text("Eliminar proveedor")
                        }
                        .frame(maxWidth: .infinity, minHeight: 44)
                    }
                    .disabled(isDeleting)
                }
            }
        }
    }

    private func deleteProveedor() {
        isDeleting = true
        Task { @MainActor in
            do {
                _ = try await ProvidersService(client: session.client).delete(id: vendorId)
                dismiss()
            } catch {
                deleteError = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo eliminar el proveedor."
            }
            isDeleting = false
        }
    }
}
