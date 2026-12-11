import SwiftUI

// MARK: - ViewModel

@MainActor
final class OrdenProduccionDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(OrdenProduccion)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let orden = try await ProduccionService(client: client).getById(id)
            state = .loaded(orden)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la orden."
            )
        }
    }
}

// MARK: - View

/// Detalle de orden de producción. Sigue el patrón AdminDetailPattern.
struct OrdenProduccionDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = OrdenProduccionDetailViewModel()
    let ordenId: String

    var body: some View {
        content
            .navigationTitle("Orden")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: ordenId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando orden…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: ordenId, using: session.client) }
            }
        case .loaded(let orden):
            List {
                Section("Orden") {
                    HStack {
                        Text("Estado")
                        Spacer()
                        Text(orden.estado.replacingOccurrences(of: "_", with: " ").capitalized)
                            .fontWeight(.semibold)
                            .foregroundStyle(orden.estadoColor)
                    }
                    LabeledContent("Cantidad", value: "\(orden.cantidad)")
                    if let fecha = orden.fechaProduccion {
                        LabeledContent("Fecha", value: Formatters.shortDate.string(from: fecha))
                    }
                    if let costo = orden.costoMateriales {
                        LabeledContent(
                            "Costo materiales",
                            value: Formatters.currency.string(from: NSNumber(value: costo)) ?? "—"
                        )
                    }
                }

                Section("Receta") {
                    LabeledContent("Nombre", value: orden.recetaNombre ?? "—")
                    LabeledContent("Producto", value: orden.productoNombre ?? "—")
                }

                if let ingredientes = orden.ingredientes, !ingredientes.isEmpty {
                    Section("Ingredientes (\(ingredientes.count))") {
                        ForEach(Array(ingredientes.enumerated()), id: \.offset) { _, ing in
                            HStack {
                                Text(ing.productoNombre ?? "Ingrediente")
                                    .font(.subheadline)
                                Spacer()
                                Text(Formatters.decimal.string(from: NSNumber(value: ing.cantidad)) ?? "—")
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                }

                if let observaciones = orden.observaciones, !observaciones.isEmpty {
                    Section("Observaciones") {
                        Text(observaciones)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
            }
        }
    }
}
