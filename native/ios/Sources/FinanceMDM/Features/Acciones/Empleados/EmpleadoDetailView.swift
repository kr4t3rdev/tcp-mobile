import SwiftUI

// MARK: - ViewModel

@MainActor
final class EmpleadoDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Empleado)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(id: String, using client: APIClient) async {
        state = .loading
        do {
            let empleado = try await EmpleadosService(client: client).getById(id)
            state = .loaded(empleado)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el empleado."
            )
        }
    }
}

// MARK: - View

/// Detalle de empleado. Sigue el patrón AdminDetailPattern.
struct EmpleadoDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = EmpleadoDetailViewModel()
    let empleadoId: String

    var body: some View {
        content
            .navigationTitle("Empleado")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(id: empleadoId, using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando empleado…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(id: empleadoId, using: session.client) }
            }
        case .loaded(let empleado):
            List {
                Section("Datos") {
                    LabeledContent("Nombre", value: empleado.nombreCompleto)
                    LabeledContent("Cargo", value: empleado.cargo)
                    if let telefono = empleado.telefono, !telefono.isEmpty {
                        LabeledContent("Teléfono", value: telefono)
                    }
                    LabeledContent(
                        "Tiempo completo",
                        value: empleado.esTiempoCompleto ? "Sí" : "No"
                    )
                    if let fecha = empleado.fechaContratacion {
                        LabeledContent("Contratación", value: Formatters.shortDate.string(from: fecha))
                    }
                }

                Section("Salario") {
                    LabeledContent(
                        "Base",
                        value: Formatters.currency.string(from: NSNumber(value: empleado.salarioBases)) ?? "—"
                    )
                    if let pct = empleado.comisionPct, pct > 0 {
                        LabeledContent("Comisión", value: "\(pct)%")
                    }
                }

                if let dias = empleado.diasVacacionesAnuales {
                    Section("Vacaciones") {
                        LabeledContent("Días anuales", value: "\(dias)")
                        if let accrued = empleado.vacationDaysAccrued {
                            LabeledContent("Acumulados", value: "\(accrued)")
                        }
                        if let used = empleado.vacationDaysUsed {
                            LabeledContent("Usados", value: "\(used)")
                        }
                    }
                }
            }
        }
    }
}
