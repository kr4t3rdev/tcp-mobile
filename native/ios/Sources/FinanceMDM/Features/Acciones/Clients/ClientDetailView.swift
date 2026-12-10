import SwiftUI

// MARK: - ViewModel

@MainActor
final class ClientDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Cliente)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient, clienteId: String) async {
        state = .loading
        do {
            let cliente = try await ClientsService(client: client).getById(clienteId)
            state = .loaded(cliente)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el cliente."
            )
        }
    }
}

// MARK: - View

/// Detalle de cliente con edición y eliminación.
struct ClientDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ClientDetailViewModel()
    @Environment(\.dismiss) private var dismiss

    let clienteId: String

    @State private var showEdit = false
    @State private var showDeleteConfirm = false
    @State private var isDeleting = false
    @State private var deleteError: String?

    var body: some View {
        content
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
                if case .loaded(let cliente) = viewModel.state {
                    NavigationStack {
                        ClientFormView(mode: .edit(cliente)) {
                            Task { await viewModel.load(using: session.client, clienteId: clienteId) }
                        }
                    }
                }
            }
            .confirmationDialog(
                "¿Eliminar cliente?",
                isPresented: $showDeleteConfirm,
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) { deleteCliente() }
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
                await viewModel.load(using: session.client, clienteId: clienteId)
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando cliente…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, clienteId: clienteId) }
            }
        case .loaded(let cliente):
            List {
                Section("Cliente") {
                    Text(cliente.nombre)
                        .font(.title3)
                        .fontWeight(.bold)
                    if let direccion = cliente.direccion, !direccion.isEmpty {
                        LabeledContent("Dirección", value: direccion)
                    }
                    if let telefono = cliente.telefono, !telefono.isEmpty {
                        LabeledContent("Teléfono", value: telefono)
                    }
                }

                Section("Cuentas y contrato") {
                    LabeledContent("Cuenta CUP", value: cliente.numeroCuentaCUP ?? "—")
                    LabeledContent("Cuenta USD", value: cliente.numeroCuentaUSD ?? "—")
                    LabeledContent("Contrato", value: cliente.numeroContrato ?? "—")
                }

                if cliente.createdAt != nil || cliente.updatedAt != nil {
                    Section("Registro") {
                        if let created = cliente.createdAt {
                            LabeledContent(
                                "Creado",
                                value: Formatters.shortDateTime.string(from: created)
                            )
                        }
                        if let updated = cliente.updatedAt {
                            LabeledContent(
                                "Actualizado",
                                value: Formatters.shortDateTime.string(from: updated)
                            )
                        }
                    }
                }

                Section {
                    Button(role: .destructive) {
                        showDeleteConfirm = true
                    } label: {
                        HStack {
                            if isDeleting { ProgressView() }
                            Text("Eliminar cliente")
                        }
                        .frame(maxWidth: .infinity, minHeight: 44)
                    }
                    .disabled(isDeleting)
                }
            }
        }
    }

    private func deleteCliente() {
        isDeleting = true
        Task { @MainActor in
            do {
                _ = try await ClientsService(client: session.client).delete(id: clienteId)
                dismiss()
            } catch {
                deleteError = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo eliminar el cliente."
            }
            isDeleting = false
        }
    }
}
