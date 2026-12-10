import SwiftUI

// MARK: - ViewModel

@MainActor
final class TransferenciasViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Transferencia])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredTransferencias: [Transferencia] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            ($0.numeroTransferencia ?? "").lowercased().contains(term)
                || ($0.productoNombre ?? "").lowercased().contains(term)
                || ($0.origenNombre ?? "").lowercased().contains(term)
                || ($0.destinoNombre ?? "").lowercased().contains(term)
                || $0.estado.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await TransferenciasService(client: client).list()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las transferencias."
            )
        }
    }
}

// MARK: - View

/// Listado de transferencias. Sigue el patrón AdminListPattern.
struct TransferenciasView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = TransferenciasViewModel()

    var body: some View {
        content
            .navigationTitle("Transferencias")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por número, producto o ubicación")
            .navigationDestination(for: Transferencia.self) { t in
                TransferenciaDetailView(transferenciaId: t.transferenciaId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando transferencias…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredTransferencias
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin transferencias" : "Sin resultados",
                    message: "No hay transferencias para mostrar.",
                    systemImage: "arrow.left.arrow.right"
                )
            } else {
                List(items) { t in
                    NavigationLink(value: t) {
                        TransferenciaRow(transferencia: t)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct TransferenciaRow: View {
    let transferencia: Transferencia

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(transferencia.productoNombre ?? "Transferencia")
                    .font(.headline)
                    .lineLimit(1)
                Spacer()
                Text(transferencia.estado.capitalized)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(transferencia.estadoColor.opacity(0.15))
                    .foregroundStyle(transferencia.estadoColor)
                    .clipShape(Capsule())
            }
            HStack(spacing: 4) {
                Text(transferencia.origenNombre ?? "—")
                Image(systemName: "arrow.right")
                    .font(.caption)
                Text(transferencia.destinoNombre ?? "—")
            }
            .font(.footnote)
            .foregroundStyle(.secondary)
            .lineLimit(1)
            HStack {
                Text("Cant: \(Formatters.decimal.string(from: NSNumber(value: transferencia.cantidad)) ?? "—")")
                    .font(.footnote)
                    .fontWeight(.semibold)
                if let fecha = transferencia.createdAt {
                    Text("· \(Formatters.shortDate.string(from: fecha))")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .lineLimit(1)
        }
        .frame(minHeight: 44)
    }
}
