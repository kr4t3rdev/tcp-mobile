import SwiftUI

// MARK: - ViewModel

@MainActor
final class ClientsViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Cliente])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""
    @Published var deleteError: String?

    /// La búsqueda se filtra en cliente (igual que el referencia).
    var filteredClientes: [Cliente] {
        guard case .loaded(let clientes) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return clientes }
        return clientes.filter { cliente in
            cliente.nombre.lowercased().contains(term)
                || (cliente.telefono?.lowercased().contains(term) ?? false)
                || (cliente.numeroContrato?.lowercased().contains(term) ?? false)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let clientes = try await ClientsService(client: client).list()
            state = .loaded(clientes)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los clientes."
            )
        }
    }

    func delete(_ cliente: Cliente, using client: APIClient) async {
        do {
            _ = try await ClientsService(client: client).delete(id: cliente.clienteId)
            await load(using: client)
        } catch {
            deleteError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo eliminar el cliente."
        }
    }
}

// MARK: - View

/// Listado de clientes con búsqueda, alta, edición y eliminación.
struct ClientsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ClientsViewModel()
    @State private var showCreate = false
    @State private var clienteToDelete: Cliente?

    var body: some View {
        content
            .navigationTitle("Clientes")
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre, teléfono o contrato")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showCreate = true
                    } label: {
                        Label("Agregar cliente", systemImage: "plus")
                    }
                }
            }
            .navigationDestination(for: Cliente.self) { cliente in
                ClientDetailView(clienteId: cliente.clienteId)
            }
            .sheet(isPresented: $showCreate) {
                NavigationStack {
                    ClientFormView(mode: .create) {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .confirmationDialog(
                "¿Eliminar cliente?",
                isPresented: Binding(
                    get: { clienteToDelete != nil },
                    set: { if !$0 { clienteToDelete = nil } }
                ),
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) {
                    if let cliente = clienteToDelete {
                        Task { await viewModel.delete(cliente, using: session.client) }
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
                await viewModel.load(using: session.client)
            }
            .refreshable {
                await viewModel.load(using: session.client)
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando clientes…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let clientes = viewModel.filteredClientes
            if clientes.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin clientes" : "Sin resultados",
                    message: viewModel.searchText.isEmpty
                        ? "Agrega tu primer cliente con el botón +."
                        : "Ningún cliente coincide con la búsqueda.",
                    systemImage: "person.2"
                )
            } else {
                List(clientes) { cliente in
                    NavigationLink(value: cliente) {
                        ClientRow(cliente: cliente)
                    }
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        Button(role: .destructive) {
                            clienteToDelete = cliente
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

// MARK: - Row

struct ClientRow: View {
    let cliente: Cliente

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(cliente.nombre)
                .font(.headline)
                .lineLimit(1)
            HStack(spacing: 12) {
                if let telefono = cliente.telefono, !telefono.isEmpty {
                    Label(telefono, systemImage: "phone.fill")
                }
                if let contrato = cliente.numeroContrato, !contrato.isEmpty {
                    Label("Contrato \(contrato)", systemImage: "doc.text.fill")
                }
            }
            .font(.footnote)
            .foregroundStyle(.secondary)
        }
        .frame(minHeight: 44)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(cliente.nombre)
    }
}
