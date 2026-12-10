import SwiftUI

// MARK: - ViewModel

@MainActor
final class OfertasViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Oferta])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredOfertas: [Oferta] {
        guard case .loaded(let ofertas) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return ofertas }
        return ofertas.filter {
            $0.numeroOferta.lowercased().contains(term)
                || ($0.clienteNombre ?? "").lowercased().contains(term)
                || $0.estado.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let ofertas = try await OfertasService(client: client).list()
            state = .loaded(ofertas)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las ofertas."
            )
        }
    }
}

// MARK: - View

/// Listado de ofertas. Sigue el patrón AdminListPattern.
struct OfertasView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = OfertasViewModel()

    var body: some View {
        content
            .navigationTitle("Ofertas")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por número, cliente o estado")
            .navigationDestination(for: Oferta.self) { oferta in
                OfertaDetailView(ofertaId: oferta.ofertaId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando ofertas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let ofertas = viewModel.filteredOfertas
            if ofertas.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin ofertas" : "Sin resultados",
                    message: "No hay ofertas para mostrar.",
                    systemImage: "tag"
                )
            } else {
                List(ofertas) { oferta in
                    NavigationLink(value: oferta) {
                        OfertaRow(oferta: oferta)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct OfertaRow: View {
    let oferta: Oferta

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text("Oferta \(oferta.numeroOferta)")
                    .font(.headline)
                    .lineLimit(1)
                Spacer()
                Text(oferta.estado.capitalized)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(oferta.estadoColor.opacity(0.15))
                    .foregroundStyle(oferta.estadoColor)
                    .clipShape(Capsule())
            }
            if let cliente = oferta.clienteNombre, !cliente.isEmpty {
                Text(cliente)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            HStack {
                Text(Formatters.currency.string(from: NSNumber(value: oferta.total)) ?? "—")
                    .font(.footnote)
                    .fontWeight(.semibold)
                if let fecha = oferta.fechaEmision {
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
