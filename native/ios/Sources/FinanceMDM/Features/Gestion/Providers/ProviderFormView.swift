import SwiftUI

/// Formulario de alta y edición de proveedor.
struct ProviderFormView: View {
    enum Mode {
        case create
        case edit(Proveedor)
    }

    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: SessionManager

    let mode: Mode
    /// Se invoca tras guardar para recargar el listado/detalle.
    var onSaved: () -> Void = {}

    @State private var nombre = ""
    @State private var contacto = ""
    @State private var direccion = ""
    @State private var telefono = ""
    @State private var cuentaCUP = ""
    @State private var cuentaUSD = ""
    @State private var contrato = ""
    @State private var logo = ""

    @State private var isSaving = false
    @State private var errorMessage: String?

    private var isEdit: Bool {
        if case .edit = mode { return true }
        return false
    }

    private var title: String { isEdit ? "Editar proveedor" : "Nuevo proveedor" }

    var body: some View {
        Form {
            Section("Datos") {
                TextField("Nombre *", text: $nombre)
                    .textInputAutocapitalization(.words)
                TextField("Contacto", text: $contacto)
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
                TextField("Cuenta CUP", text: $cuentaCUP)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("Cuenta USD", text: $cuentaUSD)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("Contrato", text: $contrato)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("URL del logo", text: $logo)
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
        if case .edit(let proveedor) = mode {
            nombre = proveedor.nombre
            contacto = proveedor.contacto ?? ""
            direccion = proveedor.direccion ?? ""
            telefono = proveedor.telefono ?? ""
            cuentaCUP = proveedor.cuentaCUP ?? ""
            cuentaUSD = proveedor.cuentaUSD ?? ""
            contrato = proveedor.contrato ?? ""
            logo = proveedor.logo ?? ""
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
                let service = ProvidersService(client: session.client)
                switch mode {
                case .create:
                    _ = try await service.create(ProveedorCreateRequest(
                        nombre: nombre.trimmingCharacters(in: .whitespacesAndNewlines),
                        contacto: optional(contacto),
                        direccion: optional(direccion),
                        telefono: optional(telefono),
                        cuentaCUP: optional(cuentaCUP),
                        cuentaUSD: optional(cuentaUSD),
                        logo: optional(logo),
                        contrato: optional(contrato)
                    ))
                case .edit(let proveedor):
                    _ = try await service.update(id: proveedor.vendorId, ProveedorUpdateRequest(
                        nombre: nombre.trimmingCharacters(in: .whitespacesAndNewlines),
                        contacto: optional(contacto),
                        direccion: optional(direccion),
                        telefono: optional(telefono),
                        cuentaCUP: optional(cuentaCUP),
                        cuentaUSD: optional(cuentaUSD),
                        logo: optional(logo),
                        contrato: optional(contrato)
                    ))
                }
                onSaved()
                dismiss()
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo guardar el proveedor."
            }
            isSaving = false
        }
    }
}
