import SwiftUI

// MARK: - Editar usuario

/// Hoja para editar nombre, email y rol de plataforma.
/// Solo envía los campos que cambiaron (`PATCH /admin/users/update`).
struct AdminUserEditSheet: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.dismiss) private var dismiss

    let detail: AdminUserDetail
    let onSaved: () -> Void

    @State private var name: String
    @State private var email: String
    @State private var role: AdminPlatformRole
    @State private var isSaving = false
    @State private var error: String?

    init(detail: AdminUserDetail, onSaved: @escaping () -> Void) {
        self.detail = detail
        self.onSaved = onSaved
        _name = State(initialValue: detail.name)
        _email = State(initialValue: detail.email)
        _role = State(initialValue: AdminPlatformRole(rawValue: detail.role) ?? .regularUser)
    }

    private var hasChanges: Bool {
        name.trimmingCharacters(in: .whitespacesAndNewlines) != detail.name
            || email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() != detail.email.lowercased()
            || role.rawValue != detail.role
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Datos") {
                    TextField("Nombre", text: $name)
                        .textInputAutocapitalization(.words)
                    TextField("Email", text: $email)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                }

                Section("Rol de plataforma") {
                    Picker("Rol", selection: $role) {
                        ForEach(AdminPlatformRole.allCases) { role in
                            Text(role.title).tag(role)
                        }
                    }
                    .pickerStyle(.segmented)
                }

                if let error {
                    Section {
                        Text(error)
                            .foregroundStyle(.red)
                            .font(.footnote)
                    }
                }
            }
            .navigationTitle("Editar usuario")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Guardar") { save() }
                        .disabled(isSaving || !hasChanges || name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
            .overlay {
                if isSaving { ProgressView().scaleEffect(1.5) }
            }
        }
    }

    private func save() {
        isSaving = true
        error = nil
        let trimmedName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedEmail = email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        Task { @MainActor in
            do {
                try await AdminService(client: session.client).updateUser(
                    UpdateAdminUserRequest(
                        userId: detail.userId,
                        name: trimmedName != detail.name ? trimmedName : nil,
                        email: trimmedEmail != detail.email.lowercased() ? trimmedEmail : nil,
                        role: role.rawValue != detail.role ? role : nil
                    )
                )
                onSaved()
                dismiss()
            } catch {
                self.error = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo guardar."
            }
            isSaving = false
        }
    }
}

// MARK: - Asignar a empresa

/// Hoja para asignar el usuario a una empresa con un rol.
struct AdminAssignTenantSheet: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.dismiss) private var dismiss

    let userId: String
    let onSaved: () -> Void

    @State private var tenants: [AdminTenantItem] = []
    @State private var selectedTenantId: String?
    @State private var tenantRole: AdminTenantRole = .dependiente
    @State private var deactivateOthers = false
    @State private var isLoading = true
    @State private var isSaving = false
    @State private var error: String?

    var body: some View {
        NavigationStack {
            Group {
                if isLoading {
                    LoadingView(message: "Cargando empresas…")
                } else if tenants.isEmpty {
                    EmptyStateView(
                        title: "Sin empresas",
                        message: "No hay empresas para asignar.",
                        systemImage: "building.2"
                    )
                } else {
                    Form {
                        Section("Empresa") {
                            Picker("Empresa", selection: $selectedTenantId) {
                                Text("Seleccionar").tag(nil as String?)
                                ForEach(tenants) { tenant in
                                    Text(tenant.nombre).tag(tenant.tenantId as String?)
                                }
                            }
                        }

                        Section("Rol en la empresa") {
                            Picker("Rol", selection: $tenantRole) {
                                ForEach([AdminTenantRole.manager, .economico, .dependiente]) { role in
                                    Text(role.title).tag(role)
                                }
                            }
                            .pickerStyle(.segmented)
                            Toggle("Desactivar otras membresías", isOn: $deactivateOthers)
                        }

                        if let error {
                            Section {
                                Text(error)
                                    .foregroundStyle(.red)
                                    .font(.footnote)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Asignar empresa")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Asignar") { save() }
                        .disabled(isSaving || selectedTenantId == nil)
                }
            }
            .task { await loadTenants() }
        }
    }

    private func loadTenants() async {
        do {
            tenants = try await AdminService(client: session.client).listTenants()
        } catch {
            self.error = (error as? LocalizedError)?.errorDescription
                ?? "No se pudieron cargar las empresas."
        }
        isLoading = false
    }

    private func save() {
        guard let tenantId = selectedTenantId else { return }
        isSaving = true
        error = nil
        Task { @MainActor in
            do {
                try await AdminService(client: session.client).assignUserTenant(
                    AssignTenantRequest(
                        userId: userId,
                        tenantId: tenantId,
                        tenantRole: tenantRole,
                        deactivateOthers: deactivateOthers
                    )
                )
                onSaved()
                dismiss()
            } catch {
                self.error = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo asignar."
            }
            isSaving = false
        }
    }
}
