import SwiftUI

// MARK: - ViewModel

@MainActor
final class AdvanceDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(Advance)
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var workflowError: String?

    func load(using client: APIClient, anticipoId: String) async {
        state = .loading
        do {
            let advance = try await AccountingAdvancesService(client: client).getById(anticipoId)
            state = .loaded(advance)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el anticipo."
            )
        }
    }

    func delete(using client: APIClient, anticipoId: String) async -> Bool {
        do {
            try await AccountingAdvancesService(client: client).delete(id: anticipoId)
            return true
        } catch {
            workflowError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo eliminar el anticipo."
            return false
        }
    }
}

// MARK: - View

/// Detalle de anticipo con ejecutar, revertir, editar y eliminar.
struct AdvanceDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = AdvanceDetailViewModel()
    @Environment(\.dismiss) private var dismiss

    let anticipoId: String

    @State private var showEdit = false
    @State private var showExecute = false
    @State private var showRevert = false
    @State private var showDeleteConfirm = false
    @State private var isDeleting = false
    @State private var workflowMessage: String?

    var body: some View {
        content
            .navigationTitle("Anticipo")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if case .loaded = viewModel.state {
                    ToolbarItem(placement: .primaryAction) {
                        Button("Editar") { showEdit = true }
                    }
                }
            }
            .sheet(isPresented: $showEdit) {
                if case .loaded(let advance) = viewModel.state {
                    NavigationStack {
                        AdvanceFormView(mode: .edit(advance)) {
                            Task { await viewModel.load(using: session.client, anticipoId: anticipoId) }
                        }
                    }
                }
            }
            .sheet(isPresented: $showExecute) {
                AdvanceExecuteSheet(anticipoId: anticipoId) {
                    Task { await viewModel.load(using: session.client, anticipoId: anticipoId) }
                }
            }
            .sheet(isPresented: $showRevert) {
                AdvanceRevertSheet(anticipoId: anticipoId) {
                    Task { await viewModel.load(using: session.client, anticipoId: anticipoId) }
                }
            }
            .confirmationDialog(
                "¿Eliminar anticipo?",
                isPresented: $showDeleteConfirm,
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) { deleteAdvance() }
                Button("Cancelar", role: .cancel) {}
            } message: {
                Text("Esta acción no se puede deshacer.")
            }
            .alert("Aviso", isPresented: Binding(
                get: { viewModel.workflowError != nil || workflowMessage != nil },
                set: {
                    if !$0 {
                        viewModel.workflowError = nil
                        workflowMessage = nil
                    }
                }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(viewModel.workflowError ?? workflowMessage ?? "")
            }
            .task {
                await viewModel.load(using: session.client, anticipoId: anticipoId)
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando anticipo…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, anticipoId: anticipoId) }
            }
        case .loaded(let advance):
            List {
                Section("Anticipo") {
                    HStack {
                        Text(advance.tipo?.title ?? "—")
                            .font(.title3)
                            .fontWeight(.bold)
                        Spacer()
                        if let estado = advance.estado {
                            Text(estado.title)
                                .font(.caption)
                                .fontWeight(.semibold)
                        }
                    }
                    LabeledContent("Monto original", value: money(advance.montoOriginal, currencyCode: advance.moneda))
                    LabeledContent("Saldo disponible", value: money(advance.saldoDisponible, currencyCode: advance.moneda))
                    LabeledContent("Moneda", value: advance.moneda ?? "—")
                    if let vigencia = advance.vigenciaHasta, !vigencia.isEmpty {
                        LabeledContent("Vigencia hasta", value: vigencia)
                    }
                }

                Section("Acciones") {
                    Button("Ejecutar anticipo") { showExecute = true }
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .disabled(advance.estado != .reservado)
                    Button("Revertir ejecución") { showRevert = true }
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .disabled(advance.estado != .ejecutado)
                }

                Section {
                    Button(role: .destructive) {
                        showDeleteConfirm = true
                    } label: {
                        HStack {
                            if isDeleting { ProgressView() }
                            Text("Eliminar anticipo")
                        }
                        .frame(maxWidth: .infinity, minHeight: 44)
                    }
                    .disabled(isDeleting)
                }
            }
        }
    }

    private func deleteAdvance() {
        isDeleting = true
        Task { @MainActor in
            let ok = await viewModel.delete(using: session.client, anticipoId: anticipoId)
            isDeleting = false
            if ok { dismiss() }
        }
    }
}

// MARK: - Ejecutar

