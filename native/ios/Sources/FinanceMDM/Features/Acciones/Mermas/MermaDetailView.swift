import SwiftUI

// MARK: - ViewModel

@MainActor
final class MermaDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Merma)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let merma = try await MermasService(client: client).getById(id)
            state = .loaded(merma)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la merma."
            )
        }
    }
}

// MARK: - View

/// Detalle de merma. Sigue el patrón AdminDetailPattern.
struct MermaDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = MermaDetailViewModel()
    let mermaId: String

    var body: some View {
        content
            .navigationTitle("Merma")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: mermaId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando merma…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: mermaId, using: session.client) }
            }
        case .loaded(let merma):
            List {
                Section("Merma") {
                    LabeledContent(
                        "Cantidad",
                        value: Formatters.decimal.string(from: NSNumber(value: merma.cantidad)) ?? "—"
                    )
                    if !merma.motivo.isEmpty {
                        LabeledContent("Motivo", value: merma.motivo)
                    }
                    if let fecha = merma.createdAt {
                        LabeledContent("Registrada", value: Formatters.shortDateTime.string(from: fecha))
                    }
                }

                Section("Producto") {
                    LabeledContent("Nombre", value: merma.productoNombre ?? "—")
                    if let codigo = merma.productoCodigo {
                        LabeledContent("Código", value: codigo)
                    }
                }
            }
        }
    }
}
