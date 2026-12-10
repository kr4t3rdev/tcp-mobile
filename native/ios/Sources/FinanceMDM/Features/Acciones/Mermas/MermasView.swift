import SwiftUI

// MARK: - ViewModel

@MainActor
final class MermasViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Merma])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredMermas: [Merma] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            ($0.productoNombre ?? "").lowercased().contains(term)
                || $0.motivo.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await MermasService(client: client).list()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las mermas."
            )
        }
    }
}

// MARK: - View

/// Listado de mermas. Sigue el patrón AdminListPattern.
struct MermasView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = MermasViewModel()

    var body: some View {
        content
            .navigationTitle("Mermas")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por producto o motivo")
            .navigationDestination(for: Merma.self) { merma in
                MermaDetailView(mermaId: merma.mermaId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando mermas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredMermas
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin mermas" : "Sin resultados",
                    message: "No hay mermas registradas.",
                    systemImage: "trash"
                )
            } else {
                List(items) { merma in
                    NavigationLink(value: merma) {
                        MermaRow(merma: merma)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct MermaRow: View {
    let merma: Merma

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(merma.productoNombre ?? "Producto")
                .font(.headline)
                .lineLimit(1)
            if !merma.motivo.isEmpty {
                Text(merma.motivo)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }
            HStack {
                Text("Cant: \(Formatters.decimal.string(from: NSNumber(value: merma.cantidad)) ?? "—")")
                    .font(.footnote)
                    .fontWeight(.semibold)
                    .foregroundStyle(.red)
                if let fecha = merma.createdAt {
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
