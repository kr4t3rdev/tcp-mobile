import SwiftUI

// MARK: - ViewModel

@MainActor
final class GastoDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Gasto)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let gasto = try await GastosService(client: client).getById(id)
            state = .loaded(gasto)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el gasto."
            )
        }
    }
}

// MARK: - View

/// Detalle de gasto. Sigue el patrón AdminDetailPattern.
struct GastoDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = GastoDetailViewModel()
    let gastoId: String

    var body: some View {
        content
            .navigationTitle("Gasto")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: gastoId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando gasto…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: gastoId, using: session.client) }
            }
        case .loaded(let gasto):
            List {
                Section("Gasto") {
                    HStack {
                        Text("Estado")
                        Spacer()
                        Text(gasto.estado.capitalized)
                            .fontWeight(.semibold)
                            .foregroundStyle(gasto.estadoColor)
                    }
                    LabeledContent(
                        "Monto",
                        value: Formatters.currency.string(from: NSNumber(value: gasto.monto)) ?? "—"
                    )
                    .fontWeight(.semibold)
                    if let fecha = gasto.fecha {
                        LabeledContent("Fecha", value: Formatters.shortDate.string(from: fecha))
                    }
                    if let periodo = gasto.periodo {
                        LabeledContent("Período", value: periodo)
                    }
                }

                Section("Concepto") {
                    LabeledContent("Nombre", value: gasto.conceptoNombre ?? "—")
                }

                if let descripcion = gasto.descripcion, !descripcion.isEmpty {
                    Section("Descripción") {
                        Text(descripcion)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }

                if let comprobante = gasto.comprobante, !comprobante.isEmpty {
                    Section("Comprobante") {
                        LabeledContent("Número", value: comprobante)
                    }
                }
            }
        }
    }
}
