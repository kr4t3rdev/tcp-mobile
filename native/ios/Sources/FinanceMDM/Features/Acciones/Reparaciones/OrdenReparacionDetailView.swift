import SwiftUI

// MARK: - ViewModel

@MainActor
final class OrdenReparacionDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(OrdenReparacion)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let orden = try await ReparacionesService(client: client).getById(id)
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

/// Detalle de orden de reparación. Sigue el patrón AdminDetailPattern.
struct OrdenReparacionDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = OrdenReparacionDetailViewModel()
    let ordenId: String

    var body: some View {
        content
            .navigationTitle("Orden #\(viewModel.ordenNumero)")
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
                    LabeledContent("Prioridad", value: orden.prioridad.capitalized)
                    if orden.esGarantia {
                        LabeledContent("Garantía", value: "Sí")
                    }
                    if let fecha = orden.fechaRecepcion {
                        LabeledContent("Recepción", value: Formatters.shortDate.string(from: fecha))
                    }
                    if let tecnico = orden.tecnicoNombre {
                        LabeledContent("Técnico", value: tecnico)
                    }
                }

                Section("Equipo") {
                    if let tipo = orden.equipoTipo {
                        LabeledContent("Tipo", value: tipo)
                    }
                    LabeledContent("Marca", value: orden.marca)
                    if let modelo = orden.modelo {
                        LabeledContent("Modelo", value: modelo)
                    }
                    if let serie = orden.numeroSerie {
                        LabeledContent("Serie", value: serie)
                    }
                    if let accesorios = orden.accesorios, !accesorios.isEmpty {
                        LabeledContent("Accesorios", value: accesorios)
                    }
                }

                if let cliente = orden.clienteNombre {
                    Section("Cliente") {
                        LabeledContent("Nombre", value: cliente)
                        if let telefono = orden.clienteTelefono {
                            LabeledContent("Teléfono", value: telefono)
                        }
                    }
                }

                Section("Problema") {
                    Text(orden.problemaReportado)
                        .font(.footnote)
                    if let diagnostico = orden.diagnosticoTecnico, !diagnostico.isEmpty {
                        Text("Diagnóstico: \(diagnostico)")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }

                if let subtotal = orden.subtotal, subtotal > 0 {
                    Section("Costo") {
                        LabeledContent(
                            "Subtotal",
                            value: Formatters.currency.string(from: NSNumber(value: subtotal)) ?? "—"
                        )
                        .fontWeight(.semibold)
                    }
                }
            }
        }
    }
}

extension OrdenReparacionDetailViewModel {
    var ordenNumero: String {
        if case .loaded(let orden) = state {
            return "\(orden.numeroOrden)"
        }
        return ""
    }
}
