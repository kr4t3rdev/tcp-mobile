import SwiftUI

// MARK: - ViewModel

@MainActor
final class ServicioDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Servicio)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let servicio = try await ServiciosService(client: client).getById(id)
            state = .loaded(servicio)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el servicio."
            )
        }
    }
}

// MARK: - View

/// Detalle de servicio. Sigue el patrón AdminDetailPattern.
struct ServicioDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = ServicioDetailViewModel()
    let servicioId: String

    var body: some View {
        content
            .navigationTitle("Servicio")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: servicioId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando servicio…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: servicioId, using: session.client) }
            }
        case .loaded(let servicio):
            List {
                Section("Servicio") {
                    LabeledContent("Nombre", value: servicio.nombre)
                    if !servicio.descripcion.isEmpty {
                        LabeledContent("Descripción", value: servicio.descripcion)
                    }
                }

                Section("Precio") {
                    LabeledContent(
                        "Precio",
                        value: Formatters.currency.string(from: NSNumber(value: servicio.precio)) ?? "—"
                    )
                    .fontWeight(.semibold)
                    LabeledContent("Moneda", value: servicio.moneda)
                }
            }
        }
    }
}