/// Aplica el anticipo a un documento destino.
struct AdvanceExecuteSheet: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let anticipoId: String
    var onExecuted: () -> Void = {}

    @State private var contexto = ""
    @State private var documentoDestinoId = ""
    @State private var montoObjetivo = ""
    @State private var monedaObjetivo = ""
    @State private var tasaAplicada = ""
    @State private var observaciones = ""

    @State private var isSaving = false
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Contexto *", text: $contexto)
                    TextField("Documento destino *", text: $documentoDestinoId)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                }

                Section("Monto") {
                    TextField("Monto objetivo *", text: $montoObjetivo)
                        .keyboardType(.decimalPad)
                    TextField("Moneda objetivo *", text: $monedaObjetivo)
                        .textInputAutocapitalization(.characters)
                        .autocorrectionDisabled()
                    TextField("Tasa aplicada (opcional)", text: $tasaAplicada)
                        .keyboardType(.decimalPad)
                }

                Section {
                    TextField("Observaciones", text: $observaciones)
                }

                if let errorMessage {
                    Section {
                        Text(errorMessage)
                            .foregroundStyle(.red)
                            .font(.footnote)
                    }
                }
            }
            .navigationTitle("Ejecutar anticipo")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                        .disabled(isSaving)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Ejecutar") { execute() }
                        .disabled(!canSave || isSaving)
                }
            }
            .interactiveDismissDisabled(isSaving)
        }
    }

    private var canSave: Bool {
        !contexto.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !documentoDestinoId.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && Double(montoObjetivo.replacingOccurrences(of: ",", with: ".")) != nil
            && !monedaObjetivo.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private func execute() {
        guard canSave, !isSaving,
              let monto = Double(montoObjetivo.replacingOccurrences(of: ",", with: "."))
        else { return }

        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                _ = try await AccountingAdvancesService(client: session.client).execute(
                    id: anticipoId,
                    AdvanceExecuteRequest(
                        contexto: contexto.trimmingCharacters(in: .whitespacesAndNewlines),
                        documentoDestinoId: documentoDestinoId.trimmingCharacters(in: .whitespacesAndNewlines),
                        montoObjetivo: monto,
                        monedaObjetivo: monedaObjetivo.trimmingCharacters(in: .whitespacesAndNewlines),
                        tasaAplicada: Double(tasaAplicada.replacingOccurrences(of: ",", with: ".")),
                        idempotencyKey: UUID().uuidString,
                        observaciones: observaciones.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                            ? nil
                            : observaciones.trimmingCharacters(in: .whitespacesAndNewlines)
                    )
                )
                onExecuted()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo ejecutar el anticipo."
            }
            isSaving = false
        }
    }
}

// MARK: - Revertir

/// Revierte una ejecución del anticipo.
struct AdvanceRevertSheet: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let anticipoId: String
    var onReverted: () -> Void = {}

    @State private var documentoDestinoId = ""
    @State private var montoReverso = ""
    @State private var observaciones = ""

    @State private var isSaving = false
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Documento destino *", text: $documentoDestinoId)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    TextField("Monto a revertir *", text: $montoReverso)
                        .keyboardType(.decimalPad)
                    TextField("Observaciones", text: $observaciones)
                }

                if let errorMessage {
                    Section {
                        Text(errorMessage)
                            .foregroundStyle(.red)
                            .font(.footnote)
                    }
                }
            }
            .navigationTitle("Revertir ejecución")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                        .disabled(isSaving)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Revertir") { revert() }
                        .disabled(!canSave || isSaving)
                }
            }
            .interactiveDismissDisabled(isSaving)
        }
    }

    private var canSave: Bool {
        !documentoDestinoId.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && Double(montoReverso.replacingOccurrences(of: ",", with: ".")) != nil
    }

    private func revert() {
        guard canSave, !isSaving,
              let monto = Double(montoReverso.replacingOccurrences(of: ",", with: "."))
        else { return }

        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                _ = try await AccountingAdvancesService(client: session.client).revert(
                    id: anticipoId,
                    AdvanceRevertRequest(
                        documentoDestinoId: documentoDestinoId.trimmingCharacters(in: .whitespacesAndNewlines),
                        montoReverso: monto,
                        observaciones: observaciones.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                            ? nil
                            : observaciones.trimmingCharacters(in: .whitespacesAndNewlines)
                    )
                )
                onReverted()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo revertir la ejecución."
            }
            isSaving = false
        }
    }
}
