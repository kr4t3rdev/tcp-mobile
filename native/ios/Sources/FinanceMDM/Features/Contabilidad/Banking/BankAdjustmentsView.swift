import SwiftUI

// MARK: - Listado

@MainActor
final class BankAdjustmentsViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([BankAdjustment])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var tipoFilter: TipoAjuste?

    func load(using client: APIClient) async {
        state = .loading
        do {
            let response = try await AccountingBankingService(client: client)
                .listAdjustments(tipo: tipoFilter)
            state = .loaded(response.items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los ajustes."
            )
        }
    }
}

/// Listado de ajustes bancarios con filtro por tipo y alta.
struct BankAdjustmentsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = BankAdjustmentsViewModel()
    @State private var showCreate = false

    var body: some View {
        content
            .navigationTitle("Ajustes")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showCreate = true
                    } label: {
                        Label("Nuevo ajuste", systemImage: "plus")
                    }
                }
            }
            .sheet(isPresented: $showCreate) {
                NavigationStack {
                    BankAdjustmentCreateView {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
            .onChange(of: viewModel.tipoFilter) {
                Task { await viewModel.load(using: session.client) }
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando ajustes…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let ajustes):
            VStack(spacing: 0) {
                Picker("Tipo", selection: $viewModel.tipoFilter) {
                    Text("Todos").tag(Optional<TipoAjuste>.none)
                    ForEach(TipoAjuste.allCases) { tipo in
                        Text(tipo.title).tag(Optional(tipo))
                    }
                }
                .pickerStyle(.segmented)
                .padding()

                if ajustes.isEmpty {
                    EmptyStateView(
                        title: "Sin ajustes",
                        message: "Crea el primero con el botón +.",
                        systemImage: "slider.horizontal.3"
                    )
                } else {
                    List(ajustes) { ajuste in
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(ajuste.descripcion ?? ajuste.motivo ?? "Ajuste")
                                    .font(.headline)
                                    .lineLimit(1)
                                Spacer()
                                Text(money(ajuste.monto, currencyCode: ajuste.moneda))
                                    .font(.headline)
                                    .monospacedDigit()
                                    .foregroundStyle(ajuste.tipo == .egreso ? .red : .green)
                            }
                            if let tipo = ajuste.tipo {
                                Text(tipo.title)
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                            }
                        }
                        .frame(minHeight: 44)
                    }
                    .listStyle(.plain)
                }
            }
        }
    }
}

// MARK: - Alta de ajuste

/// Formulario de ajuste bancario (ingreso o egreso manual).
struct BankAdjustmentCreateView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    var onSaved: () -> Void = {}

    @State private var cuenta: BankAccount?
    @State private var tipo: TipoAjuste = .ingreso
    @State private var monto = ""
    @State private var moneda = ""
    @State private var descripcion = ""
    @State private var motivo = ""

    @State private var showAccountPicker = false
    @State private var isSaving = false
    @State private var errorMessage: String?

    var body: some View {
        Form {
            Section {
                Button {
                    showAccountPicker = true
                } label: {
                    LabeledContent("Cuenta", value: cuenta?.displayName ?? "Seleccionar")
                }
                Picker("Tipo", selection: $tipo) {
                    ForEach(TipoAjuste.allCases) { tipo in
                        Text(tipo.title).tag(tipo)
                    }
                }
                .pickerStyle(.segmented)
            }

            Section("Monto") {
                TextField("Monto *", text: $monto)
                    .keyboardType(.decimalPad)
                TextField("Moneda (opcional)", text: $moneda)
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
            }

            Section("Detalle") {
                TextField("Descripción *", text: $descripcion)
                TextField("Motivo *", text: $motivo)
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }
        }
        .navigationTitle("Nuevo ajuste")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancelar") { dismiss() }
                    .disabled(isSaving)
            }
            ToolbarItem(placement: .confirmationAction) {
                Button("Guardar") { save() }
                    .disabled(!canSave || isSaving)
            }
        }
        .sheet(isPresented: $showAccountPicker) {
            BankAccountPickerSheet { cuenta = $0 }
        }
        .interactiveDismissDisabled(isSaving)
    }

    private var canSave: Bool {
        cuenta != nil
            && Double(monto.replacingOccurrences(of: ",", with: ".")) != nil
            && !descripcion.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !motivo.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private func save() {
        guard canSave, !isSaving,
              let cuentaId = cuenta?.id, !cuentaId.isEmpty,
              let monto = Double(monto.replacingOccurrences(of: ",", with: "."))
        else { return }

        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                _ = try await AccountingBankingService(client: session.client)
                    .createAdjustment(BankAdjustmentRequest(
                        cuentaId: cuentaId,
                        tipo: tipo,
                        monto: monto,
                        moneda: moneda.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                            ? nil
                            : moneda.trimmingCharacters(in: .whitespacesAndNewlines),
                        descripcion: descripcion.trimmingCharacters(in: .whitespacesAndNewlines),
                        motivo: motivo.trimmingCharacters(in: .whitespacesAndNewlines)
                    ))
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo crear el ajuste."
            }
            isSaving = false
        }
    }
}
