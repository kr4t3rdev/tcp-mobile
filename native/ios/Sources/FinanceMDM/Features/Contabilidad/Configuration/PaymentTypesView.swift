import SwiftUI

// MARK: - Listado

@MainActor
final class PaymentTypesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([PaymentType])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await AccountingConfigurationService(client: client).listPaymentTypes()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los tipos de pago."
            )
        }
    }
}

/// Listado de tipos de pago con edición y eliminación.
/// Sin alta: el contrato no tiene `POST /accounting/payment-types`.
struct PaymentTypesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = PaymentTypesViewModel()

    var body: some View {
        content
            .navigationTitle("Tipos de pago")
            .navigationBarTitleDisplayMode(.inline)
            .navigationDestination(for: PaymentType.self) { type in
                if !type.id.isEmpty {
                    PaymentTypeDetailView(tipoId: type.id)
                }
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando tipos de pago…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let types):
            if types.isEmpty {
                EmptyStateView(title: "Sin tipos de pago", message: "No hay tipos de pago configurados.", systemImage: "creditcard")
            } else {
                List(types) { type in
                    NavigationLink(value: type) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(type.nombre ?? "Tipo de pago")
                                .font(.headline)
                            if let descripcion = type.descripcion, !descripcion.isEmpty {
                                Text(descripcion)
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(1)
                            }
                        }
                        .frame(minHeight: 44)
                        .opacity(type.isActive == false ? 0.5 : 1)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Detalle + edición + eliminar

@MainActor
final class PaymentTypeDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(PaymentType)
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient, tipoId: String) async {
        state = .loading
        do {
            let type = try await AccountingConfigurationService(client: client).getPaymentType(tipoId)
            state = .loaded(type)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el tipo de pago."
            )
        }
    }
}

struct PaymentTypeDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = PaymentTypeDetailViewModel()
    @Environment(\.dismiss) private var dismiss

    let tipoId: String

    @State private var showEdit = false
    @State private var showDeleteConfirm = false
    @State private var isDeleting = false
    @State private var deleteError: String?

    var body: some View {
        content
            .navigationTitle("Tipo de pago")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if case .loaded = viewModel.state {
                    ToolbarItem(placement: .primaryAction) {
                        Button("Editar") { showEdit = true }
                    }
                }
            }
            .sheet(isPresented: $showEdit) {
                if case .loaded(let type) = viewModel.state {
                    NavigationStack {
                        PaymentTypeFormView(type: type) {
                            Task { await viewModel.load(using: session.client, tipoId: tipoId) }
                        }
                    }
                }
            }
            .confirmationDialog(
                "¿Eliminar tipo de pago?",
                isPresented: $showDeleteConfirm,
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) { deleteType() }
                Button("Cancelar", role: .cancel) {}
            } message: {
                Text("Esta acción no se puede deshacer.")
            }
            .alert("Error", isPresented: Binding(
                get: { deleteError != nil },
                set: { if !$0 { deleteError = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(deleteError ?? "")
            }
            .task {
                await viewModel.load(using: session.client, tipoId: tipoId)
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando tipo de pago…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, tipoId: tipoId) }
            }
        case .loaded(let type):
            List {
                Section("Tipo de pago") {
                    Text(type.nombre ?? "—")
                        .font(.title3)
                        .fontWeight(.bold)
                    if let descripcion = type.descripcion, !descripcion.isEmpty {
                        LabeledContent("Descripción", value: descripcion)
                    }
                    LabeledContent("Requiere cuenta", value: (type.requiereCuenta ?? false) ? "Sí" : "No")
                    LabeledContent("Activo", value: (type.isActive ?? true) ? "Sí" : "No")
                }

                Section {
                    Button(role: .destructive) {
                        showDeleteConfirm = true
                    } label: {
                        HStack {
                            if isDeleting { ProgressView() }
                            Text("Eliminar tipo de pago")
                        }
                        .frame(maxWidth: .infinity, minHeight: 44)
                    }
                    .disabled(isDeleting)
                }
            }
        }
    }

    private func deleteType() {
        isDeleting = true
        Task { @MainActor in
            do {
                _ = try await AccountingConfigurationService(client: session.client)
                    .deletePaymentType(id: tipoId)
                dismiss()
            } catch {
                deleteError = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo eliminar el tipo de pago."
            }
            isDeleting = false
        }
    }
}

// MARK: - Edición

/// Edición de tipo de pago (PUT). Sin alta: el contrato no la contempla.
struct PaymentTypeFormView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let type: PaymentType
    var onSaved: () -> Void = {}

    @State private var nombre = ""
    @State private var descripcion = ""
    @State private var requiereCuenta = false
    @State private var isActive = true

    @State private var isSaving = false
    @State private var errorMessage: String?

    var body: some View {
        Form {
            Section {
                TextField("Nombre *", text: $nombre)
                TextField("Descripción", text: $descripcion)
            }

            Section {
                Toggle("Requiere cuenta", isOn: $requiereCuenta)
                Toggle("Activo", isOn: $isActive)
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }
        }
        .navigationTitle("Editar tipo de pago")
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
        .onAppear {
            nombre = type.nombre ?? ""
            descripcion = type.descripcion ?? ""
            requiereCuenta = type.requiereCuenta ?? false
            isActive = type.isActive ?? true
        }
        .interactiveDismissDisabled(isSaving)
    }

    private var canSave: Bool {
        !nombre.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private func save() {
        guard canSave, !isSaving else { return }
        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                _ = try await AccountingConfigurationService(client: session.client)
                    .updatePaymentType(id: type.id, PaymentTypeUpdateRequest(
                        nombre: nombre.trimmingCharacters(in: .whitespacesAndNewlines),
                        descripcion: descripcion.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                            ? nil
                            : descripcion.trimmingCharacters(in: .whitespacesAndNewlines),
                        requiereCuenta: requiereCuenta,
                        cuentaDefecto: nil,
                        isActive: isActive
                    ))
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo guardar el tipo de pago."
            }
            isSaving = false
        }
    }
}
