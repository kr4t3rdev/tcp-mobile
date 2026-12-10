import SwiftUI

/// Formulario de alta y edición de cliente.
struct ClientFormView: View {
    enum Mode {
        case create
        case edit(Cliente)
    }

    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let mode: Mode
    /// Se invoca tras guardar para recargar el listado/detalle.
    var onSaved: () -> Void = {}

    @State private var nombre = ""
    @State private var direccion = ""
    @State private var telefono = ""
    @State private var numeroCuentaCUP = ""
    @State private var numeroCuentaUSD = ""
    @State private var numeroContrato = ""
    @State private var logoUrl = ""

    @State private var isSaving = false
    @State private var errorMessage: String?

    private var isEdit: Bool {
        if case .edit = mode { return true }
        return false
    }

    private var title: String { isEdit ? "Editar cliente" : "Nuevo cliente" }

    var body: some View {
        Form {
            Section("Datos") {
                TextField("Nombre *", text: $nombre)
                    .textContentType(.name)
                    .textInputAutocapitalization(.words)
                TextField("Dirección", text: $direccion)
                    .textContentType(.fullStreetAddress)
                    .textInputAutocapitalization(.words)
                TextField("Teléfono", text: $telefono)
                    .keyboardType(.phonePad)
                    .textContentType(.telephoneNumber)
            }

            Section("Cuentas y contrato") {
                TextField("Cuenta CUP", text: $numeroCuentaCUP)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("Cuenta USD", text: $numeroCuentaUSD)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("Número de contrato", text: $numeroContrato)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("URL del logo", text: $logoUrl)
                    .keyboardType(.URL)
                    .textContentType(.URL)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
            }

            if let errorMessage {
                Section {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .font(.footnote)
                }
            }
        }
        .navigationTitle(title)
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
        .onAppear(perform: prefill)
        .interactiveDismissDisabled(isSaving)
    }

    private func prefill() {
        if case .edit(let cliente) = mode {
            nombre = cliente.nombre
            direccion = cliente.direccion ?? ""
            telefono = cliente.telefono ?? ""
            numeroCuentaCUP = cliente.numeroCuentaCUP ?? ""
            numeroCuentaUSD = cliente.numeroCuentaUSD ?? ""
            numeroContrato = cliente.numeroContrato ?? ""
            logoUrl = cliente.logoUrl ?? ""
        }
    }

    private var canSave: Bool {
        !nombre.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private func optional(_ value: String) -> String? {
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }

    private func save() {
        guard canSave, !isSaving else { return }
        isSaving = true
        errorMessage = nil
        Task { @MainActor in
            do {
                let service = ClientsService(client: session.client)
                switch mode {
                case .create:
                    _ = try await service.create(ClienteCreateRequest(
                        nombre: nombre.trimmingCharacters(in: .whitespacesAndNewlines),
                        direccion: optional(direccion),
                        telefono: optional(telefono),
                        logoUrl: optional(logoUrl),
                        numeroCuentaCUP: optional(numeroCuentaCUP),
                        numeroCuentaUSD: optional(numeroCuentaUSD),
                        numeroContrato: optional(numeroContrato)
                    ))
                case .edit(let cliente):
                    _ = try await service.update(id: cliente.clienteId, ClienteUpdateRequest(
                        nombre: nombre.trimmingCharacters(in: .whitespacesAndNewlines),
                        direccion: optional(direccion),
                        telefono: optional(telefono),
                        logoUrl: optional(logoUrl),
                        numeroCuentaCUP: optional(numeroCuentaCUP),
                        numeroCuentaUSD: optional(numeroCuentaUSD),
                        numeroContrato: optional(numeroContrato)
                    ))
                }
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo guardar el cliente."
            }
            isSaving = false
        }
    }
}
